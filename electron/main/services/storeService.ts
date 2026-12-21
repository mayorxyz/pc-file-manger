import Store from 'electron-store';
import type { DiskHistorySample, SimpleArrangeRule } from '../../shared/pureLogic';

export interface PersistedSchema {
  settings: Record<string, unknown>;
  exclusions: string[];
  protectedPaths: string[];
  savedSearches: unknown[];
  tags: unknown[];
  collections: unknown[];
  arrangeRules: SimpleArrangeRule[];
  arrangeHistory: {
    id: string;
    runAt: string;
    ruleName: string;
    filesMoved: number;
    totalBytes: number;
    undone: boolean;
    moves: { source: string; destination: string; sizeBytes: number }[];
  }[];
  diskHistory: DiskHistorySample[];
  actionLog: unknown[];
  dataLimit: {
    enabled: boolean;
    limitValue: number;
    unit: 'MB' | 'GB';
    period: 'daily' | '7d' | '30d';
    warnThresholdPct: number;
    onLimitAction: 'notify' | 'throttle' | 'block_background';
    perAppLimitsMB: Record<string, number>;
  };
  networkUsageHistory: { date: string; rxBytes: number; txBytes: number }[];
  uptimeEvents: unknown[];
  speedLog: unknown[];
  firewallRules: unknown[];
  vaults: { id: string; name: string; folderPath: string; encryptedPath: string; locked: boolean; createdAt: string }[];
  integrityHistory: unknown[];
  automationRules: unknown[];
  maintenance: {
    enabled: boolean;
    schedule: string;
    lastRunAt: string | null;
    nextRunAt: string | null;
    tasks: string[];
  };
  alertThresholds: unknown[];
  alerts: unknown[];
  hardwareBaseline: Record<string, string> | null;
  hardwareLog: { id: string; date: string; component: string; change: string; detail: string }[];
  downloads: unknown[];
  downloadSettings: Record<string, unknown>;
  widgetLayout: { placed: unknown[]; global: unknown } | null;
  lastAnalyzeResult: unknown | null;
  screenTime: { date: string; appMinutes: Record<string, number> }[];
}

const DEFAULTS: PersistedSchema = {
  settings: {
    launchAtStartup: false,
    startWithWindows: false,
    keepInTray: true,
    minimizeToTray: true,
    storageUnit: 'GiB',
    unitBase: 'binary',
    language: 'English (US)',
    theme: 'system',
    density: 'default',
    fontSize: 'default',
    accent: 'obsidian',
    animations: true,
    deleteMode: 'recycle',
    confirmDestructive: true,
    confirmLevel: 'destructive',
    previewArrangeFirst: true,
    alwaysDryRun: true,
    metricsIntervalMs: 1000,
    notifyLowDisk: true,
    notifyBatteryWear: true,
    notifyBackgroundData: true,
    notifyBgData: true,
    notifyUpdates: true,
    showHidden: false,
    showExtensions: true,
    readOnlyMode: false,
  },
  exclusions: ['node_modules', '.git', '.venv', 'dist'],
  protectedPaths: [
    'C:\\Windows',
    'C:\\Program Files',
    'C:\\Program Files (x86)',
    'C:\\ProgramData\\Microsoft',
    'C:\\System Volume Information',
  ],
  savedSearches: [],
  tags: [],
  collections: [],
  arrangeRules: [],
  arrangeHistory: [],
  diskHistory: [],
  actionLog: [],
  dataLimit: {
    enabled: false,
    limitValue: 100,
    unit: 'GB',
    period: '30d',
    warnThresholdPct: 80,
    onLimitAction: 'notify',
    perAppLimitsMB: {},
  },
  networkUsageHistory: [],
  uptimeEvents: [],
  speedLog: [],
  firewallRules: [],
  vaults: [],
  integrityHistory: [],
  automationRules: [],
  maintenance: {
    enabled: false,
    schedule: 'Weekly (Sunday 03:00)',
    lastRunAt: null,
    nextRunAt: null,
    tasks: ['temp', 'browser_cache'],
  },
  alertThresholds: [
    { id: 'at-cpu', metric: 'CPU temperature', threshold: '85 °C', enabled: true },
    { id: 'at-disk', metric: 'Free disk space', threshold: '< 10%', enabled: true },
    { id: 'at-ram', metric: 'Memory usage', threshold: '> 90%', enabled: true },
  ],
  alerts: [],
  hardwareBaseline: null,
  hardwareLog: [],
  downloads: [],
  downloadSettings: {
    defaultConnections: 8,
    maxConcurrent: 3,
    topSpeedMBs: 0,
    onComplete: 'none',
  },
  widgetLayout: null,
  lastAnalyzeResult: null,
  screenTime: [],
};

function cloneDefault<K extends keyof PersistedSchema>(key: K): PersistedSchema[K] {
  return JSON.parse(JSON.stringify(DEFAULTS[key])) as PersistedSchema[K];
}

let realStore: Store<PersistedSchema> | null = null;
let storeInitAttempted = false;
const memoryFallback: Partial<PersistedSchema> = {};

function getStore(): Store<PersistedSchema> | null {
  if (storeInitAttempted) return realStore;
  storeInitAttempted = true;
  try {
    realStore = new Store<PersistedSchema>({
      name: 'diskpilot-data',
      defaults: DEFAULTS,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[store] Failed to initialize electron-store, using in-memory fallback:', msg);
    realStore = null;
  }
  return realStore;
}

export const store = {
  get<K extends keyof PersistedSchema>(key: K): PersistedSchema[K] {
    const s = getStore();
    if (s) {
      try {
        return s.get(key) as PersistedSchema[K];
      } catch {
        // fall through to memory fallback
      }
    }
    if (key in memoryFallback) {
      return memoryFallback[key] as PersistedSchema[K];
    }
    return cloneDefault(key);
  },
  set<K extends keyof PersistedSchema>(key: K, value: PersistedSchema[K]): void {
    memoryFallback[key] = value;
    const s = getStore();
    if (s) {
      try {
        s.set(key, value);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error(`[store] Failed to persist key "${String(key)}":`, msg);
      }
    }
  },
};

export function getAllSettings(): Record<string, unknown> {
  return { ...(store.get('settings') ?? DEFAULTS.settings) };
}

export function setSetting(key: string, value: unknown): Record<string, unknown> {
  const next = { ...getAllSettings(), [key]: value };
  store.set('settings', next);
  return next;
}

export function resetSettings(): Record<string, unknown> {
  store.set('settings', { ...DEFAULTS.settings });
  return getAllSettings();
}
