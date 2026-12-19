import {
  mockBackgroundData,
  mockConnections,
  mockFirewallRules,
  mockTelemetryGroups,
  mockUptimeEvents,
} from '../mock/domains';
import { mockDelay } from './_delay';

export const networkApi = {
  getBackgroundData: () => mockDelay(mockBackgroundData),
  getConnections: () => mockDelay(mockConnections),
  getFirewallRules: () => mockDelay(mockFirewallRules),
  getTelemetryGroups: () => mockDelay(mockTelemetryGroups),
  getUptimeEvents: () => mockDelay(mockUptimeEvents),
};
