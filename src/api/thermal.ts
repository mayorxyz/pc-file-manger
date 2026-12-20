import { mockThermalSnapshot } from '../mock/thermal';
import type { ThermalSnapshot } from '../types';
import { mockDelay } from './_delay';

export const thermalApi = {
  getSnapshot: (): Promise<ThermalSnapshot> =>
    mockDelay({
      ...mockThermalSnapshot,
      sensors: mockThermalSnapshot.sensors.map((s) => ({
        ...s,
        history60s: s.history60s ? [...s.history60s] : undefined,
      })),
      fans: mockThermalSnapshot.fans.map((f) => ({ ...f })),
      heatApps: mockThermalSnapshot.heatApps.map((a) => ({ ...a })),
      hourlyHistory: mockThermalSnapshot.hourlyHistory.map((h) => ({ ...h })),
    }),
};
