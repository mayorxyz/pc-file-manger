import type { ThermalSnapshot } from '../types';
import { invokeOr } from '../lib/desktop';

const EMPTY_THERMAL: ThermalSnapshot = {
  sensors: [],
  fans: [],
  heatApps: [],
  hourlyHistory: [],
  cpuLimitDefaultC: 85,
  ssdLimitDefaultC: 60,
};

export const thermalApi = {
  getSnapshot: (): Promise<ThermalSnapshot> =>
    invokeOr((api) => api.thermal.getSnapshot() as Promise<{ ok: boolean; data?: ThermalSnapshot }>, EMPTY_THERMAL),
};
