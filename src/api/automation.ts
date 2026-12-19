import { mockActionLog, mockAlerts, mockAutomationRules, mockPowerProfiles } from '../mock/domains';
import { mockDelay } from './_delay';

export const automationApi = {
  getRules: () => mockDelay(mockAutomationRules),
  getProfiles: () => mockDelay(mockPowerProfiles),
  getActionLog: () => mockDelay(mockActionLog),
  getAlerts: () => mockDelay(mockAlerts),
};
