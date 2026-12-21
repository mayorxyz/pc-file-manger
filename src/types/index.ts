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
  operation: 'Clean' | 'Delete' | 'Move' | 'Block' | 'Restore' | 'Uninstall' | 'Service';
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
