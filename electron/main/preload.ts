import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/ipcChannels';
import type {
  AnalyzeProgressEvent,
  DiskPilotDesktopApi,
  DuplicateProgressEvent,
  LiveMetricsSnapshot,
  SearchStreamEvent,
  TransferProgressEvent,
} from '../shared/apiContract';

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const platform =
  typeof process !== 'undefined' && typeof process.platform === 'string'
    ? process.platform
    : 'unknown';

const api: DiskPilotDesktopApi = {
  isDesktop: true,
  platform,

  app: {
    getInfo: () => ipcRenderer.invoke(IPC.APP_INFO),
    getLogs: () => ipcRenderer.invoke(IPC.APP_LOG_LIST),
    isElevated: () => ipcRenderer.invoke(IPC.APP_IS_ELEVATED),
    requestElevation: () => ipcRenderer.invoke(IPC.APP_REQUEST_ELEVATION),
    smokePing: () => ipcRenderer.invoke(IPC.APP_SMOKE_PING),
    getDiagnostics: () => ipcRenderer.invoke(IPC.APP_DIAGNOSTICS),
    openLogFolder: () => ipcRenderer.invoke(IPC.APP_OPEN_LOG_FOLDER),
    toggleDevTools: () => ipcRenderer.invoke(IPC.APP_TOGGLE_DEVTOOLS),
  },

  metrics: {
    getLatest: () => ipcRenderer.invoke(IPC.METRICS_GET_LATEST),
    setIntervalMs: (ms) => ipcRenderer.invoke(IPC.METRICS_SET_INTERVAL, ms),
    onUpdate: (cb) => subscribe<LiveMetricsSnapshot>(IPC.METRICS_UPDATE, cb),
  },

  system: {
    getOverview: () => ipcRenderer.invoke(IPC.SYSTEM_OVERVIEW),
    getBios: () => ipcRenderer.invoke(IPC.SYSTEM_BIOS),
    getMemorySlots: () => ipcRenderer.invoke(IPC.SYSTEM_MEMORY_SLOTS),
    getBatteryInfo: () => ipcRenderer.invoke(IPC.SYSTEM_BATTERY),
    getDisplays: () => ipcRenderer.invoke(IPC.SYSTEM_DISPLAYS),
    getHardwareLog: () => ipcRenderer.invoke(IPC.SYSTEM_HARDWARE_LOG),
    getUpgradeItems: () => ipcRenderer.invoke(IPC.SYSTEM_UPGRADE_ITEMS),
    getWin11Checks: () => ipcRenderer.invoke(IPC.SYSTEM_WIN11_CHECKS),
    rebootToFirmware: () => ipcRenderer.invoke(IPC.SYSTEM_REBOOT_FIRMWARE),
  },

  thermal: {
    getSnapshot: () => ipcRenderer.invoke(IPC.THERMAL_SNAPSHOT),
  },

  perf: {
    getProcesses: () => ipcRenderer.invoke(IPC.PERF_PROCESSES),
    killProcess: (pid) => ipcRenderer.invoke(IPC.PERF_PROCESS_KILL, pid),
    getHardwareSpecs: () => ipcRenderer.invoke(IPC.PERF_HARDWARE_SPECS),
    getAppHistory: () => ipcRenderer.invoke(IPC.PERF_APP_HISTORY),
    getScreenTime: () => ipcRenderer.invoke(IPC.PERF_SCREEN_TIME),
    getStartup: () => ipcRenderer.invoke(IPC.PERF_STARTUP),
    toggleStartup: (id, enabled) => ipcRenderer.invoke(IPC.PERF_STARTUP_TOGGLE, id, enabled),
    getUsers: () => ipcRenderer.invoke(IPC.PERF_USERS),
    disconnectUser: (sid) => ipcRenderer.invoke(IPC.PERF_USER_DISCONNECT, sid),
    getServices: () => ipcRenderer.invoke(IPC.PERF_SERVICES),
    serviceAction: (name, action) => ipcRenderer.invoke(IPC.PERF_SERVICE_ACTION, name, action),
    setServiceStartup: (name, st) => ipcRenderer.invoke(IPC.PERF_SERVICE_STARTUP, name, st),
  },

  storage: {
    getDrives: () => ipcRenderer.invoke(IPC.STORAGE_DRIVES),
    startAnalyze: (rootPath) => ipcRenderer.invoke(IPC.STORAGE_ANALYZE_START, rootPath),
    cancelAnalyze: (scanId) => ipcRenderer.invoke(IPC.STORAGE_ANALYZE_CANCEL, scanId),
    onAnalyzeProgress: (cb) => subscribe<AnalyzeProgressEvent>(IPC.STORAGE_ANALYZE_PROGRESS, cb),
    getLastAnalyzeResult: () => ipcRenderer.invoke(IPC.STORAGE_ANALYZE_RESULT),
    getBreakdown: () => ipcRenderer.invoke(IPC.STORAGE_BREAKDOWN),
    getLargestFolders: () => ipcRenderer.invoke(IPC.STORAGE_LARGEST_FOLDERS),
    getHistory30Days: () => ipcRenderer.invoke(IPC.STORAGE_HISTORY_30D),
    getForecast: (horizonDays) => ipcRenderer.invoke(IPC.STORAGE_FORECAST, horizonDays),
    scanJunk: () => ipcRenderer.invoke(IPC.STORAGE_JUNK_SCAN),
    cleanJunk: (ids, permanent) => ipcRenderer.invoke(IPC.STORAGE_JUNK_CLEAN, ids, permanent),
    startDuplicateScan: (rootPath, minBytes) => ipcRenderer.invoke(IPC.STORAGE_DUP_SCAN_START, rootPath, minBytes),
    cancelDuplicateScan: (scanId) => ipcRenderer.invoke(IPC.STORAGE_DUP_SCAN_CANCEL, scanId),
    onDuplicateProgress: (cb) => subscribe<DuplicateProgressEvent>(IPC.STORAGE_DUP_PROGRESS, cb),
    getDevCaches: (rootPath) => ipcRenderer.invoke(IPC.STORAGE_DEV_CACHES, rootPath),
    listRecycleBin: () => ipcRenderer.invoke(IPC.STORAGE_RECYCLE_LIST),
    emptyRecycleBin: () => ipcRenderer.invoke(IPC.STORAGE_RECYCLE_EMPTY),
    scanLeftovers: () => ipcRenderer.invoke(IPC.STORAGE_LEFTOVERS_SCAN),
    cleanLeftovers: (ids, backup) => ipcRenderer.invoke(IPC.STORAGE_LEFTOVERS_CLEAN, ids, backup),
  },

  files: {
    getQuickAccess: () => ipcRenderer.invoke(IPC.FILES_QUICK_ACCESS),
    getRecentFiles: (limit) => ipcRenderer.invoke(IPC.FILES_RECENT, limit),
    list: (folderPath, includeHidden) => ipcRenderer.invoke(IPC.FILES_LIST, folderPath, includeHidden),
    mkdir: (parentPath, name) => ipcRenderer.invoke(IPC.FILES_MKDIR, parentPath, name),
    rename: (targetPath, newName) => ipcRenderer.invoke(IPC.FILES_RENAME, targetPath, newName),
    startCopy: (sources, dest, verify) => ipcRenderer.invoke(IPC.FILES_COPY_START, sources, dest, verify),
    startMove: (sources, dest, verify) => ipcRenderer.invoke(IPC.FILES_MOVE_START, sources, dest, verify),
    cancelTransfer: (jobId) => ipcRenderer.invoke(IPC.FILES_TRANSFER_CANCEL, jobId),
    pauseTransfer: (jobId) => ipcRenderer.invoke(IPC.FILES_TRANSFER_PAUSE, jobId),
    resumeTransfer: (jobId) => ipcRenderer.invoke(IPC.FILES_TRANSFER_RESUME, jobId),
    onTransferProgress: (cb) => subscribe<TransferProgressEvent>(IPC.FILES_TRANSFER_PROGRESS, cb),
    trash: (paths) => ipcRenderer.invoke(IPC.FILES_TRASH, paths),
    deletePermanent: (paths) => ipcRenderer.invoke(IPC.FILES_DELETE_PERMANENT, paths),
    openPath: (p) => ipcRenderer.invoke(IPC.FILES_OPEN, p),
    revealInExplorer: (p) => ipcRenderer.invoke(IPC.FILES_REVEAL, p),
    pickFolder: (t) => ipcRenderer.invoke(IPC.FILES_PICK_FOLDER, t),
    pickFile: (t) => ipcRenderer.invoke(IPC.FILES_PICK_FILE, t),
    pickFiles: (t) => ipcRenderer.invoke(IPC.FILES_PICK_FILES, t),
    computeHash: (p, algo) => ipcRenderer.invoke(IPC.FILES_HASH, p, algo),
    testArchive: (p) => ipcRenderer.invoke(IPC.FILES_ARCHIVE_TEST, p),
    startSearch: (root, q, opts) => ipcRenderer.invoke(IPC.FILES_SEARCH_START, root, q, opts),
    cancelSearch: (scanId) => ipcRenderer.invoke(IPC.FILES_SEARCH_CANCEL, scanId),
    onSearchResult: (cb) => subscribe<SearchStreamEvent>(IPC.FILES_SEARCH_RESULT, cb),
    getSavedSearches: () => ipcRenderer.invoke(IPC.FILES_SAVED_SEARCHES_GET),
    saveSavedSearches: (items) => ipcRenderer.invoke(IPC.FILES_SAVED_SEARCHES_SAVE, items),
    getTags: () => ipcRenderer.invoke(IPC.FILES_TAGS_GET),
    getCollections: () => ipcRenderer.invoke(IPC.FILES_COLLECTIONS_GET),
    getArrangeRules: () => ipcRenderer.invoke(IPC.FILES_ARRANGE_RULES_GET),
    saveArrangeRules: (rules) => ipcRenderer.invoke(IPC.FILES_ARRANGE_RULES_SAVE, rules),
    previewArrange: (rules) => ipcRenderer.invoke(IPC.FILES_ARRANGE_PREVIEW, rules),
    applyArrange: (moves) => ipcRenderer.invoke(IPC.FILES_ARRANGE_APPLY, moves),
    undoArrange: (batchId) => ipcRenderer.invoke(IPC.FILES_ARRANGE_UNDO, batchId),
    getArrangeHistory: () => ipcRenderer.invoke(IPC.FILES_ARRANGE_HISTORY),
  },

  downloads: {
    list: () => ipcRenderer.invoke(IPC.DOWNLOADS_LIST),
    getSettings: () => ipcRenderer.invoke(IPC.DOWNLOADS_SETTINGS_GET),
    saveSettings: (s) => ipcRenderer.invoke(IPC.DOWNLOADS_SETTINGS_SAVE, s),
    add: (input) => ipcRenderer.invoke(IPC.DOWNLOADS_ADD, input),
    action: (id, action, del) => ipcRenderer.invoke(IPC.DOWNLOADS_ACTION, id, action, del),
    onUpdate: (cb) => subscribe<unknown[]>(IPC.DOWNLOADS_UPDATE, cb),
  },

  apps: {
    getInstalled: () => ipcRenderer.invoke(IPC.APPS_INSTALLED),
    getUpdates: () => ipcRenderer.invoke(IPC.APPS_UPDATES),
    uninstall: (id, name) => ipcRenderer.invoke(IPC.APPS_UNINSTALL, id, name),
    getDebloatList: () => ipcRenderer.invoke(IPC.APPS_DEBLOAT_LIST),
    removeDebloat: (pkgs) => ipcRenderer.invoke(IPC.APPS_DEBLOAT_REMOVE, pkgs),
  },

  network: {
    getConnections: () => ipcRenderer.invoke(IPC.NET_CONNECTIONS),
    getFirewallRules: () => ipcRenderer.invoke(IPC.NET_FIREWALL_LIST),
    toggleFirewallRule: (name, enabled) => ipcRenderer.invoke(IPC.NET_FIREWALL_TOGGLE, name, enabled),
    addFirewallRule: (rule) => ipcRenderer.invoke(IPC.NET_FIREWALL_ADD, rule),
    getUsage: () => ipcRenderer.invoke(IPC.NET_USAGE),
    getDataLimit: () => ipcRenderer.invoke(IPC.NET_DATA_LIMIT_GET),
    saveDataLimit: (cfg) => ipcRenderer.invoke(IPC.NET_DATA_LIMIT_SAVE, cfg),
    resetDataLimit: () => ipcRenderer.invoke(IPC.NET_DATA_LIMIT_RESET),
    runSpeedTest: () => ipcRenderer.invoke(IPC.NET_SPEED_TEST),
    getUptime: () => ipcRenderer.invoke(IPC.NET_UPTIME),
    pingOnce: (host) => ipcRenderer.invoke(IPC.NET_PING_ONCE, host),
    getTelemetryList: () => ipcRenderer.invoke(IPC.NET_TELEMETRY_LIST),
  },

  security: {
    getStartupAudit: () => ipcRenderer.invoke(IPC.SEC_STARTUP_AUDIT),
    getPermissions: () => ipcRenderer.invoke(IPC.SEC_PERMISSIONS),
    getUsbDevices: () => ipcRenderer.invoke(IPC.SEC_USB_LIST),
    ejectUsb: (devicePath) => ipcRenderer.invoke(IPC.SEC_USB_EJECT, devicePath),
    getVaults: () => ipcRenderer.invoke(IPC.SEC_VAULTS_LIST),
    createVault: (name, folder, pw) => ipcRenderer.invoke(IPC.SEC_VAULT_CREATE, name, folder, pw),
    toggleVaultLock: (id, pw) => ipcRenderer.invoke(IPC.SEC_VAULT_LOCK, id, pw),
    checkIntegrity: (fp, algo, exp) => ipcRenderer.invoke(IPC.SEC_INTEGRITY_CHECK, fp, algo, exp),
    getIntegrityHistory: () => ipcRenderer.invoke(IPC.SEC_INTEGRITY_HISTORY),
  },

  automation: {
    getRules: () => ipcRenderer.invoke(IPC.AUTO_RULES_GET),
    saveRules: (r) => ipcRenderer.invoke(IPC.AUTO_RULES_SAVE, r),
    getMaintenance: () => ipcRenderer.invoke(IPC.AUTO_MAINTENANCE_GET),
    saveMaintenance: (cfg) => ipcRenderer.invoke(IPC.AUTO_MAINTENANCE_SAVE, cfg),
    runMaintenanceNow: () => ipcRenderer.invoke(IPC.AUTO_MAINTENANCE_RUN),
    getProfiles: () => ipcRenderer.invoke(IPC.AUTO_PROFILES_GET),
    activateProfile: (id) => ipcRenderer.invoke(IPC.AUTO_PROFILE_ACTIVATE, id),
    getAlertThresholds: () => ipcRenderer.invoke(IPC.AUTO_ALERTS_GET),
    saveAlertThresholds: (r) => ipcRenderer.invoke(IPC.AUTO_ALERTS_SAVE, r),
    getAlerts: () => ipcRenderer.invoke(IPC.AUTO_ALERTS_LIST),
  },

  reports: {
    getActionLog: () => ipcRenderer.invoke(IPC.REPORTS_ACTIONS_LIST),
    appendActionLog: (entry) => ipcRenderer.invoke(IPC.REPORTS_ACTIONS_ADD, entry),
    undoAction: (id) => ipcRenderer.invoke(IPC.REPORTS_ACTIONS_UNDO, id),
    exportReport: (fmt) => ipcRenderer.invoke(IPC.REPORTS_EXPORT, fmt),
  },

  widgets: {
    getSnapshot: () => ipcRenderer.invoke(IPC.WIDGETS_SNAPSHOT),
    getLayout: () => ipcRenderer.invoke(IPC.WIDGETS_LAYOUT_GET),
    saveLayout: (l) => ipcRenderer.invoke(IPC.WIDGETS_LAYOUT_SAVE, l),
    openWindow: (cfg) => ipcRenderer.invoke(IPC.WIDGETS_OPEN_WINDOW, cfg),
    closeWindow: (id) => ipcRenderer.invoke(IPC.WIDGETS_CLOSE_WINDOW, id),
    updateWindow: (id, changes) => ipcRenderer.invoke(IPC.WIDGETS_UPDATE_WINDOW, id, changes),
    listOpenWindows: () => ipcRenderer.invoke(IPC.WIDGETS_LIST_OPEN_WINDOWS),
  },

  settings: {
    getAll: () => ipcRenderer.invoke(IPC.SETTINGS_GET),
    set: (key, value) => ipcRenderer.invoke(IPC.SETTINGS_SET, key, value),
    reset: () => ipcRenderer.invoke(IPC.SETTINGS_RESET),
  },
};

const loadedAt = new Date().toISOString();

try {
  contextBridge.exposeInMainWorld('api', api);
  contextBridge.exposeInMainWorld('__diskpilotPreload', {
    loaded: true,
    loadedAt,
    platform,
    error: null,
  });
  ipcRenderer.send(IPC.PRELOAD_READY, { loadedAt, platform });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[DiskPilot preload] Failed to expose window.api:', message);
  try {
    contextBridge.exposeInMainWorld('__diskpilotPreload', {
      loaded: false,
      loadedAt,
      platform,
      error: message,
    });
  } catch {
    // Ignore secondary failure
  }
}
