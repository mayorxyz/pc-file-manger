import {
  mockAppUsage,
  mockBackgroundData,
  mockConnections,
  mockDataBundle,
  mockFirewallRules,
  mockSpeedLog,
  mockSpeedTestMeta,
  mockTelemetryGroups,
  mockTotalUsage,
  mockUptimeEvents,
} from '../mock/network';
import { mockDelay } from './_delay';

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
};
