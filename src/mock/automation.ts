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
import { GB, MB } from '../lib/format';

export const mockAutomationRules: AutomationRule[] = [
  { id: 'au-1', name: 'Auto-clean junk on low space', trigger: 'Free space < 10 GB on C:', condition: 'No installer running', action: 'Clean Safe junk categories', enabled: true, lastTriggered: '2026-12-11' },
  { id: 'au-2', name: 'Pause heavy updaters on hotspot', trigger: 'Network is metered', condition: 'Any updater active', action: 'Block outbound updater traffic', enabled: true, lastTriggered: 'Today, 07:45' },
  { id: 'au-3', name: 'Weekly Downloads tidy', trigger: 'Every Sunday at 20:00', condition: 'Always dry-run enabled', action: 'Queue Auto-arrange preview', enabled: false, lastTriggered: 'Never' },
];

export const mockAutomationTemplates: AutomationRuleTemplate[] = [
  { name: 'Auto-clean junk on low space', trigger: 'Free space < 10 GB on C:', condition: 'No installer running', action: 'Clean Safe junk categories' },
  { name: 'Pause updaters on metered network', trigger: 'Network is metered', condition: 'Any updater active', action: 'Block outbound updater traffic' },
  { name: 'Alert when new startup item appears', trigger: 'Startup entry added', condition: 'Signature missing or high impact', action: 'Send desktop notification' },
];

export const mockPowerProfiles: PowerProfile[] = [
  {
    id: 'work',
    name: 'Work',
    description: 'Quiet thermals, balanced CPU, background updaters suppressed during meetings.',
    changes: ['Pause Brave/Edge updaters', 'Limit CPU boost to 90%', 'Enable metered-network guard', 'Set screen timeout to 10 min'],
    active: true,
  },
  {
    id: 'gaming',
    name: 'Gaming',
    description: 'Maximum clock speeds, background sync paused, shader cache preserved.',
    changes: ['Pause OneDrive & Docker sync', 'High performance power plan', 'Suppress non-critical notifications', 'Disable auto-maintenance'],
    active: false,
  },
  {
    id: 'battery',
    name: 'Battery saver',
    description: 'Extends runtime on the road by curbing background radio and CPU wakeups.',
    changes: ['Throttle background data', 'Lower display refresh to 60 Hz', 'Suspend idle browser tabs', 'Stop non-essential services'],
    active: false,
  },
];

export const mockMaintenanceConfig: MaintenanceConfig = {
  scheduleLabel: 'Sunday, 20:00',
  scheduleShort: 'Sun 20:00',
  conditionNote: 'Runs only when plugged in and idle.',
  estimatedReclaimGB: 2.4,
  steps: [
    'Clean safe temporary files and browser caches',
    'Flush stale DNS and thumbnail caches',
    'Check SSD SMART wear and NVMe temperature',
    'Audit new startup entries for unsigned binaries',
    'Prepare dry-run auto-arrange preview for Downloads',
  ],
};

export const mockAlertThresholds: AlertThresholdItem[] = [
  { id: 'disk', label: 'Disk free space below', val: '15', unit: '%', max: 50, hint: 'Alerts when C: falls under this free capacity.', channel: 'Toast + Inbox' },
  { id: 'ram', label: 'Memory usage sustained above', val: '85', unit: '%', max: 100, hint: 'Triggers after 3 consecutive minutes.', channel: 'Inbox' },
  { id: 'cpu', label: 'CPU temperature warning', val: '85', unit: '°C', max: 110, hint: 'Read from package thermal sensor.', channel: 'Toast + Inbox' },
  { id: 'data', label: 'Daily background data over', val: '500', unit: 'MB', max: 2000, hint: 'Tracks silent updater and telemetry traffic.', channel: 'Toast' },
];

export const mockExportFormats: ExportFormatOption[] = [
  { id: 'json', fmt: 'JSON', tag: 'Machine-readable', desc: 'Full structured dump of all sections and raw bytes.' },
  { id: 'csv', fmt: 'CSV', tag: 'Spreadsheets', desc: 'Flat tables ready for Excel, Numbers, or BI tools.' },
  { id: 'html', fmt: 'HTML', tag: 'Shareable report', desc: 'Self-contained printable summary styled for review.' },
];

export const mockActionLog: ActionLogEntry[] = [
  { id: 'al-1', batchId: 'B-2026-1218', timestamp: 'Today, 08:02', operation: 'Clean', source: 'Windows Update cache', destination: 'Recycle Bin', sizeBytes: 2.1 * GB, status: 'Completed', undoable: false },
  { id: 'al-2', batchId: 'B-2026-1218', timestamp: 'Today, 08:00', operation: 'Move', source: 'Downloads\\*.pdf (14 files)', destination: 'Documents\\PDFs\\2026', sizeBytes: 62 * MB, status: 'Completed', undoable: true },
  { id: 'al-3', batchId: 'B-2026-1217', timestamp: 'Yesterday, 21:18', operation: 'Block', source: 'Brave Update Service', destination: 'Firewall rule', sizeBytes: 0, status: 'Completed', undoable: true },
  { id: 'al-4', batchId: 'B-2026-1216', timestamp: '2026-12-16 18:10', operation: 'Move', source: 'Pictures\\Screenshot_*', destination: 'Pictures\\Screenshots\\2026-12', sizeBytes: 42 * MB, status: 'Undone', undoable: false },
  { id: 'al-5', batchId: 'B-2026-1214', timestamp: '2026-12-14 13:05', operation: 'Delete', source: 'old_build_cache.zip', destination: 'Permanent', sizeBytes: 1.4 * GB, status: 'Completed', undoable: false },
];

export const mockAlerts: AlertItem[] = [
  { id: 'alert-1', title: 'Disk C: below 20% free', detail: '41 GB left of 237 GB. 18.4 GB reclaimable across junk and caches.', tone: 'warning', time: '12m ago', read: false, actionLabel: 'Clean', actionPath: '/storage/cleanup' },
  { id: 'alert-2', title: 'Brave updater re-enabled itself', detail: 'Scheduled task BraveSoftwareUpdateTaskMachineCore turned back on.', tone: 'critical', time: '1h ago', read: false, actionLabel: 'Block', actionPath: '/apps/installed/brave' },
  { id: 'alert-3', title: 'Battery capacity dropped 2% this month', detail: 'Full charge is now 46,860 mWh (86% of design capacity).', tone: 'warning', time: '2d ago', read: false, actionLabel: 'View', actionPath: '/system/battery' },
  { id: 'alert-4', title: 'Weekly scan completed cleanly', detail: '412,840 files indexed on C: in 18 seconds.', tone: 'healthy', time: '3d ago', read: true, actionLabel: 'Open', actionPath: '/storage/drives/c' },
];
