import { mockPermissions, mockSecurityConfig, mockUsbDevices, mockVaults } from '../mock/security';
import { mockStartupEntries } from '../mock/perf';
import { mockDelay } from './_delay';

export const securityApi = {
  getStartupAudit: () => mockDelay(mockStartupEntries),
  getPermissions: () => mockDelay(mockPermissions),
  getUsbDevices: () => mockDelay(mockUsbDevices),
  getVaults: () => mockDelay(mockVaults),
  getConfig: () => mockDelay(mockSecurityConfig),
};
