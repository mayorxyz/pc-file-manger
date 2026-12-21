import https from 'node:https';
import si from 'systeminformation';
import { execFileSafe, runPowerShell, runPowerShellJson } from '../utils/execSafe';
import { store } from './storeService';

export const networkService = {
  async getConnections() {
    const list = await si.networkConnections().catch(() => []);
    return list
      .filter((c) => c.peerAddress && c.peerAddress !== '0.0.0.0' && c.peerAddress !== '*')
      .slice(0, 150)
      .map((c, i) => ({
        id: `conn-${i}-${c.pid ?? 0}`,
        process: c.process || `PID ${c.pid ?? '?'}`,
        pid: c.pid ?? 0,
        local: `${c.localAddress}:${c.localPort}`,
        remote: `${c.peerAddress}:${c.peerPort}`,
        protocol: (c.protocol || 'TCP').toUpperCase(),
        state: c.state || 'UNKNOWN',
      }));
  },

  async getFirewallRules() {
    if (process.platform !== 'win32') return [];
    const res = await runPowerShellJson<unknown>(
      'Get-NetFirewallRule -Enabled True | Select-Object -First 80 Name,DisplayName,Direction,Action,Enabled | ConvertTo-Json -Compress',
      [],
      10000,
    );
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((r: unknown) => {
      const o = r as Record<string, unknown>;
      return {
        id: String(o.Name ?? ''),
        name: String(o.DisplayName ?? o.Name ?? ''),
        program: '',
        direction: Number(o.Direction) === 1 ? 'In' : 'Out',
        action: Number(o.Action) === 2 ? 'Allow' : 'Block',
        enabled: Boolean(o.Enabled),
        port: 'Any',
      };
    });
  },

  async toggleFirewallRule(name: string, enabled: boolean) {
    if (process.platform !== 'win32') return { ok: false, error: 'Windows Firewall is only available on Windows.' };
    const safe = name.replace(/'/g, "''");
    const cmd = enabled ? `Enable-NetFirewallRule -Name '${safe}'` : `Disable-NetFirewallRule -Name '${safe}'`;
    const res = await runPowerShell(cmd, 8000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },

  async addFirewallRule(rule: { name: string; program: string; direction: 'In' | 'Out'; action: 'Allow' | 'Block'; port?: string }) {
    if (process.platform !== 'win32') return { ok: false, error: 'Windows Firewall is only available on Windows.' };
    const args = [
      'advfirewall', 'firewall', 'add', 'rule',
      `name=${rule.name}`,
      `dir=${rule.direction === 'In' ? 'in' : 'out'}`,
      `action=${rule.action === 'Allow' ? 'allow' : 'block'}`,
    ];
    if (rule.program) args.push(`program=${rule.program}`);
    if (rule.port && rule.port !== 'Any') args.push(`localport=${rule.port}`, 'protocol=TCP');
    const res = await execFileSafe('netsh', args, 8000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },

  async getUsage() {
    const stats = await si.networkStats().catch(() => []);
    const arr = Array.isArray(stats) ? stats : [];
    const totalRx = arr.reduce((s, n) => s + (n.rx_bytes || 0), 0);
    const totalTx = arr.reduce((s, n) => s + (n.tx_bytes || 0), 0);
    const dailyBurnGB = Number(((totalRx + totalTx) / 1024 ** 3).toFixed(2));
    const limit = store.get('dataLimit');
    const capGB = limit.unit === 'GB' ? limit.limitValue : Number((limit.limitValue / 1024).toFixed(2));

    const history = store.get('networkUsageHistory') ?? [];
    const todayKey = new Date().toISOString().slice(0, 10);
    const existingIdx = history.findIndex((h) => h.date === todayKey);
    if (existingIdx >= 0) {
      history[existingIdx] = { date: todayKey, rxBytes: totalRx, txBytes: totalTx };
    } else {
      history.push({ date: todayKey, rxBytes: totalRx, txBytes: totalTx });
    }
    store.set('networkUsageHistory', history.slice(-30));

    const toMB = (bytes: number) => Number((bytes / 1024 ** 2).toFixed(1));
    const toGB = (bytes: number) => Number((bytes / 1024 ** 3).toFixed(2));
    const daysLeft = Math.max(
      0,
      30 - new Date().getDate(),
    );

    const bundle = {
      planName: limit.enabled ? `${limit.limitValue} ${limit.unit} ${limit.period} cap` : 'Metered tracking',
      billingPeriod: `${limit.period} window`,
      capGB,
      usedGB: dailyBurnGB,
      daysLeft,
      dailyBurnGB,
      warnThresholdPct: limit.warnThresholdPct ?? 80,
      criticalThresholdPct: 95,
      dailyCapAlertGB: capGB > 0 ? Number((capGB / 30).toFixed(1)) : 0,
    };

    const totalUsage = {
      today: {
        unit: 'MB' as const,
        buckets: arr.map((n) => ({
          label: n.iface || 'NIC',
          download: toMB(n.rx_bytes || 0),
          upload: toMB(n.tx_bytes || 0),
        })),
      },
      '7d': {
        unit: 'GB' as const,
        buckets: history.slice(-7).map((h) => ({
          label: h.date.slice(5),
          download: toGB(h.rxBytes),
          upload: toGB(h.txBytes),
        })),
      },
      '30d': {
        unit: 'GB' as const,
        buckets: history.slice(-30).map((h) => ({
          label: h.date.slice(5),
          download: toGB(h.rxBytes),
          upload: toGB(h.txBytes),
        })),
      },
    };

    return {
      totalRxBytes: totalRx,
      totalTxBytes: totalTx,
      dailyBurnGB,
      usedGB: dailyBurnGB,
      capGB,
      interfaces: arr.map((n) => ({
        iface: n.iface,
        rxBytes: n.rx_bytes || 0,
        txBytes: n.tx_bytes || 0,
        rxSec: n.rx_sec || 0,
        txSec: n.tx_sec || 0,
      })),
      dataLimit: limit,
      bundle,
      totalUsage,
      appUsage: [],
    };
  },

  getDataLimit: () => store.get('dataLimit'),
  saveDataLimit: (cfg: typeof store extends { get: (k: 'dataLimit') => infer T } ? T : never) => {
    store.set('dataLimit', cfg);
    return cfg;
  },
  resetDataLimit: () => {
    const def = {
      enabled: false,
      limitValue: 100,
      unit: 'GB' as const,
      period: '30d' as const,
      warnThresholdPct: 80,
      onLimitAction: 'notify' as const,
      perAppLimitsMB: {},
    };
    store.set('dataLimit', def);
    return def;
  },

  async pingOnce(host = '1.1.1.1') {
    const start = Date.now();
    const ok = await new Promise<boolean>((resolve) => {
      const req = https.request({ host: host === '1.1.1.1' ? 'one.one.one.one' : host, method: 'HEAD', timeout: 4000 }, (res) => {
        res.resume();
        resolve(true);
      });
      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
      req.end();
    });
    return { ok, latencyMs: ok ? Date.now() - start : null };
  },

  async runSpeedTest() {
    const p1 = await this.pingOnce();
    const p2 = await this.pingOnce();
    const pingMs = p1.latencyMs ?? p2.latencyMs ?? 0;
    const jitterMs = p1.latencyMs !== null && p2.latencyMs !== null ? Math.abs(p1.latencyMs - p2.latencyMs) : 0;

    // Real small download probe (Cloudflare speed endpoint, graceful fallback if blocked/offline)
    const downMbps = await new Promise<number>((resolve) => {
      const started = Date.now();
      let bytes = 0;
      const req = https.get('https://speed.cloudflare.com/__down?bytes=2000000', { timeout: 10000 }, (res) => {
        res.on('data', (chunk: Buffer) => {
          bytes += chunk.length;
        });
        res.on('end', () => {
          const sec = Math.max(0.05, (Date.now() - started) / 1000);
          resolve(Number(((bytes * 8) / sec / 1_000_000).toFixed(1)));
        });
      });
      req.on('error', () => resolve(0));
      req.on('timeout', () => {
        req.destroy();
        resolve(0);
      });
    });

    const result = {
      pingMs,
      jitterMs,
      downMbps,
      upMbps: 0,
      serverLabel: 'speed.cloudflare.com',
      timestamp: new Date().toISOString(),
    };

    const log = (store.get('speedLog') as unknown[] | undefined) ?? [];
    log.push({ time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), downMbps, upMbps: 0, pingMs });
    store.set('speedLog', log.slice(-60));
    return result;
  },

  async getUptime() {
    return {
      events: store.get('uptimeEvents') ?? [],
      speedLog: store.get('speedLog') ?? [],
    };
  },

  async getTelemetryList() {
    return [];
  },
};
