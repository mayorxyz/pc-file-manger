import type {
  AppUsageItem,
  BackgroundDataEntry,
  DataBundleInfo,
  DataLimitConfig,
  DataLimitPreset,
  FirewallRule,
  LiveConnection,
  SpeedLogPoint,
  SpeedTestMeta,
  TelemetryGroup,
  TotalUsageDataset,
  UptimeEvent,
  UsagePeriod,
} from '../types';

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

export const mockAppUsage: AppUsageItem[] = [
  {
    id: 'brave',
    app: 'Brave Browser',
    downMB: 640,
    upMB: 94,
    series: {
      today: [18, 24, 52, 84, 70, 96, 112, 88, 62, 54, 42, 32],
      '7d': [4.1, 4.8, 3.9, 5.4, 4.6, 5.1, 4.7],
      '30d': [4.0, 4.3, 4.7, 3.8, 5.2, 4.9, 4.4, 4.8, 5.1, 4.2, 4.6, 5.0],
    },
  },
  {
    id: 'docker',
    app: 'Docker Desktop',
    downMB: 410,
    upMB: 72,
    series: {
      today: [12, 16, 48, 92, 64, 30, 54, 46, 38, 34, 28, 20],
      '7d': [2.8, 3.2, 2.4, 4.1, 3.5, 2.9, 3.1],
      '30d': [2.5, 3.0, 2.7, 3.8, 2.9, 3.4, 4.0, 2.6, 3.1, 3.5, 2.8, 3.0],
    },
  },
  {
    id: 'winupd',
    app: 'Windows Update',
    downMB: 320,
    upMB: 18,
    series: {
      today: [8, 120, 96, 42, 24, 14, 10, 6, 4, 4, 6, 4],
      '7d': [1.2, 2.9, 0.8, 0.6, 2.4, 1.5, 2.1],
      '30d': [0.8, 1.9, 2.6, 0.9, 0.7, 3.1, 1.2, 0.6, 2.0, 1.1, 0.8, 2.2],
    },
  },
  {
    id: 'vscode',
    app: 'Visual Studio Code',
    downMB: 84,
    upMB: 22,
    series: {
      today: [4, 6, 12, 14, 10, 16, 12, 9, 8, 6, 5, 4],
      '7d': [0.6, 0.8, 0.7, 0.9, 0.7, 0.6, 0.7],
      '30d': [0.6, 0.7, 0.8, 0.6, 0.9, 0.7, 0.8, 0.6, 0.7, 0.8, 0.6, 0.7],
    },
  },
  {
    id: 'slack',
    app: 'Slack',
    downMB: 62,
    upMB: 28,
    series: {
      today: [2, 3, 8, 12, 11, 14, 10, 9, 7, 6, 4, 4],
      '7d': [0.5, 0.6, 0.6, 0.7, 0.5, 0.4, 0.6],
      '30d': [0.4, 0.5, 0.6, 0.5, 0.7, 0.6, 0.5, 0.6, 0.7, 0.5, 0.5, 0.6],
    },
  },
  {
    id: 'spotify',
    app: 'Spotify',
    downMB: 148,
    upMB: 9,
    series: {
      today: [0, 0, 14, 22, 18, 20, 24, 19, 16, 12, 8, 4],
      '7d': [1.0, 1.1, 0.9, 1.3, 1.2, 1.4, 1.1],
      '30d': [0.9, 1.1, 1.2, 1.0, 1.3, 1.1, 1.4, 1.0, 1.2, 1.1, 1.3, 1.0],
    },
  },
];

export const mockTotalUsage: Record<UsagePeriod, TotalUsageDataset> = {
  today: {
    unit: 'MB',
    buckets: [
      { label: '00:00', down: 42, up: 8 },
      { label: '02:00', down: 164, up: 14 },
      { label: '04:00', down: 196, up: 18 },
      { label: '06:00', down: 128, up: 22 },
      { label: '08:00', down: 168, up: 30 },
      { label: '10:00', down: 224, up: 38 },
      { label: '12:00', down: 262, up: 42 },
      { label: '14:00', down: 210, up: 34 },
      { label: '16:00', down: 184, up: 28 },
      { label: '18:00', down: 146, up: 22 },
      { label: '20:00', down: 112, up: 16 },
      { label: '22:00', down: 68, up: 12 },
    ],
  },
  '7d': {
    unit: 'GB',
    buckets: [
      { label: 'Mon', down: 1.9, up: 0.3 },
      { label: 'Tue', down: 2.4, up: 0.4 },
      { label: 'Wed', down: 1.7, up: 0.3 },
      { label: 'Thu', down: 2.8, up: 0.5 },
      { label: 'Fri', down: 2.2, up: 0.4 },
      { label: 'Sat', down: 2.6, up: 0.4 },
      { label: 'Sun', down: 1.8, up: 0.3 },
    ],
  },
  '30d': {
    unit: 'GB',
    buckets: Array.from({ length: 24 }, (_, idx) => {
      const day = idx + 1;
      const down = Number((1.6 + ((idx * 7) % 13) * 0.14).toFixed(1));
      const up = Number((0.25 + ((idx * 5) % 7) * 0.05).toFixed(1));
      return { label: `Dec ${day}`, down, up };
    }),
  },
};

export const mockSpeedTestMeta: SpeedTestMeta = {
  serverLabel: 'London, UK · Auto server · simulated',
  initialDownMbps: 94.2,
  initialUpMbps: 38.6,
  initialPingMs: 14,
  initialJitterMs: 3,
  initialSamples: [78, 86, 91, 95, 92, 94, 96, 94],
  history: [
    { id: 'sp-1', time: 'Today 09:12', downMbps: 94.2, upMbps: 38.6, pingMs: 14, jitterMs: 3 },
    { id: 'sp-2', time: 'Yesterday 21:40', downMbps: 89.5, upMbps: 36.1, pingMs: 17, jitterMs: 4 },
  ],
};

export const mockDataBundle: DataBundleInfo = {
  planName: 'Hotspot Monthly 30 GB',
  billingPeriod: 'DEC 1 – DEC 31',
  capGB: 30,
  usedGB: 25.8,
  daysLeft: 2,
  dailyBurnGB: 2.1,
  warnThresholdPct: 80,
  criticalThresholdPct: 95,
  dailyCapAlertGB: 2.5,
};

export const mockDefaultDataLimit: DataLimitConfig = {
  enabled: true,
  limitValue: 80,
  unit: 'GB',
  period: '30d',
  warnPercent: 80,
  actionOnReach: 'notify',
  perAppLimitsMB: {
    brave: 25000,
  },
};

export const mockDataLimitPresets: Record<'MB' | 'GB', DataLimitPreset[]> = {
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

export const mockSpeedLog: SpeedLogPoint[] = [
  { label: '00:00', actual: 94 },
  { label: '04:00', actual: 88 },
  { label: '06:42', actual: 18 },
  { label: '09:00', actual: 92 },
  { label: '12:00', actual: 96 },
  { label: '15:00', actual: 82 },
  { label: '18:00', actual: 90 },
];
