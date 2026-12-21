import type {
  ActionLogEntry,
  AlertItem,
  AlertThresholdItem,
  AutomationRule,
  AutomationRuleTemplate,
  ExportFormatOption,
  MaintenanceConfig,
  PowerProfile,
} from '../types';
import { EXPORT_FORMATS } from '../lib/catalog';
import { invokeOr, invokeStrict } from '../lib/desktop';

const EMPTY_MAINTENANCE: MaintenanceConfig = {
  scheduleLabel: 'Not scheduled',
  scheduleShort: 'None',
  conditionNote: 'Requires the desktop app.',
  estimatedReclaimGB: 0,
  steps: [],
};

const AUTOMATION_TEMPLATES: AutomationRuleTemplate[] = [
  { name: 'Clean junk on low space', trigger: 'Free space below threshold', condition: 'No installer running', action: 'Clean safe junk categories' },
  { name: 'Alert on new startup item', trigger: 'Startup entry added', condition: 'Signature missing', action: 'Send desktop notification' },
];

export const automationApi = {
  getRules: (): Promise<AutomationRule[]> =>
    invokeOr((api) => api.automation.getRules() as Promise<{ ok: boolean; data?: AutomationRule[] }>, []),
  saveRules: (rules: AutomationRule[]) =>
    invokeStrict((api) => api.automation.saveRules(rules)),
  getRuleTemplates: (): Promise<AutomationRuleTemplate[]> => Promise.resolve(AUTOMATION_TEMPLATES),
  getProfiles: (): Promise<PowerProfile[]> =>
    invokeOr((api) => api.automation.getProfiles() as Promise<{ ok: boolean; data?: PowerProfile[] }>, []),
  activateProfile: (guidOrId: string) =>
    invokeStrict((api) => api.automation.activateProfile(guidOrId)),
  getMaintenanceConfig: (): Promise<MaintenanceConfig> =>
    invokeOr((api) => api.automation.getMaintenance() as Promise<{ ok: boolean; data?: MaintenanceConfig }>, EMPTY_MAINTENANCE),
  saveMaintenanceConfig: (cfg: MaintenanceConfig) =>
    invokeStrict((api) => api.automation.saveMaintenance(cfg)),
  runMaintenanceNow: () =>
    invokeStrict((api) => api.automation.runMaintenanceNow()),
  getAlertThresholds: (): Promise<AlertThresholdItem[]> =>
    invokeOr((api) => api.automation.getAlertThresholds() as Promise<{ ok: boolean; data?: AlertThresholdItem[] }>, []),
  saveAlertThresholds: (rows: AlertThresholdItem[]) =>
    invokeStrict((api) => api.automation.saveAlertThresholds(rows)),
  getExportFormats: (): Promise<ExportFormatOption[]> => Promise.resolve(EXPORT_FORMATS),
  getActionLog: (): Promise<ActionLogEntry[]> =>
    invokeOr((api) => api.reports.getActionLog() as Promise<{ ok: boolean; data?: ActionLogEntry[] }>, []),
  appendActionLog: (entry: unknown) =>
    invokeOr((api) => api.reports.appendActionLog(entry), null),
  undoAction: (id: string) =>
    invokeStrict((api) => api.reports.undoAction(id)),
  exportReport: (format: 'json' | 'csv' | 'html' | 'pdf') =>
    invokeStrict((api) => api.reports.exportReport(format)),
  getAlerts: (): Promise<AlertItem[]> =>
    invokeOr((api) => api.automation.getAlerts() as Promise<{ ok: boolean; data?: AlertItem[] }>, []),
};
