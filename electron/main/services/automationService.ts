import { Notification } from 'electron';
import { execFileSafe, runPowerShell } from '../utils/execSafe';
import { store } from './storeService';
import { storageService } from './storageService';
import type { LiveMetricsSnapshot } from '../../shared/apiContract';

const notifiedMap = new Map<string, number>();

function canNotify(key: string, cooldownMs = 5 * 60_000): boolean {
  const last = notifiedMap.get(key) ?? 0;
  if (Date.now() - last < cooldownMs) return false;
  notifiedMap.set(key, Date.now());
  return true;
}

export const automationService = {
  getRules: () => store.get('automationRules') ?? [],
  saveRules: (rules: unknown[]) => {
    store.set('automationRules', rules);
    return true;
  },
  getMaintenance: () => store.get('maintenance'),
  saveMaintenance: (cfg: typeof store extends { get: (k: 'maintenance') => infer T } ? T : never) => {
    store.set('maintenance', cfg);
    return true;
  },
  async runMaintenanceNow() {
    const cfg = store.get('maintenance');
    const categories = ['junk-user-temp'];
    if (cfg.tasks.includes('browser_cache')) {
      categories.push('junk-chrome-cache', 'junk-edge-cache', 'junk-brave-cache');
    }
    const res = await storageService.cleanJunk(categories, false);
    const ranAt = new Date().toISOString();
    store.set('maintenance', { ...cfg, lastRunAt: ranAt });
    return { freedBytes: res.freedBytes, ranAt };
  },
  async getProfiles() {
    if (process.platform !== 'win32') return [];
    const res = await execFileSafe('powercfg', ['/list'], 6000);
    if (!res.ok) return [];
    const lines = res.stdout.split(/\r?\n/).filter((l) => /power scheme guid/i.test(l));
    return lines.map((line) => {
      const m = line.match(/([0-9a-f-]{36})\s+\(([^)]+)\)\s*(\*)?/i);
      return {
        id: m?.[1] ?? line,
        name: m?.[2] ?? 'Power Scheme',
        description: 'Windows power plan',
        active: Boolean(m?.[3]),
        changes: [],
      };
    });
  },
  async activateProfile(guid: string) {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Power plans are only supported on Windows.' };
    }
    const res = await execFileSafe('powercfg', ['/setactive', guid], 6000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  getAlertThresholds: () => store.get('alertThresholds') ?? [],
  saveAlertThresholds: (rows: unknown[]) => {
    store.set('alertThresholds', rows);
    return true;
  },
  getAlerts: () => store.get('alerts') ?? [],
  evaluateMetrics(snapshot: LiveMetricsSnapshot) {
    const settings = store.get('settings');
    if (snapshot.cpuTempC && snapshot.cpuTempC >= 85 && settings.notifyLowDisk && canNotify('cpu-temp')) {
      this.pushAlert('warning', 'High CPU temperature', `CPU reached ${snapshot.cpuTempC} °C`, '/system/temperature');
    }
    if (snapshot.ramPercent >= 92 && canNotify('ram-high')) {
      this.pushAlert('warning', 'High memory usage', `Memory is at ${snapshot.ramPercent}%`, '/performance/processes');
    }
    void runPowerShell;
  },
  pushAlert(tone: 'critical' | 'warning' | 'healthy', title: string, detail: string, actionPath: string) {
    const entry = {
      id: `al-${Date.now()}`,
      tone,
      title,
      detail,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      actionLabel: 'Open',
      actionPath,
    };
    const list = (store.get('alerts') as unknown[] | undefined) ?? [];
    store.set('alerts', [entry, ...list].slice(0, 50));
    if (Notification.isSupported()) {
      try {
        new Notification({ title: `DiskPilot: ${title}`, body: detail }).show();
      } catch {
        // Ignore headless notification errors
      }
    }
  },
};
