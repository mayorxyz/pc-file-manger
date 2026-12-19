import type {
  AlertItem,
  BackgroundDataEntry,
  DebloatApp,
  FirewallRule,
  HardwareLogEvent,
  InstalledApp,
  LiveConnection,
  PermissionEntry,
  TelemetryGroup,
  UptimeEvent,
  UsbDevice,
  VaultFolder,
  AutomationRule,
  PowerProfile,
  ActionLogEntry,
} from '../types';
import { GB, MB } from '../lib/format';

export const mockInstalledApps: InstalledApp[] = [
  {
    id: 'brave',
    name: 'Brave Browser',
    publisher: 'Brave Software, Inc.',
    version: '1.73.91',
    latestVersion: '1.74.48',
    sizeBytes: 1.42 * GB,
    programBytes: 510 * MB,
    dataBytes: 420 * MB,
    cacheBytes: 490 * MB,
    installPath: 'C:\\Program Files\\BraveSoftware\\Brave-Browser',
    lastUsed: 'Today, 09:28',
    unusedDays: 0,
    hasUpdate: true,
    hasUpdater: true,
    runsInBackground: true,
    runsAtStartup: false,
    autoUpdateBlocked: false,
    watchReblock: true,
    allowInternet: true,
    blockMetered: false,
    dailyCapMB: 2500,
    capAction: 'Alert',
    dataUsedTodayMB: 640,
    updaterItems: [
      { id: 'u1', label: 'BraveSoftwareUpdateTaskMachineCore', kind: 'Scheduled task', applied: false },
      { id: 'u2', label: 'Brave Update Service (brave)', kind: 'Service', applied: true },
      { id: 'u3', label: 'HKLM\\Policies\\BraveSoftware\\Update', kind: 'Registry policy', applied: false },
      { id: 'u4', label: 'Block braveupdate.exe outbound', kind: 'Firewall rule', applied: false },
    ],
    blockHistory: [
      { id: 'bh1', date: '2026-12-18 07:45', event: 'Scheduled task re-enabled after update check', outcome: 'Flagged' },
      { id: 'bh2', date: '2026-12-09 14:12', event: 'Auto-updater blocked by DiskPilot', outcome: 'Applied' },
    ],
    topDestinations: [
      { host: 'github.com', bytesMB: 210, port: 443, protocol: 'TCP' },
      { host: 'cdn.jsdelivr.net', bytesMB: 148, port: 443, protocol: 'TCP' },
      { host: 'updates.bravesoftware.com', bytesMB: 96, port: 443, protocol: 'TCP' },
    ],
    scheduledTasks: ['BraveSoftwareUpdateTaskMachineCore', 'BraveSoftwareUpdateTaskMachineUA'],
    services: ['Brave Update Service (brave)', 'Brave Elevation Service'],
    cacheFolders: [
      { path: 'C:\\Users\\alex\\AppData\\Local\\BraveSoftware\\Cache', sizeBytes: 420 * MB },
      { path: 'C:\\Users\\alex\\AppData\\Local\\BraveSoftware\\Code Cache', sizeBytes: 70 * MB },
    ],
    leftoverPaths: [
      { path: 'C:\\Users\\alex\\AppData\\Local\\BraveSoftware', sizeBytes: 910 * MB },
      { path: 'HKCU\\Software\\BraveSoftware', sizeBytes: 24 * 1024 },
    ],
  },
  {
    id: 'vscode',
    name: 'Visual Studio Code',
    publisher: 'Microsoft Corporation',
    version: '1.96.2',
    latestVersion: '1.96.2',
    sizeBytes: 1.84 * GB,
    programBytes: 420 * MB,
    dataBytes: 980 * MB,
    cacheBytes: 440 * MB,
    installPath: 'C:\\Users\\alex\\AppData\\Local\\Programs\\Microsoft VS Code',
    lastUsed: 'Today, 09:20',
    unusedDays: 0,
    hasUpdate: false,
    hasUpdater: true,
    runsInBackground: false,
    runsAtStartup: false,
    autoUpdateBlocked: false,
    watchReblock: false,
    allowInternet: true,
    blockMetered: false,
    dailyCapMB: 1000,
    capAction: 'Alert',
    dataUsedTodayMB: 84,
    updaterItems: [
      { id: 'v1', label: 'Code.exe background update mode', kind: 'Registry policy', applied: false },
    ],
    blockHistory: [],
    topDestinations: [
      { host: 'update.code.visualstudio.com', bytesMB: 42, port: 443, protocol: 'TCP' },
      { host: 'marketplace.visualstudio.com', bytesMB: 28, port: 443, protocol: 'TCP' },
    ],
    scheduledTasks: [],
    services: [],
    cacheFolders: [{ path: 'C:\\Users\\alex\\AppData\\Roaming\\Code\\Cache', sizeBytes: 440 * MB }],
    leftoverPaths: [{ path: 'C:\\Users\\alex\\AppData\\Roaming\\Code', sizeBytes: 1.42 * GB }],
  },
  {
    id: 'docker',
    name: 'Docker Desktop',
    publisher: 'Docker Inc.',
    version: '4.36.0',
    latestVersion: '4.37.1',
    sizeBytes: 9.8 * GB,
    programBytes: 2.1 * GB,
    dataBytes: 6.4 * GB,
    cacheBytes: 1.3 * GB,
    installPath: 'C:\\Program Files\\Docker\\Docker',
    lastUsed: 'Today, 08:15',
    unusedDays: 0,
    hasUpdate: true,
    hasUpdater: true,
    runsInBackground: true,
    runsAtStartup: true,
    autoUpdateBlocked: true,
    watchReblock: true,
    allowInternet: true,
    blockMetered: true,
    dailyCapMB: 4000,
    capAction: 'Throttle',
    dataUsedTodayMB: 480,
    updaterItems: [
      { id: 'd1', label: 'Docker Auto-Update Policy', kind: 'Registry policy', applied: true },
      { id: 'd2', label: 'Block desktop.docker.com/win', kind: 'Firewall rule', applied: true },
    ],
    blockHistory: [
      { id: 'dbh1', date: '2026-12-12 10:04', event: 'Blocked 4.37 download prompt on metered Wi-Fi', outcome: 'Applied' },
    ],
    topDestinations: [
      { host: 'registry-1.docker.io', bytesMB: 412, port: 443, protocol: 'TCP' },
    ],
    scheduledTasks: ['DockerDesktopStart'],
    services: ['com.docker.service'],
    cacheFolders: [{ path: 'C:\\ProgramData\\DockerDesktop\\buildkit', sizeBytes: 1.3 * GB }],
    leftoverPaths: [{ path: 'C:\\Users\\alex\\.docker', sizeBytes: 640 * MB }],
  },
  {
    id: 'blender',
    name: 'Blender',
    publisher: 'Blender Foundation',
    version: '4.2.1',
    latestVersion: '4.3.0',
    sizeBytes: 2.4 * GB,
    programBytes: 1.8 * GB,
    dataBytes: 410 * MB,
    cacheBytes: 190 * MB,
    installPath: 'C:\\Program Files\\Blender Foundation\\Blender 4.2',
    lastUsed: '2026-08-22',
    unusedDays: 118,
    hasUpdate: true,
    hasUpdater: false,
    runsInBackground: false,
    runsAtStartup: false,
    autoUpdateBlocked: false,
    watchReblock: false,
    allowInternet: false,
    blockMetered: true,
    dailyCapMB: 200,
    capAction: 'Block',
    dataUsedTodayMB: 0,
    updaterItems: [],
    blockHistory: [],
    topDestinations: [],
    scheduledTasks: [],
    services: [],
    cacheFolders: [{ path: 'C:\\Users\\alex\\AppData\\Roaming\\Blender Foundation\\Cache', sizeBytes: 190 * MB }],
    leftoverPaths: [{ path: 'C:\\Users\\alex\\AppData\\Roaming\\Blender Foundation', sizeBytes: 600 * MB }],
  },
];

export const mockDebloatApps: DebloatApp[] = [
  { id: 'db-1', name: 'Clipchamp', publisher: 'Microsoft Corporation', sizeBytes: 148 * MB, recommended: true, description: 'Preinstalled video editor unused on this PC.', removed: false },
  { id: 'db-2', name: 'Microsoft News', publisher: 'Microsoft Corporation', sizeBytes: 94 * MB, recommended: true, description: 'Background widget feed and news notifier.', removed: false },
  { id: 'db-3', name: 'Xbox Game Bar', publisher: 'Microsoft Corporation', sizeBytes: 210 * MB, recommended: false, description: 'Overlay recording utility. Keep if you record gameplay.', removed: false },
  { id: 'db-4', name: 'Solitaire & Casual Games', publisher: 'Microsoft Studios', sizeBytes: 186 * MB, recommended: true, description: 'Bundled casual games collection.', removed: false },
  { id: 'db-5', name: 'Cortana Stub', publisher: 'Microsoft Corporation', sizeBytes: 42 * MB, recommended: true, description: 'Legacy assistant placeholder package.', removed: true },
];

export const mockBackgroundData: BackgroundDataEntry[] = [
  { id: 'bg-1', app: 'Windows Delivery Optimization', volumeMB: 148, timeWindow: '02:00 – 05:30', risk: 'Review', status: 'Monitoring', reason: 'Uploaded cached update shards over idle Wi-Fi.' },
  { id: 'bg-2', app: 'Brave Update Helper', volumeMB: 96, timeWindow: '07:40 – 07:48', risk: 'Critical', status: 'Blocked', reason: 'Re-enabled scheduled task and checked binary feed.' },
  { id: 'bg-3', app: 'OneDrive Sync', volumeMB: 42, timeWindow: '08:12 – 08:29', risk: 'Safe', status: 'Allowed', reason: 'Synced 6 changed documents.' },
  { id: 'bg-4', app: 'Adobe Creative Cloud', volumeMB: 28, timeWindow: '06:15 – 06:21', risk: 'Review', status: 'Monitoring', reason: 'Telemetry heartbeat and font catalog ping.' },
  { id: 'bg-5', app: 'NVIDIA Container', volumeMB: 16, timeWindow: '04:00 – 04:02', risk: 'Safe', status: 'Allowed', reason: 'Driver availability check.' },
  { id: 'bg-6', app: 'Microsoft Edge Update', volumeMB: 10, timeWindow: '03:18 – 03:19', risk: 'Review', status: 'Blocked', reason: 'Silent check while browser closed.' },
];

export const mockConnections: LiveConnection[] = [
  { id: 'cn-1', process: 'brave.exe', pid: 12480, localAddr: '192.168.1.42:54112', remoteHost: 'github.com', remoteIp: '140.82.114.4', port: 443, protocol: 'TCP', state: 'ESTABLISHED', country: 'US', blocked: false },
  { id: 'cn-2', process: 'Code.exe', pid: 9412, localAddr: '192.168.1.42:54218', remoteHost: 'marketplace.visualstudio.com', remoteIp: '13.107.42.16', port: 443, protocol: 'TCP', state: 'ESTABLISHED', country: 'US', blocked: false },
  { id: 'cn-3', process: 'svchost.exe', pid: 1840, localAddr: '192.168.1.42:53901', remoteHost: 'v10.events.data.microsoft.com', remoteIp: '20.42.65.91', port: 443, protocol: 'TCP', state: 'TIME_WAIT', country: 'US', blocked: false },
  { id: 'cn-4', process: 'docker.exe', pid: 14220, localAddr: '192.168.1.42:54310', remoteHost: 'registry-1.docker.io', remoteIp: '54.236.113.205', port: 443, protocol: 'TCP', state: 'ESTABLISHED', country: 'US', blocked: false },
  { id: 'cn-5', process: 'OneDrive.exe', pid: 6218, localAddr: '192.168.1.42:53780', remoteHost: 'onedrive.live.com', remoteIp: '13.107.136.9', port: 443, protocol: 'TCP', state: 'CLOSE_WAIT', country: 'IE', blocked: false },
];

export const mockFirewallRules: FirewallRule[] = [
  { id: 'fw-1', app: 'Brave Update Service', direction: 'Outbound', action: 'Block', protocol: 'TCP', port: '443', enabled: true },
  { id: 'fw-2', app: 'Blender 4.2', direction: 'Outbound', action: 'Block', protocol: 'Any', port: 'Any', enabled: true },
  { id: 'fw-3', app: 'Docker Desktop', direction: 'Inbound', action: 'Allow', protocol: 'TCP', port: '2375', enabled: true },
  { id: 'fw-4', app: 'Windows Telemetry Host', direction: 'Outbound', action: 'Block', protocol: 'TCP', port: '443', enabled: false },
];

export const mockTelemetryGroups: TelemetryGroup[] = [
  {
    id: 'tg-win',
    category: 'Windows',
    items: [
      { id: 'tm-1', name: 'Diagnostics & feedback', endpoint: 'v10.events.data.microsoft.com', description: 'Usage metrics and diagnostic crash telemetry.', blocked: true, recommended: true },
      { id: 'tm-2', name: 'Advertising ID tracking', endpoint: 'adnxs.com / bingads', description: 'Cross-app personalization identifier.', blocked: true, recommended: true },
      { id: 'tm-3', name: 'SmartScreen checks', endpoint: 'nav.smartscreen.microsoft.com', description: 'Reputation lookup for unknown executables.', blocked: false, recommended: false },
    ],
  },
  {
    id: 'tg-browsers',
    category: 'Browsers',
    items: [
      { id: 'tm-4', name: 'Edge telemetry upload', endpoint: 'edge.microsoft.com/metrics', description: 'Browser session telemetry.', blocked: true, recommended: true },
      { id: 'tm-5', name: 'Brave P3A anonymous stats', endpoint: 'star-randsrv.bsg.brave.com', description: 'Privacy-preserving feature counters.', blocked: false, recommended: true },
    ],
  },
  {
    id: 'tg-drivers',
    category: 'Drivers & Office',
    items: [
      { id: 'tm-6', name: 'NVIDIA telemetry container', endpoint: 'telemetry.gfe.nvidia.com', description: 'GeForce Experience usage logging.', blocked: true, recommended: true },
      { id: 'tm-7', name: 'Office Click-to-Run metrics', endpoint: 'officeclient.microsoft.com', description: 'Feature adoption beacons.', blocked: false, recommended: true },
    ],
  },
];

export const mockUptimeEvents: UptimeEvent[] = [
  { id: 'up-1', time: 'Today, 06:42', type: 'Speed dip', durationSec: 210, downMbps: 8.4, latencyMs: 112, note: 'ISP routing congestion detected.' },
  { id: 'up-2', time: 'Yesterday, 21:14', type: 'Outage', durationSec: 95, downMbps: 0, latencyMs: 0, note: 'DNS timeout on primary gateway.' },
  { id: 'up-3', time: '2026-12-15 14:30', type: 'High latency', durationSec: 420, downMbps: 42.1, latencyMs: 245, note: 'Wi-Fi channel interference.' },
];

export const mockHardwareLog: HardwareLogEvent[] = [
  { id: 'hl-1', date: '2026-12-14', category: 'Driver', title: 'Intel Iris Xe driver updated', detail: '31.0.101.5186 → 32.0.101.6129', severity: 'good' },
  { id: 'hl-2', date: '2026-12-02', category: 'Battery', title: 'Full charge capacity dropped 2%', detail: '47,820 mWh → 46,860 mWh (86% health)', severity: 'warning' },
  { id: 'hl-3', date: '2026-10-19', category: 'Storage', title: 'Secondary HDD connected', detail: 'WDC WD10EZEX · 1 TB SATA III', severity: 'info' },
  { id: 'hl-4', date: '2026-08-04', category: 'BIOS', title: 'Firmware updated to v1.24', detail: 'Added TPM 2.0 errata fix & improved fan curve', severity: 'good' },
  { id: 'hl-5', date: '2026-04-11', category: 'RAM', title: 'SODIMM slot A populated', detail: '16 GB DDR4-3200 Samsung (slot B empty)', severity: 'info' },
];

export const mockPermissions: PermissionEntry[] = [
  { id: 'pm-1', app: 'Microsoft Teams', camera: 'Today, 08:50', microphone: 'Today, 08:50', location: null },
  { id: 'pm-2', app: 'Brave Browser', camera: '2026-12-14', microphone: '2026-12-14', location: 'Yesterday' },
  { id: 'pm-3', app: 'Weather Widget', camera: null, microphone: null, location: 'Today, 09:01' },
  { id: 'pm-4', app: 'OBS Studio', camera: '2026-12-08', microphone: '2026-12-08', location: null },
];

export const mockUsbDevices: UsbDevice[] = [
  { id: 'usb-1', name: 'SanDisk Ultra Flair', vendor: 'SanDisk', letter: 'E:', capacityGB: 64, status: 'Connected', lastSeen: 'Connected now', serial: '4C530001241012118204' },
  { id: 'usb-2', name: 'Logitech Receiver', vendor: 'Logitech', status: 'Connected', lastSeen: 'Connected now', serial: 'HID-LOGI-0842' },
  { id: 'usb-3', name: 'Kingston DataTraveler', vendor: 'Kingston', capacityGB: 32, status: 'History', lastSeen: '2026-12-09', serial: '001CC0EC34A1' },
];

export const mockVaults: VaultFolder[] = [
  { id: 'vl-1', name: 'Identity & Legal', path: 'C:\\Users\\alex\\Vaults\\Legal', sizeBytes: 342 * MB, fileCount: 28, locked: true, lastAccessed: '2026-12-10' },
  { id: 'vl-2', name: 'API Recovery Keys', path: 'C:\\Users\\alex\\Vaults\\Keys', sizeBytes: 4.2 * MB, fileCount: 11, locked: true, lastAccessed: '2026-12-16' },
];

export const mockAutomationRules: AutomationRule[] = [
  { id: 'au-1', name: 'Auto-clean junk on low space', trigger: 'Free space < 10 GB on C:', condition: 'No installer running', action: 'Clean Safe junk categories', enabled: true, lastTriggered: '2026-12-11' },
  { id: 'au-2', name: 'Pause heavy updaters on hotspot', trigger: 'Network is metered', condition: 'Any updater active', action: 'Block outbound updater traffic', enabled: true, lastTriggered: 'Today, 07:45' },
  { id: 'au-3', name: 'Weekly Downloads tidy', trigger: 'Every Sunday at 20:00', condition: 'Always dry-run enabled', action: 'Queue Auto-arrange preview', enabled: false, lastTriggered: 'Never' },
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
