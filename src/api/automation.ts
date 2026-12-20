import {
  mockActionLog,
  mockAlerts,
  mockAlertThresholds,
  mockAutomationRules,
  mockAutomationTemplates,
  mockExportFormats,
  mockMaintenanceConfig,
  mockPowerProfiles,
} from '../mock/automation';
import { mockDelay } from './_delay';

export const automationApi = {
  getRules: () => mockDelay(mockAutomationRules),
  getRuleTemplates: () => mockDelay(mockAutomationTemplates),
  getProfiles: () => mockDelay(mockPowerProfiles),
  getMaintenanceConfig: () => mockDelay(mockMaintenanceConfig),
  getAlertThresholds: () => mockDelay(mockAlertThresholds),
  getExportFormats: () => mockDelay(mockExportFormats),
  getActionLog: () => mockDelay(mockActionLog),
  getAlerts: () => mockDelay(mockAlerts),
};
