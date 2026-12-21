import type {
  AppHistoryRow,
  AppScreenTime,
  PerfHardwareSpecs,
  ProcessItem,
  ScreenTimeDay,
  ServiceItem,
  StartupEntry,
  UserSession,
} from '../types';
import { invokeOr, invokeStrict } from '../lib/desktop';

const EMPTY_SPECS: PerfHardwareSpecs = {
  cpuCores: 0,
  cpuThreads: 0,
  cpuBaseGHz: 0,
  cpuProcesses: 0,
  cpuThreadsCount: 0,
  cpuHandles: 0,
  cpuUptime: '—',
  cpuCacheSummary: '—',
  ramCachedGB: 0,
  ramCommittedGB: 0,
  ramCommitLimitGB: 0,
  ramSpeedMTs: 0,
  ramSlotsUsed: '—',
  diskModel: '—',
  diskTypeLabel: '—',
  diskLatencyMs: 0,
  netAdapter: '—',
  netSsid: '—',
  netLinkSpeed: '—',
  netIpv4: '—',
  gpuName: '—',
  gpuSharedUsedGB: 0,
  gpuSharedTotalGB: 0,
  gpuDriverDate: '—',
  batteryEta: '—',
  batteryCycles: 0,
  lastBiosBootSec: 0,
};

export const perfApi = {
  getProcesses: (): Promise<ProcessItem[]> =>
    invokeOr((api) => api.perf.getProcesses() as Promise<{ ok: boolean; data?: ProcessItem[] }>, []),
  getProcess: async (pid: number): Promise<ProcessItem | null> => {
    const list = await perfApi.getProcesses();
    return list.find((p) => p.pid === pid) ?? null;
  },
  killProcess: (pid: number) => invokeStrict((api) => api.perf.killProcess(pid)),
  getAppHistory: (): Promise<AppHistoryRow[]> =>
    invokeOr((api) => api.perf.getAppHistory() as Promise<{ ok: boolean; data?: AppHistoryRow[] }>, []),
  getScreenTime: (): Promise<{ days: ScreenTimeDay[]; apps: AppScreenTime[] }> =>
    invokeOr(
      (api) =>
        api.perf.getScreenTime() as Promise<{
          ok: boolean;
          data?: { days: ScreenTimeDay[]; apps: AppScreenTime[] };
        }>,
      { days: [], apps: [] },
    ),
  getStartup: (): Promise<StartupEntry[]> =>
    invokeOr((api) => api.perf.getStartup() as Promise<{ ok: boolean; data?: StartupEntry[] }>, []),
  toggleStartup: (id: string, enabled: boolean) =>
    invokeStrict((api) => api.perf.toggleStartup(id, enabled)),
  getUsers: (): Promise<UserSession[]> =>
    invokeOr((api) => api.perf.getUsers() as Promise<{ ok: boolean; data?: UserSession[] }>, []),
  disconnectUser: (sessionId: number) =>
    invokeStrict((api) => api.perf.disconnectUser(sessionId)),
  getServices: (): Promise<ServiceItem[]> =>
    invokeOr((api) => api.perf.getServices() as Promise<{ ok: boolean; data?: ServiceItem[] }>, []),
  getService: async (name: string): Promise<ServiceItem | null> => {
    const list = await perfApi.getServices();
    return list.find((s) => s.name === name) ?? null;
  },
  serviceAction: (name: string, action: 'start' | 'stop' | 'restart') =>
    invokeStrict((api) => api.perf.serviceAction(name, action)),
  setServiceStartup: (name: string, startupType: 'Automatic' | 'Manual' | 'Disabled') =>
    invokeStrict((api) => api.perf.setServiceStartup(name, startupType)),
  getHardwareSpecs: (): Promise<PerfHardwareSpecs> =>
    invokeOr((api) => api.perf.getHardwareSpecs() as Promise<{ ok: boolean; data?: PerfHardwareSpecs }>, EMPTY_SPECS),
};
