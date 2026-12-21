export interface LiveMetricsSnapshot {
  timestampMs: number;
  cpu: number;
  cpuSpeedGHz: number;
  coreLoads: number[];
  cpuTempC: number | null;
  ramPercent: number;
  ramUsedGB: number;
  ramTotalGB: number;
  diskActive: number;
  diskReadMBs: number;
  diskWriteMBs: number;
  netDownMbps: number;
  netUpMbps: number;
  gpu: number;
  gpuTempC: number | null;
  batteryPercent: number | null;
  batteryDrainW: number | null;
  batteryCharging: boolean | null;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  needsAdmin?: boolean;
}

export interface QuickAccessFolders {
  home: string;
  desktop: string;
  downloads: string;
  documents: string;
  pictures: string;
  videos: string;
}

export interface RealFileEntry {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  isDir: boolean;
  ext: string;
  type: string;
  sizeBytes: number;
  modified: string;
  mtimeMs: number;
  hidden: boolean;
  readOnly: boolean;
}

export interface SearchStreamEvent {
  scanId: string;
  done: boolean;
  cancelled?: boolean;
  scannedCount: number;
  matches: RealFileEntry[];
  error?: string;
}

export interface AnalyzeProgressEvent {
  scanId: string;
  done: boolean;
  cancelled?: boolean;
  scannedFiles: number;
  scannedBytes: number;
  currentPath: string;
  tree?: unknown;
  breakdown?: unknown;
  largestFolders?: unknown;
  largestFiles?: unknown;
  error?: string;
}

export interface DuplicateProgressEvent {
  scanId: string;
  stage: 'walking' | 'partial-hash' | 'full-hash' | 'done' | 'cancelled' | 'error';
  progressPct: number;
  currentPath: string;
  groups?: unknown[];
  error?: string;
}

export interface TransferProgressEvent {
  jobId: string;
  copiedBytes: number;
  totalBytes: number;
  speedMBs: number;
  status: 'Running' | 'Paused' | 'Completed' | 'Cancelled' | 'Error';
  currentFile?: string;
  filesDone?: number;
  filesTotal?: number;
  error?: string;
}

export interface WidgetWindowConfig {
  id: string;
  widgetId: string;
  monitorId: string;
  size: 'Small' | 'Medium' | 'Large';
  x: number;
  y: number;
  style?: 'solid' | 'glass';
  opacity?: number;
  locked?: boolean;
  alwaysOnTop?: boolean;
  clickThrough?: boolean;
  refreshIntervalSec?: number;
}

export interface HandlerPingResult {
  channel: string;
  ok: boolean;
  ms: number;
  summary?: string;
  error?: string;
}

export interface DiagnosticsReport {
  appName: string;
  appVersion: string;
  isPackaged: boolean;
  platform: string;
  arch: string;
  electronVersion: string;
  nodeVersion: string;
  preloadPath: string;
  preloadExists: boolean;
  preloadLoaded: boolean;
  preloadLoadedAt: string | null;
  distIndexPath: string;
  distIndexExists: boolean;
  logFilePath: string | null;
  logDir: string | null;
  userDataPath: string;
  registeredCount: number;
  failedRegistrations: { channel: string; error: string }[];
  lastError: { time: string; scope: string; message: string } | null;
  handlers: HandlerPingResult[];
}

export interface DiskPilotDesktopApi {
  readonly isDesktop: true;
  readonly platform: string;

  app: {
    getInfo: () => Promise<ApiResult<{ name: string; version: string; platform: string; arch: string; userDataPath: string; isElevated: boolean }>>;
    getLogs: () => Promise<ApiResult<{ time: string; level: string; scope: string; message: string }[]>>;
    isElevated: () => Promise<ApiResult<boolean>>;
    requestElevation: () => Promise<ApiResult<boolean>>;
    smokePing: () => Promise<ApiResult<{ ok: true; timestamp: string }>>;
    getDiagnostics: () => Promise<ApiResult<DiagnosticsReport>>;
    openLogFolder: () => Promise<ApiResult<boolean>>;
    toggleDevTools: () => Promise<ApiResult<boolean>>;
  };

  metrics: {
    getLatest: () => Promise<ApiResult<LiveMetricsSnapshot>>;
    setIntervalMs: (ms: number) => Promise<ApiResult<number>>;
    onUpdate: (cb: (snapshot: LiveMetricsSnapshot) => void) => () => void;
  };

  system: {
    getOverview: () => Promise<ApiResult<unknown>>;
    getBios: () => Promise<ApiResult<unknown>>;
    getMemorySlots: () => Promise<ApiResult<unknown>>;
    getBatteryInfo: () => Promise<ApiResult<unknown>>;
    getDisplays: () => Promise<ApiResult<unknown>>;
    getHardwareLog: () => Promise<ApiResult<unknown>>;
    getUpgradeItems: () => Promise<ApiResult<unknown>>;
    getWin11Checks: () => Promise<ApiResult<unknown>>;
    rebootToFirmware: () => Promise<ApiResult<{ scheduled: boolean }>>;
  };

  thermal: {
    getSnapshot: () => Promise<ApiResult<unknown>>;
  };

  perf: {
    getProcesses: () => Promise<ApiResult<unknown[]>>;
    killProcess: (pid: number) => Promise<ApiResult<{ killed: boolean }>>;
    getHardwareSpecs: () => Promise<ApiResult<unknown>>;
    getAppHistory: () => Promise<ApiResult<unknown[]>>;
    getScreenTime: () => Promise<ApiResult<{ days: unknown[]; apps: unknown[] }>>;
    getStartup: () => Promise<ApiResult<unknown[]>>;
    toggleStartup: (id: string, enabled: boolean) => Promise<ApiResult<boolean>>;
    getUsers: () => Promise<ApiResult<unknown[]>>;
    disconnectUser: (sessionId: number) => Promise<ApiResult<boolean>>;
    getServices: () => Promise<ApiResult<unknown[]>>;
    serviceAction: (name: string, action: 'start' | 'stop' | 'restart') => Promise<ApiResult<boolean>>;
    setServiceStartup: (name: string, startupType: 'Automatic' | 'Manual' | 'Disabled') => Promise<ApiResult<boolean>>;
  };

  storage: {
    getDrives: () => Promise<ApiResult<unknown[]>>;
    startAnalyze: (rootPath: string) => Promise<ApiResult<{ scanId: string }>>;
    cancelAnalyze: (scanId: string) => Promise<ApiResult<boolean>>;
    onAnalyzeProgress: (cb: (ev: AnalyzeProgressEvent) => void) => () => void;
    getLastAnalyzeResult: () => Promise<ApiResult<unknown>>;
    getBreakdown: () => Promise<ApiResult<unknown[]>>;
    getLargestFolders: () => Promise<ApiResult<unknown[]>>;
    getHistory30Days: () => Promise<ApiResult<unknown[]>>;
    getForecast: (horizonDays?: number) => Promise<ApiResult<unknown>>;
    scanJunk: () => Promise<ApiResult<unknown[]>>;
    cleanJunk: (categoryIds: string[], permanent?: boolean) => Promise<ApiResult<{ freedBytes: number; removedCount: number; skipped: string[] }>>;
    startDuplicateScan: (rootPath: string, minBytes?: number) => Promise<ApiResult<{ scanId: string }>>;
    cancelDuplicateScan: (scanId: string) => Promise<ApiResult<boolean>>;
    onDuplicateProgress: (cb: (ev: DuplicateProgressEvent) => void) => () => void;
    getDevCaches: (rootPath?: string) => Promise<ApiResult<unknown[]>>;
    listRecycleBin: () => Promise<ApiResult<unknown[]>>;
    emptyRecycleBin: () => Promise<ApiResult<{ emptied: boolean; freedBytes: number }>>;
    scanLeftovers: () => Promise<ApiResult<{ groups: unknown[]; items: unknown[] }>>;
    cleanLeftovers: (itemIds: string[], backupRegistry?: boolean) => Promise<ApiResult<{ freedBytes: number; removedCount: number; backupPath?: string; skipped: string[] }>>;
  };

  files: {
    getQuickAccess: () => Promise<ApiResult<QuickAccessFolders>>;
    getRecentFiles: (limit?: number) => Promise<ApiResult<RealFileEntry[]>>;
    list: (folderPath: string, includeHidden?: boolean) => Promise<ApiResult<RealFileEntry[]>>;
    mkdir: (parentPath: string, name: string) => Promise<ApiResult<RealFileEntry>>;
    rename: (targetPath: string, newName: string) => Promise<ApiResult<RealFileEntry>>;
    startCopy: (sources: string[], destinationDir: string, verify?: boolean) => Promise<ApiResult<{ jobId: string }>>;
    startMove: (sources: string[], destinationDir: string, verify?: boolean) => Promise<ApiResult<{ jobId: string }>>;
    cancelTransfer: (jobId: string) => Promise<ApiResult<boolean>>;
    pauseTransfer: (jobId: string) => Promise<ApiResult<boolean>>;
    resumeTransfer: (jobId: string) => Promise<ApiResult<boolean>>;
    onTransferProgress: (cb: (ev: TransferProgressEvent) => void) => () => void;
    trash: (paths: string[]) => Promise<ApiResult<{ trashed: string[]; failed: { path: string; error: string }[] }>>;
    deletePermanent: (paths: string[]) => Promise<ApiResult<{ deleted: string[]; failed: { path: string; error: string }[] }>>;
    openPath: (targetPath: string) => Promise<ApiResult<boolean>>;
    revealInExplorer: (targetPath: string) => Promise<ApiResult<boolean>>;
    pickFolder: (title?: string) => Promise<ApiResult<string | null>>;
    pickFile: (title?: string) => Promise<ApiResult<string | null>>;
    pickFiles: (title?: string) => Promise<ApiResult<string[]>>;
    computeHash: (filePath: string, algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-512') => Promise<ApiResult<string>>;
    testArchive: (archivePath: string) => Promise<ApiResult<{ ok: boolean; message: string; details: string[] }>>;
    startSearch: (rootPath: string, query: string, options?: { maxResults?: number; extFilter?: string }) => Promise<ApiResult<{ scanId: string }>>;
    cancelSearch: (scanId: string) => Promise<ApiResult<boolean>>;
    onSearchResult: (cb: (ev: SearchStreamEvent) => void) => () => void;
    getSavedSearches: () => Promise<ApiResult<unknown[]>>;
    saveSavedSearches: (items: unknown[]) => Promise<ApiResult<boolean>>;
    getTags: () => Promise<ApiResult<unknown[]>>;
    getCollections: () => Promise<ApiResult<unknown[]>>;
    getArrangeRules: () => Promise<ApiResult<unknown[]>>;
    saveArrangeRules: (rules: unknown[]) => Promise<ApiResult<boolean>>;
    previewArrange: (rules?: unknown[]) => Promise<ApiResult<unknown[]>>;
    applyArrange: (moves: unknown[]) => Promise<ApiResult<{ batchId: string; movedCount: number; failed: string[] }>>;
    undoArrange: (batchId: string) => Promise<ApiResult<{ restoredCount: number; failed: string[] }>>;
    getArrangeHistory: () => Promise<ApiResult<unknown[]>>;
  };

  downloads: {
    list: () => Promise<ApiResult<unknown[]>>;
    getSettings: () => Promise<ApiResult<unknown>>;
    saveSettings: (settings: unknown) => Promise<ApiResult<boolean>>;
    add: (input: { url: string; destination: string; connections: number; startNow: boolean }) => Promise<ApiResult<unknown>>;
    action: (id: string, action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove' | 'open' | 'reveal', alsoDeleteFile?: boolean) => Promise<ApiResult<boolean>>;
    onUpdate: (cb: (items: unknown[]) => void) => () => void;
  };

  apps: {
    getInstalled: () => Promise<ApiResult<unknown[]>>;
    getUpdates: () => Promise<ApiResult<unknown[]>>;
    uninstall: (id: string, name: string) => Promise<ApiResult<boolean>>;
    getDebloatList: () => Promise<ApiResult<unknown[]>>;
    removeDebloat: (packageNames: string[]) => Promise<ApiResult<{ removed: string[]; failed: string[] }>>;
  };

  network: {
    getConnections: () => Promise<ApiResult<unknown[]>>;
    getFirewallRules: () => Promise<ApiResult<unknown[]>>;
    toggleFirewallRule: (name: string, enabled: boolean) => Promise<ApiResult<boolean>>;
    addFirewallRule: (rule: { name: string; program: string; direction: 'In' | 'Out'; action: 'Allow' | 'Block'; port?: string }) => Promise<ApiResult<boolean>>;
    getUsage: () => Promise<ApiResult<unknown>>;
    getDataLimit: () => Promise<ApiResult<unknown>>;
    saveDataLimit: (config: unknown) => Promise<ApiResult<unknown>>;
    resetDataLimit: () => Promise<ApiResult<unknown>>;
    runSpeedTest: () => Promise<ApiResult<{ pingMs: number; jitterMs: number; downMbps: number; upMbps: number; serverLabel: string; timestamp: string }>>;
    getUptime: () => Promise<ApiResult<{ events: unknown[]; speedLog: unknown[] }>>;
    pingOnce: (host?: string) => Promise<ApiResult<{ ok: boolean; latencyMs: number | null }>>;
    getTelemetryList: () => Promise<ApiResult<unknown[]>>;
  };

  security: {
    getStartupAudit: () => Promise<ApiResult<unknown[]>>;
    getPermissions: () => Promise<ApiResult<unknown[]>>;
    getUsbDevices: () => Promise<ApiResult<unknown[]>>;
    ejectUsb: (devicePath: string) => Promise<ApiResult<boolean>>;
    getVaults: () => Promise<ApiResult<unknown[]>>;
    createVault: (name: string, folderPath: string, password: string) => Promise<ApiResult<unknown>>;
    toggleVaultLock: (id: string, password: string) => Promise<ApiResult<boolean>>;
    checkIntegrity: (filePath: string, algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-512', expectedHash?: string) => Promise<ApiResult<unknown>>;
    getIntegrityHistory: () => Promise<ApiResult<unknown[]>>;
  };

  automation: {
    getRules: () => Promise<ApiResult<unknown[]>>;
    saveRules: (rules: unknown[]) => Promise<ApiResult<boolean>>;
    getMaintenance: () => Promise<ApiResult<unknown>>;
    saveMaintenance: (cfg: unknown) => Promise<ApiResult<boolean>>;
    runMaintenanceNow: () => Promise<ApiResult<{ freedBytes: number; ranAt: string }>>;
    getProfiles: () => Promise<ApiResult<unknown[]>>;
    activateProfile: (guidOrId: string) => Promise<ApiResult<boolean>>;
    getAlertThresholds: () => Promise<ApiResult<unknown[]>>;
    saveAlertThresholds: (rows: unknown[]) => Promise<ApiResult<boolean>>;
    getAlerts: () => Promise<ApiResult<unknown[]>>;
  };

  reports: {
    getActionLog: () => Promise<ApiResult<unknown[]>>;
    appendActionLog: (entry: unknown) => Promise<ApiResult<unknown>>;
    undoAction: (id: string) => Promise<ApiResult<boolean>>;
    exportReport: (format: 'json' | 'csv' | 'html' | 'pdf') => Promise<ApiResult<{ savedPath: string | null }>>;
  };

  widgets: {
    getSnapshot: () => Promise<ApiResult<Record<string, unknown>>>;
    getLayout: () => Promise<ApiResult<{ placed: unknown[]; global: unknown } | null>>;
    saveLayout: (layout: { placed: unknown[]; global: unknown }) => Promise<ApiResult<boolean>>;
    openWindow: (cfg: WidgetWindowConfig) => Promise<ApiResult<WidgetWindowConfig>>;
    closeWindow: (id: string) => Promise<ApiResult<boolean>>;
    updateWindow: (id: string, changes: Partial<WidgetWindowConfig>) => Promise<ApiResult<boolean>>;
    listOpenWindows: () => Promise<ApiResult<string[]>>;
  };

  settings: {
    getAll: () => Promise<ApiResult<Record<string, unknown>>>;
    set: (key: string, value: unknown) => Promise<ApiResult<boolean>>;
    reset: () => Promise<ApiResult<boolean>>;
  };
}
