import {
  mockBatteryInfo,
  mockBiosSettings,
  mockBiosVendorKeys,
  mockDisplays,
  mockHardwareLog,
  mockMemorySlots,
  mockSystemOverview,
  mockUpgradeItems,
  mockWin11Checks,
} from '../mock/system';
import { mockDrives } from '../mock/storage';
import { mockDelay } from './_delay';

export const sysinfoApi = {
  getOverview: () => mockDelay(mockSystemOverview),
  getBiosSettings: () => mockDelay(mockBiosSettings),
  getBiosVendorKeys: () => mockDelay(mockBiosVendorKeys),
  getMemorySlots: () => mockDelay(mockMemorySlots),
  getBatteryInfo: () => mockDelay(mockBatteryInfo),
  getDisplays: () => mockDelay(mockDisplays),
  getUpgradeItems: () => mockDelay(mockUpgradeItems),
  getWin11Checks: () => mockDelay(mockWin11Checks),
  getHardwareLog: () => mockDelay(mockHardwareLog),
  getDrivesHealth: () => mockDelay(mockDrives),
};
