import {
  mockAppUsage,
  mockBackgroundData,
  mockConnections,
  mockDataBundle,
  mockDataLimitPresets,
  mockDefaultDataLimit,
  mockFirewallRules,
  mockSpeedLog,
  mockSpeedTestMeta,
  mockTelemetryGroups,
  mockTotalUsage,
  mockUptimeEvents,
} from '../mock/network';
import { mockDelay } from './_delay';
import type { DataLimitConfig } from '../types';

const DATA_LIMIT_STORAGE_KEY = 'dp_network_data_limit';

function readStoredDataLimit(): DataLimitConfig {
  try {
    const raw = localStorage.getItem(DATA_LIMIT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DataLimitConfig>;
      if (parsed && typeof parsed.limitValue === 'number') {
        return {
          ...mockDefaultDataLimit,
          ...parsed,
          perAppLimitsMB: {
            ...mockDefaultDataLimit.perAppLimitsMB,
            ...(parsed.perAppLimitsMB ?? {}),
          },
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    ...mockDefaultDataLimit,
    perAppLimitsMB: { ...mockDefaultDataLimit.perAppLimitsMB },
  };
}

function writeStoredDataLimit(config: DataLimitConfig) {
  try {
    localStorage.setItem(DATA_LIMIT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export const networkApi = {
  getBackgroundData: () => mockDelay(mockBackgroundData),
  getConnections: () => mockDelay(mockConnections),
  getFirewallRules: () => mockDelay(mockFirewallRules),
  getTelemetryGroups: () => mockDelay(mockTelemetryGroups),
  getUptimeEvents: () => mockDelay(mockUptimeEvents),
  getAppUsage: () => mockDelay(mockAppUsage),
  getTotalUsage: () => mockDelay(mockTotalUsage),
  getSpeedTestMeta: () => mockDelay(mockSpeedTestMeta),
  getDataBundle: () => mockDelay(mockDataBundle),
  getSpeedLog: () => mockDelay(mockSpeedLog),
  getDataLimit: () => mockDelay(readStoredDataLimit()),
  getDataLimitPresets: () => mockDelay(mockDataLimitPresets),
  saveDataLimit: (config: DataLimitConfig) => {
    const copy: DataLimitConfig = {
      ...config,
      perAppLimitsMB: { ...config.perAppLimitsMB },
    };
    writeStoredDataLimit(copy);
    return mockDelay(copy, 50);
  },
  resetDataLimit: () => {
    const copy: DataLimitConfig = {
      ...mockDefaultDataLimit,
      perAppLimitsMB: { ...mockDefaultDataLimit.perAppLimitsMB },
    };
    writeStoredDataLimit(copy);
    return mockDelay(copy, 50);
  },
};
