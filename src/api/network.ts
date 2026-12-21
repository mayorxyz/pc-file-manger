import type {
  AppUsageItem,
  BackgroundDataEntry,
  DataBundleInfo,
  DataLimitConfig,
  DataLimitPreset,
  FirewallRule,
  LiveConnection,
  SpeedLogPoint,
  SpeedTestMeta,
  TelemetryGroup,
  TotalUsageDataset,
  UptimeEvent,
  UsagePeriod,
} from '../types';
import { DATA_LIMIT_PRESETS, EMPTY_DATA_LIMIT } from '../lib/catalog';
import { getDesktopApi, invokeOr, invokeStrict } from '../lib/desktop';

const EMPTY_USAGE_PERIOD: Record<UsagePeriod, TotalUsageDataset> = {
  today: { unit: 'MB', buckets: [] },
  '7d': { unit: 'GB', buckets: [] },
  '30d': { unit: 'GB', buckets: [] },
};

const EMPTY_BUNDLE: DataBundleInfo = {
  planName: 'Not configured',
  billingPeriod: '—',
  capGB: 0,
  usedGB: 0,
  daysLeft: 0,
  dailyBurnGB: 0,
  warnThresholdPct: 80,
  criticalThresholdPct: 95,
  dailyCapAlertGB: 0,
};

const EMPTY_SPEED_META: SpeedTestMeta = {
  serverLabel: 'Cloudflare probe · run test to measure',
  initialDownMbps: 0,
  initialUpMbps: 0,
  initialPingMs: 0,
  initialJitterMs: 0,
  initialSamples: [],
  history: [],
};

export const networkApi = {
  getBackgroundData: (): Promise<BackgroundDataEntry[]> => Promise.resolve([]),
  getConnections: (): Promise<LiveConnection[]> =>
    invokeOr((api) => api.network.getConnections() as Promise<{ ok: boolean; data?: LiveConnection[] }>, []),
  getFirewallRules: (): Promise<FirewallRule[]> =>
    invokeOr((api) => api.network.getFirewallRules() as Promise<{ ok: boolean; data?: FirewallRule[] }>, []),
  toggleFirewallRule: (name: string, enabled: boolean) =>
    invokeStrict((api) => api.network.toggleFirewallRule(name, enabled)),
  addFirewallRule: (rule: { name: string; program: string; direction: 'In' | 'Out'; action: 'Allow' | 'Block'; port?: string }) =>
    invokeStrict((api) => api.network.addFirewallRule(rule)),
  getTelemetryGroups: (): Promise<TelemetryGroup[]> =>
    invokeOr((api) => api.network.getTelemetryList() as Promise<{ ok: boolean; data?: TelemetryGroup[] }>, []),
  getUptimeEvents: async (): Promise<UptimeEvent[]> => {
    const res = await invokeOr((api) => api.network.getUptime(), { events: [], speedLog: [] });
    return (res.events ?? []) as UptimeEvent[];
  },
  getAppUsage: async (): Promise<AppUsageItem[]> => {
    const res = await invokeOr((api) => api.network.getUsage() as Promise<{ ok: boolean; data?: { appUsage?: AppUsageItem[] } }>, {});
    return res.appUsage ?? [];
  },
  getTotalUsage: async (): Promise<Record<UsagePeriod, TotalUsageDataset>> => {
    const res = await invokeOr(
      (api) => api.network.getUsage() as Promise<{ ok: boolean; data?: { totalUsage?: Record<UsagePeriod, TotalUsageDataset> } }>,
      {},
    );
    return res.totalUsage ?? EMPTY_USAGE_PERIOD;
  },
  getSpeedTestMeta: (): Promise<SpeedTestMeta> => Promise.resolve(EMPTY_SPEED_META),
  runSpeedTest: () => invokeStrict((api) => api.network.runSpeedTest()),
  getDataBundle: async (): Promise<DataBundleInfo> => {
    const res = await invokeOr((api) => api.network.getUsage() as Promise<{ ok: boolean; data?: { bundle?: DataBundleInfo } }>, {});
    return res.bundle ?? EMPTY_BUNDLE;
  },
  getSpeedLog: async (): Promise<SpeedLogPoint[]> => {
    const res = await invokeOr((api) => api.network.getUptime(), { events: [], speedLog: [] });
    return (res.speedLog ?? []) as SpeedLogPoint[];
  },
  getDataLimit: (): Promise<DataLimitConfig> =>
    invokeOr((api) => api.network.getDataLimit() as Promise<{ ok: boolean; data?: DataLimitConfig }>, EMPTY_DATA_LIMIT),
  getDataLimitPresets: (): Promise<Record<'MB' | 'GB', DataLimitPreset[]>> => Promise.resolve(DATA_LIMIT_PRESETS),
  saveDataLimit: async (config: DataLimitConfig): Promise<DataLimitConfig> => {
    const api = getDesktopApi();
    if (!api) {
      throw new Error('Desktop app required. Open DiskPilot on Windows to save data limits.');
    }
    const res = await api.network.saveDataLimit(config);
    if (!res.ok || !res.data) throw new Error(res.error || 'Failed to save data limit');
    return res.data as DataLimitConfig;
  },
  resetDataLimit: async (): Promise<DataLimitConfig> => {
    const api = getDesktopApi();
    if (!api) {
      throw new Error('Desktop app required.');
    }
    const res = await api.network.resetDataLimit();
    if (!res.ok || !res.data) throw new Error(res.error || 'Failed to reset data limit');
    return res.data as DataLimitConfig;
  },
};
