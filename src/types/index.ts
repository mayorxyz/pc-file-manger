export type PillTone = 'healthy' | 'warning' | 'critical' | 'idle' | 'running' | 'neutral';

export type DevPageState = 'normal' | 'loading' | 'empty' | 'error';

export type ThemeMode = 'light' | 'dark' | 'system';
export type DensityMode = 'compact' | 'default' | 'comfortable';
export type AccentTone = 'obsidian' | 'graphite' | 'slate' | 'stone';
export type FontSizeMode = 'small' | 'default' | 'large';
export type ElevationMode = 'standard' | 'administrator';

/* ---------- STORAGE ---------- */
export interface DriveInfo {
  id: string;
  letter: string;
  label: string;
  type: 'SSD' | 'HDD' | 'Removable';
  bus: string;
  fileSystem: string;
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
  health: PillTone;
  healthLabel: string;
  temperatureC: number;
  powerOnHours: number;
  wearPercent: number;
  tbwUsed: number;
  tbwRated: number;
  readSpeedMBs: number;
  writeSpeedMBs: number;
  lastScan: string;
  categories: { name: string; bytes: number; colorVar: string }[];
  topFolders: FolderSummary[];
  scanHistory: { date: string; durationSec: number; files: number; usedBytes: number }[];
  smartAttributes: { id: string; name: string; current: number; worst: number; threshold: number; raw: string; status: PillTone }[];
}

export interface FolderSummary {
  id: string;
  name: string;
  path: string;
  sizeBytes: number;
  itemCount: number;
  percentOfParent: number;
  modified: string;
  growth30d: number[];
  children?: FolderSummary[];
}

export interface StorageDayPoint {
  date: string;
  label: string;
  appsGB: number;
  mediaGB: number;
  systemGB: number;
  otherGB: number;
  totalGB: number;
}

export interface AnalyzedFileRow {
  id: string;
  name: string;
  path: string;
  ext: string;
  type: 'Video' | 'Image' | 'Archive' | 'Code' | 'Document' | 'System' | 'Audio' | 'Installer';
  sizeBytes: number;
  modified: string;
  modifiedDaysAgo: number;
  sha256: string;
  lockedBy?: string;
}

export interface StorageCategoryBreakdown {
  id: string;
  name: string;
  description: string;
  bytes: number;
  itemCount: number;
  colorVar: string;
  locations: string[];
  to: string;
  reclaimable?: boolean;
}

export interface JunkCategory {
  id: string;
  name: string;
  description: string;
  sizeBytes: number;
  fileCount: number;
  risk: 'Safe' | 'Review';
  selected: boolean;
  files: { id: string; path: string; sizeBytes: number; modified: string }[];
}

export interface DuplicateGroup {
  id: string;
  name: string;
  ext: string;
  type: 'Image' | 'Document' | 'Video' | 'Archive' | 'Audio';
  sizeBytes: number;
  wastedBytes: number;
  sha256: string;
  copies: { id: string; path: string; modified: string; drive: string; keep: boolean }[];
}

export interface DevCacheProject {
  id: string;
  name: string;
  path: string;
  kind: 'node_modules' | 'target' | 'venv' | 'docker' | 'gradle';
  sizeBytes: number;
  lastModified: string;
  cleaned?: boolean;
}

export interface RecycleItem {
  id: string;
  name: string;
  originalPath: string;
  deletedAt: string;
  sizeBytes: number;
  type: string;
}

/* ---------- FILES ---------- */
export interface FileEntry {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  isDir: boolean;
  ext: string;
  type: string;
  sizeBytes: number;
  modified: string;
  tags: string[];
  lockedBy?: string;
  previewText?: string;
  sha256?: string;
}

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  scope: string;
  typeFilter: string;
  matchCount: number;
}

export interface FileTag {
  id: string;
  name: string;
  color: string;
  count: number;
}

export interface SmartCollection {
  id: string;
  name: string;
  ruleSummary: string;
  count: number;
  sizeBytes: number;
  updatedAt: string;
}

export interface ArrangeRule {
  id: string;
  name: string;
  enabled: boolean;
  lastRun: string;
  filesMoved: number;
  sourceFolder: string;
  conditions: { id: string; field: 'extension' | 'size' | 'name' | 'ageDays'; operator: 'is' | 'contains' | 'gt' | 'lt'; value: string }[];
  destinationTemplate: string;
  conflictPolicy: 'rename' | 'skip' | 'overwrite_older';
}

export interface ArrangePreviewItem {
  id: string;
  source: string;
  destination: string;
  ruleName: string;
  conflict: boolean;
  sizeBytes: number;
}

export interface ArrangeBatch {
  id: string;
  runAt: string;
  ruleName: string;
  filesMoved: number;
  totalBytes: number;
  undone: boolean;
}

export interface TransferJob {
  id: string;
  name: string;
  source: string;
  destination: string;
  totalBytes: number;
  copiedBytes: number;
  speedMBs: number;
  etaSec: number;
  status: 'Running' | 'Paused' | 'Completed' | 'Cancelled';
  verifyAfterCopy: boolean;
  conflicts?: { id: string; fileName: string; sourceDate: string; destDate: string; resolution: 'replace' | 'skip' | 'keep_both' }[];
}

/* ---------- PERFORMANCE ---------- */
export interface ProcessItem {
  pid: number;
  name: string;
  group: 'Apps' | 'Background' | 'Windows';
  publisher: string;
  path: string;
  commandLine: string;
  user: string;
  status: 'Running' | 'Suspended' | 'Idle';
  cpu: number;
  memoryMB: number;
  diskMBs: number;
  netMbps: number;
  gpu: number;
  powerUsage: 'Very low' | 'Low' | 'Moderate' | 'High';
  threads: number;
  handles: number;
  uptime: string;
  children?: { pid: number; name: string; cpu: number; memoryMB: number }[];
}

export interface AppHistoryRow {
  id: string;
  name: string;
  publisher: string;
  cpuTimeMin: number;
  networkMB: number;
  meteredMB: number;
  tileUpdates: number;
  downloadsMB: number;
}

export interface ScreenTimeDay {
  day: string;
  date: string;
  minutes: number;
}

export interface AppScreenTime {
  id: string;
  name: string;
  publisher: string;
  minutes: number;
}

export interface StartupEntry {
  id: string;
  name: string;
  publisher: string;
  path: string;
  enabled: boolean;
  impact: 'High' | 'Medium' | 'Low' | 'Not measured';
  bootTimeMs: number;
  type: 'Registry' | 'Task' | 'Service' | 'Extension';
  signature: 'Verified' | 'Unsigned' | 'Unknown';
  isNew?: boolean;
}

export interface UserSession {
  id: string;
  username: string;
  status: 'Active' | 'Disconnected';
  sessionId: number;
  cpu: number;
  memoryMB: number;
  diskMBs: number;
  networkMbps: number;
}

export interface ServiceItem {
  name: string;
  displayName: string;
  pid: number | null;
  description: string;
  status: 'Running' | 'Stopped' | 'Paused';
  startupType: 'Automatic' | 'Manual' | 'Disabled';
  group: string;
  account: string;
  linkedProcess: string;
  dependencies: string[];
  recoveryFirst: string;
}

/* ---------- APPS ---------- */
export interface InstalledApp {
  id: string;
  name: string;
  publisher: string;
  version: string;
  latestVersion: string;
  sizeBytes: number;
  programBytes: number;
  dataBytes: number;
  cacheBytes: number;
  installPath: string;
  lastUsed: string;
  unusedDays: number;
  hasUpdate: boolean;
  hasUpdater: boolean;
  runsInBackground: boolean;
  runsAtStartup: boolean;
  autoUpdateBlocked: boolean;
  watchReblock: boolean;
  allowInternet: boolean;
  blockMetered: boolean;
  dailyCapMB: number;
  capAction: 'Alert' | 'Throttle' | 'Block';
  dataUsedTodayMB: number;
  updaterItems: { id: string; label: string; kind: 'Scheduled task' | 'Service' | 'Registry policy' | 'Firewall rule'; applied: boolean }[];
  blockHistory: { id: string; date: string; event: string; outcome: string }[];
  topDestinations: { host: string; bytesMB: number; port: number; protocol: string }[];
  scheduledTasks: string[];
  services: string[];
  cacheFolders: { path: string; sizeBytes: number }[];
  leftoverPaths: { path: string; sizeBytes: number }[];
}

export interface DebloatApp {
  id: string;
  name: string;
  publisher: string;
  sizeBytes: number;
  recommended: boolean;
  description: string;
  removed: boolean;
}

/* ---------- NETWORK ---------- */
export interface BackgroundDataEntry {
  id: string;
  app: string;
  volumeMB: number;
  timeWindow: string;
  risk: 'Safe' | 'Review' | 'Critical';
  status: 'Allowed' | 'Blocked' | 'Monitoring';
  reason: string;
}

export interface LiveConnection {
  id: string;
  process: string;
  pid: number;
  localAddr: string;
  remoteHost: string;
  remoteIp: string;
  port: number;
  protocol: 'TCP' | 'UDP';
  state: 'ESTABLISHED' | 'LISTENING' | 'TIME_WAIT' | 'CLOSE_WAIT';
  country: string;
  blocked: boolean;
}

export interface FirewallRule {
  id: string;
  app: string;
  direction: 'Inbound' | 'Outbound';
  action: 'Allow' | 'Block';
  protocol: 'Any' | 'TCP' | 'UDP';
  port: string;
  enabled: boolean;
}

export interface TelemetryGroup {
  id: string;
  category: string;
  items: { id: string; name: string; endpoint: string; description: string; blocked: boolean; recommended: boolean }[];
}

export interface UptimeEvent {
  id: string;
  time: string;
  type: 'Outage' | 'Speed dip' | 'High latency';
  durationSec: number;
  downMbps: number;
  latencyMs: number;
  note: string;
}

/* ---------- SYSTEM ---------- */
export interface HardwareLogEvent {
  id: string;
  date: string;
  category: 'RAM' | 'Storage' | 'Driver' | 'BIOS' | 'Battery';
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'good';
}

/* ---------- SECURITY ---------- */
export interface PermissionEntry {
  id: string;
  app: string;
  camera: string | null;
  microphone: string | null;
  location: string | null;
}

export interface UsbDevice {
  id: string;
  name: string;
  vendor: string;
  letter?: string;
  capacityGB?: number;
  status: 'Connected' | 'History';
  lastSeen: string;
  serial: string;
}

export interface VaultFolder {
  id: string;
  name: string;
  path: string;
  sizeBytes: number;
  fileCount: number;
  locked: boolean;
  lastAccessed: string;
}

/* ---------- AUTOMATION & REPORTS ---------- */
export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  enabled: boolean;
  lastTriggered: string;
}

export interface PowerProfile {
  id: 'work' | 'gaming' | 'battery' | string;
  name: string;
  description: string;
  changes: string[];
  active: boolean;
}

export interface ActionLogEntry {
  id: string;
  batchId: string;
  timestamp: string;
  operation:
    | 'Clean'
    | 'Delete'
    | 'Move'
    | 'Block'
    | 'Restore'
    | 'Uninstall'
    | 'Service'
    | 'Scan leftovers'
    | 'Clean leftovers'
    | 'Integrity check'
    | 'Inspect thermals'
    | 'Download';
  source: string;
  destination: string;
  sizeBytes: number;
  status: 'Completed' | 'Undone' | 'Failed';
  undoable: boolean;
}

export interface AlertItem {
  id: string;
  title: string;
  detail: string;
  tone: 'warning' | 'critical' | 'healthy';
  time: string;
  read: boolean;
  actionLabel: string;
  actionPath: string;
}

/* ---------- EXTENDED STORAGE ---------- */
export interface StorageForecastPoint {
  label: string;
  actual?: number;
  projected?: number;
}

export interface StorageForecastMeta {
  weeksRemaining: number;
  projectedFullDate: string;
  dailyGrowthGB: number;
  scenarioExtraWeeks: number;
  reclaimableTargetGB: number;
  driveId: string;
}

export interface DriveWipeConfig {
  id: string;
  path: string;
  label: string;
  minutesPerPass: number;
}

/* ---------- EXTENDED PERFORMANCE ---------- */
export interface PerfHardwareSpecs {
  cpuCores: number;
  cpuThreads: number;
  cpuBaseGHz: number;
  cpuProcesses: number;
  cpuThreadsCount: number;
  cpuHandles: number;
  cpuUptime: string;
  cpuCacheSummary: string;
  ramCachedGB: number;
  ramCommittedGB: number;
  ramCommitLimitGB: number;
  ramSpeedMTs: number;
  ramSlotsUsed: string;
  diskModel: string;
  diskTypeLabel: string;
  diskLatencyMs: number;
  netAdapter: string;
  netSsid: string;
  netLinkSpeed: string;
  netIpv4: string;
  gpuName: string;
  gpuSharedUsedGB: number;
  gpuSharedTotalGB: number;
  gpuDriverDate: string;
  batteryEta: string;
  batteryCycles: number;
  lastBiosBootSec: number;
}

/* ---------- EXTENDED NETWORK ---------- */
export type UsagePeriod = 'today' | '7d' | '30d';

export interface AppUsageItem {
  id: string;
  app: string;
  downMB: number;
  upMB: number;
  series: Record<UsagePeriod, number[]>;
}

export interface TotalUsageBucket {
  label: string;
  down: number;
  up: number;
}

export interface TotalUsageDataset {
  unit: 'MB' | 'GB';
  buckets: TotalUsageBucket[];
}

export interface SpeedCheckResult {
  id: string;
  time: string;
  downMbps: number;
  upMbps: number;
  pingMs: number;
  jitterMs: number;
}

export interface SpeedTestMeta {
  serverLabel: string;
  initialDownMbps: number;
  initialUpMbps: number;
  initialPingMs: number;
  initialJitterMs: number;
  initialSamples: number[];
  history: SpeedCheckResult[];
}

export interface DataBundleInfo {
  planName: string;
  billingPeriod: string;
  capGB: number;
  usedGB: number;
  daysLeft: number;
  dailyBurnGB: number;
  warnThresholdPct: number;
  criticalThresholdPct: number;
  dailyCapAlertGB: number;
}

export type DataLimitUnit = 'MB' | 'GB';
export type DataLimitAction = 'notify' | 'pause_background' | 'throttle';

export interface DataLimitConfig {
  enabled: boolean;
  limitValue: number;
  unit: DataLimitUnit;
  period: UsagePeriod;
  warnPercent: number;
  actionOnReach: DataLimitAction;
  perAppLimitsMB: Record<string, number>;
}

export interface DataLimitPreset {
  label: string;
  value: number;
  unit: DataLimitUnit;
}

export interface SpeedLogPoint {
  label: string;
  actual: number;
}

/* ---------- EXTENDED SYSTEM ---------- */
export interface KeyValueEntry {
  key: string;
  value: string;
  mono?: boolean;
}

export interface SystemOverview {
  deviceName: string;
  model: string;
  shortModel: string;
  os: string;
  osShort: string;
  build: string;
  uptime: string;
  cpu: string;
  cpuShort: string;
  cpuCoresLabel: string;
  cpuBaseBoost: string;
  cpuCache: string;
  cpuSocket: string;
  cpuTdp: string;
  cpuVirt: string;
  memory: string;
  memoryShort: string;
  memoryInstalledGB: number;
  memoryMaxGB: number;
  memorySlotsSummary: string;
  gpu: string;
  gpuShort: string;
  gpuDriver: string;
  gpuDriverDateLabel: string;
  gpuDriverYear: string;
  primaryPanel: string;
  storage: string;
  biosVersion: string;
  biosShort: string;
  biosVendor: string;
  biosReleaseDate: string;
  smbiosVersion: string;
  bootMode: string;
  secureBoot: string;
  tpmVersion: string;
  vtX: string;
  batteryHealth: number;
  batteryCycles: number;
  ssdWear: number;
  ssdTbwWritten: number;
  tempsC: number;
  tempsStatus: string;
}

export interface BiosSettingItem {
  name: string;
  state: string;
  ok: boolean;
  note: string;
}

export interface BiosVendorKey {
  brand: string;
  key: string;
}

export interface MemorySlotInfo {
  id: 'slot-a' | 'slot-b';
  slot: string;
  title: string;
  subtitle: string;
  filled: boolean;
  specLabel: string;
  vendorSummary: string;
  actionLabel: string;
  partNumberCopy: string;
  otherId: 'slot-a' | 'slot-b';
  otherTitle: string;
  upgradeNote: string;
  module: KeyValueEntry[];
}

export interface BatteryWearPoint {
  label: string;
  actual: number;
}

export interface BatteryDrainRow {
  id: string;
  app: string;
  share: number;
  hours: string;
  state: 'Foreground' | 'Background' | 'Hardware';
}

export interface BatteryCyclePoint {
  time: string;
  percent: number;
  state: 'charging' | 'discharging' | 'plugged';
}

export interface BatteryInfo {
  currentPercent: number;
  chargingStatus: 'Charging' | 'Discharging' | 'Plugged in';
  healthPercent: number;
  fullChargeMWh: number;
  designCapacityMWh: number;
  cyclesUsed: number;
  cyclesMax: number;
  chemistry: string;
  chargeThreshold: string;
  currentVoltage: string;
  projectedReplacement: string;
  wearData: BatteryWearPoint[];
  drainRows: BatteryDrainRow[];
  dailyCycle: BatteryCyclePoint[];
}

export interface DisplayDevice {
  id: string;
  role: string;
  name: string;
  model: string;
  size: number;
  w: number;
  h: number;
  hz: number;
  external?: boolean;
}

export interface UpgradeItem {
  id: 'memory' | 'storage' | 'battery';
  category: string;
  status: string;
  body: string;
  recommended: string;
  slots?: { label: string; filled?: boolean }[];
  healthPercent?: number;
}

export interface Win11CheckItem {
  item: string;
  detail: string;
  pass: boolean;
}

/* ---------- EXTENDED AUTOMATION & REPORTS ---------- */
export interface AutomationRuleTemplate {
  name: string;
  trigger: string;
  condition: string;
  action: string;
}

export interface MaintenanceConfig {
  scheduleLabel: string;
  scheduleShort: string;
  conditionNote: string;
  estimatedReclaimGB: number;
  steps: string[];
}

export interface AlertThresholdItem {
  id: string;
  label: string;
  val: string;
  unit: string;
  max: number;
  hint: string;
  channel: string;
}

export interface ExportFormatOption {
  id: string;
  fmt: string;
  tag: string;
  desc: string;
}

/* ---------- EXTENDED SETTINGS ---------- */
export interface SettingsAboutInfo {
  productName: string;
  description: string;
  buildChannel: string;
  buildNote: string;
  desktopTarget: string;
  desktopTargetNote: string;
  dataSource: string;
  dataSourceNote: string;
}

/* ---------- EXTENDED FILES / EXPLORER ---------- */
export interface ComparePairPreset {
  label: string;
  left: string;
  right: string;
}

export interface FileVersionSnapshot {
  id: string;
  time: string;
  sizeFactor: number;
}

export interface ExplorerMetadata {
  defaultTabs: { id: string; path: string }[];
  defaultNewTabPath: string;
  defaultOtherPanePath: string;
  defaultDesktopPath: string;
  defaultUsbPath: string;
  defaultStressPath: string;
  defaultDocsPath: string;
  defaultNewerThanDate: string;
  availableTags: string[];
  quickOpenApps: string[];
  allOpenApps: string[];
  comparePairs: ComparePairPreset[];
  fileOwner: string;
  exifAuthor: string;
  demoPin: string;
  demoExtractPasswordHint: string;
  defaultHost: string;
  defaultUsername: string;
  defaultUserRoot: string;
  defaultNewFolderName: string;
  shellVersions: {
    node: string;
    npm: string;
    python: string;
    powershell: string;
    wsl: string;
  };
  previousVersionTemplates: FileVersionSnapshot[];
}

/* ---------- EXTENDED SECURITY ---------- */
export interface SecurityConfig {
  vaultRootPath: string;
  usbScanDrive: string;
  autorunBlockedDefault: boolean;
}

/* ---------- LEFTOVER UNINSTALL CLEANER ---------- */
export type LeftoverItemKind = 'Folder' | 'File' | 'Registry';
export type LeftoverRisk = 'Safe' | 'Review';

export interface LeftoverItem {
  id: string;
  appId: string;
  appName: string;
  kind: LeftoverItemKind;
  path: string;
  sizeBytes: number;
  risk: LeftoverRisk;
  note: string;
}

export interface LeftoverAppGroup {
  id: string;
  appName: string;
  removedDate: string;
  summary: string;
}

/* ---------- FILE INTEGRITY CHECKER ---------- */
export type HashAlgorithm = 'SHA-256' | 'SHA-1' | 'MD5';
export type IntegrityVerdict = 'Match' | 'Mismatch' | 'Calculated';

export interface IntegrityCheckRecord {
  id: string;
  fileName: string;
  filePath: string;
  sizeBytes: number;
  algorithm: HashAlgorithm;
  calculatedHash: string;
  expectedHash?: string;
  verdict: IntegrityVerdict;
  checkedAt: string;
}

/* ---------- TEMPERATURE & FANS ---------- */
export type ThermalSensorKey = 'cpu' | 'gpu' | 'ssd';

export interface ThermalSensorSpec {
  key: 'cpu' | 'gpu' | 'ssd' | 'battery';
  label: string;
  currentC: number;
  normalMaxC: number;
  highC: number;
  defaultLimitC: number;
  history60s?: number[];
}

export interface FanReading {
  id: string;
  name: string;
  rpm: number;
  maxRpm: number;
}

export interface ThermalAppContributor {
  id: string;
  name: string;
  cpuPercent: number;
  gpuPercent: number;
  heatSharePercent: number;
}

export interface ThermalHourlyPoint {
  hour: string;
  cpuC: number;
  gpuC: number;
  ssdC: number;
  batteryC: number;
  fanRpm: number;
}

export interface ThermalSnapshot {
  sensors: ThermalSensorSpec[];
  fans: FanReading[];
  heatApps: ThermalAppContributor[];
  hourlyHistory: ThermalHourlyPoint[];
  cpuLimitDefaultC: number;
  ssdLimitDefaultC: number;
}

/* ---------- DOWNLOAD MANAGER ---------- */
export type DownloadStatus =
  | 'Downloading'
  | 'Paused'
  | 'Queued'
  | 'Completed'
  | 'Failed'
  | 'Scheduled';

export type DownloadConnectionCount = 1 | 4 | 8 | 16;

export type DownloadAfterFinishAction = 'none' | 'open_folder' | 'sleep' | 'shutdown';

export interface DownloadSortRule {
  id: string;
  category: string;
  extensions: string[];
  folder: string;
}

export interface DownloadItem {
  id: string;
  fileName: string;
  url: string;
  sourceSite: string;
  destination: string;
  totalBytes: number;
  downloadedBytes: number;
  status: DownloadStatus;
  connections: DownloadConnectionCount;
  supportsMultiPart: boolean;
  partPercents: number[];
  speedMBs: number;
  avgSpeedMBs: number;
  peakSpeedMBs: number;
  speedHistory: number[];
  etaSec: number;
  errorMessage?: string;
  integrityStatus: 'Not checked' | 'Verified' | 'Mismatch' | 'Pending';
  completedToday: boolean;
  addedAt: string;
}

export interface DownloadSettings {
  maxSimultaneous: number;
  speedLimitEnabled: boolean;
  speedLimitMBs: number;
  topSpeedMBs: number;
  scheduleEnabled: boolean;
  scheduleStart: string;
  scheduleEnd: string;
  autoSortEnabled: boolean;
  sortRules: DownloadSortRule[];
  watchClipboard: boolean;
  afterFinish: DownloadAfterFinishAction;
  defaultDestination: string;
  clipboardSampleUrl: string;
}

/* ---------- DESKTOP WIDGETS ---------- */
export type WidgetCategory =
  | 'Storage'
  | 'Performance'
  | 'Files'
  | 'Network'
  | 'Security'
  | 'Automation'
  | 'Quick actions'
  | 'Utility';

export type WidgetSize = 'Small' | 'Medium' | 'Large';
export type WidgetVisualStyle = 'glass' | 'solid';
export type WidgetRefreshIntervalSec = 1 | 5 | 30 | 60;

export interface WidgetCatalogItem {
  id: string;
  name: string;
  description: string;
  category: WidgetCategory;
  availableSizes: WidgetSize[];
  defaultSize: WidgetSize;
  defaultStyle: WidgetVisualStyle;
  sourceRoute: string;
}

export interface PlacedWidgetConfig {
  id: string;
  widgetId: string;
  monitorId: string;
  size: WidgetSize;
  x: number;
  y: number;
  style: WidgetVisualStyle;
  opacity: number;
  locked: boolean;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  refreshIntervalSec: WidgetRefreshIntervalSec;
}

export interface WidgetsGlobalSettings {
  showOnStartup: boolean;
  hideOnFullscreen: boolean;
  hotkeyOnly: boolean;
  hotkeyLabel: string;
}
