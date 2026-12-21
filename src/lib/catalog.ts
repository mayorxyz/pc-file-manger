import type {
  DataLimitConfig,
  DataLimitPreset,
  DownloadSettings,
  ExplorerMetadata,
  ExportFormatOption,
  SecurityConfig,
  SettingsAboutInfo,
  WidgetCatalogItem,
  WidgetCategory,
  WidgetSize,
  WidgetsGlobalSettings,
} from '../types';

export const WIDGET_CATEGORIES: WidgetCategory[] = [
  'Storage',
  'Performance',
  'Files',
  'Network',
  'Security',
  'Automation',
  'Quick actions',
  'Utility',
];

export const WIDGET_SIZE_DIMENSIONS: Record<WidgetSize, { width: number; height: number }> = {
  Small: { width: 208, height: 120 },
  Medium: { width: 296, height: 152 },
  Large: { width: 368, height: 210 },
};

export const WIDGET_CATALOG: WidgetCatalogItem[] = [
  { id: 'disk-space', name: 'Disk space', description: 'Free and used space on your main drive.', category: 'Storage', availableSizes: ['Small', 'Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/storage/drives' },
  { id: 'storage-breakdown', name: 'Storage breakdown', description: 'Apps, media, system, and other space split.', category: 'Storage', availableSizes: ['Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/storage/breakdown' },
  { id: 'disk-forecast', name: 'Disk forecast', description: 'Estimated time until your main drive fills up.', category: 'Storage', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'solid', sourceRoute: '/storage/forecast' },
  { id: 'largest-folders', name: 'Largest folders', description: 'Top folders taking up space on disk.', category: 'Storage', availableSizes: ['Medium', 'Large'], defaultSize: 'Large', defaultStyle: 'solid', sourceRoute: '/storage/analyzer' },
  { id: 'cpu-memory', name: 'CPU and memory', description: 'Processor and memory usage', category: 'Performance', availableSizes: ['Small', 'Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/performance/overview' },
  { id: 'memory-hogs', name: 'Memory hogs', description: 'Apps currently using the most memory.', category: 'Performance', availableSizes: ['Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'solid', sourceRoute: '/performance/processes' },
  { id: 'temperature-fans', name: 'Temperature and fans', description: 'CPU/GPU temperatures and fan speeds', category: 'Performance', availableSizes: ['Small', 'Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/system/temperature' },
  { id: 'battery-health', name: 'Battery health', description: 'Current charge, health percent, and cycles.', category: 'Performance', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'glass', sourceRoute: '/system/battery' },
  { id: 'recent-files', name: 'Recent files', description: 'Latest files you worked on.', category: 'Files', availableSizes: ['Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'solid', sourceRoute: '/files/explorer' },
  { id: 'transfers-live', name: 'Transfers in progress', description: 'Active copy and move jobs with progress.', category: 'Files', availableSizes: ['Small', 'Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/files/transfers' },
  { id: 'downloads-live', name: 'Downloads in progress', description: 'Downloads count, speed, and progress', category: 'Files', availableSizes: ['Small', 'Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/files/downloads' },
  { id: 'recycle-bin', name: 'Recycle Bin', description: 'Space waiting to be emptied from Recycle Bin.', category: 'Files', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'solid', sourceRoute: '/storage/cleanup/recycle' },
  { id: 'network-usage', name: 'Network usage today', description: 'Data used today compared to your monthly cap.', category: 'Network', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'glass', sourceRoute: '/network/usage' },
  { id: 'network-speed', name: 'Network speed', description: 'Download and upload speed graph', category: 'Network', availableSizes: ['Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/network' },
  { id: 'vault-status', name: 'Vault status', description: 'Locked folders and current vault protection state.', category: 'Security', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'solid', sourceRoute: '/security/vault' },
  { id: 'usb-devices', name: 'USB devices', description: 'Connected removable drives and safety status.', category: 'Security', availableSizes: ['Small', 'Medium'], defaultSize: 'Medium', defaultStyle: 'solid', sourceRoute: '/security/usb' },
  { id: 'next-maintenance', name: 'Next maintenance', description: 'Upcoming scheduled cleanup and health check.', category: 'Automation', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'solid', sourceRoute: '/automation/maintenance' },
  { id: 'active-profile', name: 'Active profile', description: 'Current power and automation profile.', category: 'Automation', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'glass', sourceRoute: '/automation/profiles' },
  { id: 'quick-actions', name: 'Quick actions', description: 'One-click cleanup, Recycle Bin, and Explorer.', category: 'Quick actions', availableSizes: ['Medium', 'Large'], defaultSize: 'Medium', defaultStyle: 'glass', sourceRoute: '/' },
  { id: 'clock-date', name: 'Clock and date', description: 'Clock and today’s date', category: 'Utility', availableSizes: ['Small', 'Medium'], defaultSize: 'Small', defaultStyle: 'glass', sourceRoute: '/' },
];

export const DEFAULT_WIDGETS_GLOBAL: WidgetsGlobalSettings = {
  showOnStartup: false,
  hideOnFullscreen: true,
  hotkeyOnly: false,
  hotkeyLabel: 'Ctrl + Shift + W',
};

export const DEFAULT_PROTECTED_PATHS: string[] = [
  'C:\\Windows',
  'C:\\Windows\\System32',
  'C:\\Program Files',
  'C:\\Program Files (x86)',
  'C:\\ProgramData',
  'C:\\Boot',
];

export const DEFAULT_EXCLUSIONS: string[] = [
  'C:\\Windows',
  'C:\\Program Files\\Windows Defender',
];

export const ADMIN_FEATURES: string[] = [
  'Clean Windows Update cache (SoftwareDistribution)',
  'Start, stop, restart, and configure Windows services',
  'Modify Windows Firewall inbound and outbound rules',
  'Uninstall system apps and remove Appx packages',
  'Disconnect active user sessions',
  'Eject protected USB volumes',
  'Reboot directly into UEFI / BIOS firmware setup',
];

export const ABOUT_INFO: SettingsAboutInfo = {
  productName: 'DiskPilot',
  description: 'Windows desktop utility for storage, performance, network usage, and files.',
  buildChannel: 'Desktop',
  buildNote: 'Electron + systeminformation',
  desktopTarget: 'Electron',
  desktopTargetNote: 'Context-isolated IPC via window.api',
  dataSource: 'Live IPC',
  dataSourceNote: 'Real OS metrics and filesystem workers',
};

export const DATA_LIMIT_PRESETS: Record<'MB' | 'GB', DataLimitPreset[]> = {
  MB: [
    { label: '500 MB', value: 500, unit: 'MB' },
    { label: '1,000 MB', value: 1000, unit: 'MB' },
    { label: '2,500 MB', value: 2500, unit: 'MB' },
    { label: '5,000 MB', value: 5000, unit: 'MB' },
  ],
  GB: [
    { label: '10 GB', value: 10, unit: 'GB' },
    { label: '30 GB', value: 30, unit: 'GB' },
    { label: '80 GB', value: 80, unit: 'GB' },
    { label: '150 GB', value: 150, unit: 'GB' },
  ],
};

export const EMPTY_DATA_LIMIT: DataLimitConfig = {
  enabled: false,
  limitValue: 0,
  unit: 'GB',
  period: '30d',
  warnPercent: 80,
  actionOnReach: 'notify',
  perAppLimitsMB: {},
};

export const EXPORT_FORMATS: ExportFormatOption[] = [
  { id: 'json', fmt: 'JSON', tag: 'Machine-readable', desc: 'Full structured dump of all sections and raw bytes.' },
  { id: 'csv', fmt: 'CSV', tag: 'Spreadsheets', desc: 'Flat tables ready for Excel, Numbers, or BI tools.' },
  { id: 'html', fmt: 'HTML', tag: 'Shareable report', desc: 'Self-contained printable summary styled for review.' },
  { id: 'pdf', fmt: 'PDF', tag: 'Printable document', desc: 'Rendered PDF snapshot saved through the system dialog.' },
];

export const EMPTY_DOWNLOAD_SETTINGS: DownloadSettings = {
  maxSimultaneous: 2,
  speedLimitEnabled: false,
  speedLimitMBs: 0,
  topSpeedMBs: 0,
  scheduleEnabled: false,
  scheduleStart: '02:00',
  scheduleEnd: '06:00',
  autoSortEnabled: false,
  sortRules: [],
  watchClipboard: false,
  afterFinish: 'none',
  defaultDestination: '',
  clipboardSampleUrl: '',
};

export const EMPTY_SECURITY_CONFIG: SecurityConfig = {
  vaultRootPath: '',
  usbScanDrive: '',
  autorunBlockedDefault: true,
};

export const EMPTY_EXPLORER_METADATA: ExplorerMetadata = {
  defaultTabs: [],
  defaultNewTabPath: '',
  defaultOtherPanePath: '',
  defaultDesktopPath: '',
  defaultUsbPath: '',
  defaultStressPath: '',
  defaultDocsPath: '',
  defaultNewerThanDate: new Date().toISOString().slice(0, 10),
  availableTags: [],
  quickOpenApps: [],
  allOpenApps: [],
  comparePairs: [],
  fileOwner: '',
  exifAuthor: '',
  demoPin: '',
  demoExtractPasswordHint: '',
  defaultHost: '',
  defaultUsername: '',
  defaultUserRoot: '',
  defaultNewFolderName: 'New folder',
  shellVersions: {
    node: '',
    npm: '',
    python: '',
    powershell: '',
    wsl: '',
  },
  previousVersionTemplates: [],
};
