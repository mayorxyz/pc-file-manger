// electron/main/index.ts
import path9 from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";
import { app as app8, BrowserWindow as BrowserWindow2, Menu, Tray, nativeImage, nativeTheme } from "electron";

// electron/shared/ipcChannels.ts
var IPC = {
  // Meta & environment
  APP_INFO: "app:info",
  APP_LOG_LIST: "app:logs",
  APP_IS_ELEVATED: "app:isElevated",
  APP_REQUEST_ELEVATION: "app:requestElevation",
  APP_SMOKE_PING: "app:smokePing",
  // Live metrics push channel
  METRICS_UPDATE: "metrics:update",
  METRICS_GET_LATEST: "metrics:getLatest",
  METRICS_SET_INTERVAL: "metrics:setInterval",
  // System info
  SYSTEM_OVERVIEW: "system:overview",
  SYSTEM_BIOS: "system:bios",
  SYSTEM_MEMORY_SLOTS: "system:memorySlots",
  SYSTEM_BATTERY: "system:battery",
  SYSTEM_DISPLAYS: "system:displays",
  SYSTEM_HARDWARE_LOG: "system:hardwareLog",
  SYSTEM_UPGRADE_ITEMS: "system:upgradeItems",
  SYSTEM_WIN11_CHECKS: "system:win11Checks",
  SYSTEM_REBOOT_FIRMWARE: "system:rebootFirmware",
  // Thermal
  THERMAL_SNAPSHOT: "thermal:snapshot",
  // Performance / Processes
  PERF_PROCESSES: "perf:processes",
  PERF_PROCESS_KILL: "perf:processKill",
  PERF_HARDWARE_SPECS: "perf:hardwareSpecs",
  PERF_APP_HISTORY: "perf:appHistory",
  PERF_SCREEN_TIME: "perf:screenTime",
  PERF_STARTUP: "perf:startup",
  PERF_STARTUP_TOGGLE: "perf:startupToggle",
  PERF_USERS: "perf:users",
  PERF_USER_DISCONNECT: "perf:userDisconnect",
  PERF_SERVICES: "perf:services",
  PERF_SERVICE_ACTION: "perf:serviceAction",
  PERF_SERVICE_STARTUP: "perf:serviceStartup",
  // Storage
  STORAGE_DRIVES: "storage:drives",
  STORAGE_ANALYZE_START: "storage:analyzeStart",
  STORAGE_ANALYZE_CANCEL: "storage:analyzeCancel",
  STORAGE_ANALYZE_PROGRESS: "storage:analyzeProgress",
  STORAGE_ANALYZE_RESULT: "storage:analyzeResult",
  STORAGE_BREAKDOWN: "storage:breakdown",
  STORAGE_LARGEST_FOLDERS: "storage:largestFolders",
  STORAGE_HISTORY_30D: "storage:history30d",
  STORAGE_FORECAST: "storage:forecast",
  STORAGE_JUNK_SCAN: "storage:junkScan",
  STORAGE_JUNK_CLEAN: "storage:junkClean",
  STORAGE_DUP_SCAN_START: "storage:dupScanStart",
  STORAGE_DUP_SCAN_CANCEL: "storage:dupScanCancel",
  STORAGE_DUP_PROGRESS: "storage:dupProgress",
  STORAGE_DEV_CACHES: "storage:devCaches",
  STORAGE_RECYCLE_LIST: "storage:recycleList",
  STORAGE_RECYCLE_EMPTY: "storage:recycleEmpty",
  STORAGE_LEFTOVERS_SCAN: "storage:leftoversScan",
  STORAGE_LEFTOVERS_CLEAN: "storage:leftoversClean",
  // Files
  FILES_QUICK_ACCESS: "files:quickAccess",
  FILES_RECENT: "files:recent",
  FILES_LIST: "files:list",
  FILES_MKDIR: "files:mkdir",
  FILES_RENAME: "files:rename",
  FILES_COPY_START: "files:copyStart",
  FILES_MOVE_START: "files:moveStart",
  FILES_TRANSFER_CANCEL: "files:transferCancel",
  FILES_TRANSFER_PROGRESS: "files:transferProgress",
  FILES_TRASH: "files:trash",
  FILES_DELETE_PERMANENT: "files:deletePermanent",
  FILES_OPEN: "files:open",
  FILES_REVEAL: "files:reveal",
  FILES_PICK_FOLDER: "files:pickFolder",
  FILES_PICK_FILE: "files:pickFile",
  FILES_HASH: "files:hash",
  FILES_ARCHIVE_TEST: "files:archiveTest",
  FILES_SEARCH_START: "files:searchStart",
  FILES_SEARCH_CANCEL: "files:searchCancel",
  FILES_SEARCH_RESULT: "files:searchResult",
  FILES_SAVED_SEARCHES_GET: "files:savedSearchesGet",
  FILES_SAVED_SEARCHES_SAVE: "files:savedSearchesSave",
  FILES_TAGS_GET: "files:tagsGet",
  FILES_COLLECTIONS_GET: "files:collectionsGet",
  FILES_ARRANGE_RULES_GET: "files:arrangeRulesGet",
  FILES_ARRANGE_RULES_SAVE: "files:arrangeRulesSave",
  FILES_ARRANGE_PREVIEW: "files:arrangePreview",
  FILES_ARRANGE_APPLY: "files:arrangeApply",
  FILES_ARRANGE_UNDO: "files:arrangeUndo",
  FILES_ARRANGE_HISTORY: "files:arrangeHistory",
  // Downloads
  DOWNLOADS_LIST: "downloads:list",
  DOWNLOADS_SETTINGS_GET: "downloads:settingsGet",
  DOWNLOADS_SETTINGS_SAVE: "downloads:settingsSave",
  DOWNLOADS_ADD: "downloads:add",
  DOWNLOADS_ACTION: "downloads:action",
  DOWNLOADS_UPDATE: "downloads:update",
  // Apps
  APPS_INSTALLED: "apps:installed",
  APPS_UPDATES: "apps:updates",
  APPS_UNINSTALL: "apps:uninstall",
  APPS_DEBLOAT_LIST: "apps:debloatList",
  APPS_DEBLOAT_REMOVE: "apps:debloatRemove",
  // Network
  NET_CONNECTIONS: "net:connections",
  NET_FIREWALL_LIST: "net:firewallList",
  NET_FIREWALL_TOGGLE: "net:firewallToggle",
  NET_FIREWALL_ADD: "net:firewallAdd",
  NET_USAGE: "net:usage",
  NET_DATA_LIMIT_GET: "net:dataLimitGet",
  NET_DATA_LIMIT_SAVE: "net:dataLimitSave",
  NET_DATA_LIMIT_RESET: "net:dataLimitReset",
  NET_SPEED_TEST: "net:speedTest",
  NET_UPTIME: "net:uptime",
  NET_PING_ONCE: "net:pingOnce",
  NET_TELEMETRY_LIST: "net:telemetryList",
  // Security
  SEC_STARTUP_AUDIT: "sec:startupAudit",
  SEC_PERMISSIONS: "sec:permissions",
  SEC_USB_LIST: "sec:usbList",
  SEC_USB_EJECT: "sec:usbEject",
  SEC_VAULTS_LIST: "sec:vaultsList",
  SEC_VAULT_CREATE: "sec:vaultCreate",
  SEC_VAULT_LOCK: "sec:vaultLock",
  SEC_INTEGRITY_CHECK: "sec:integrityCheck",
  SEC_INTEGRITY_HISTORY: "sec:integrityHistory",
  // Automation
  AUTO_RULES_GET: "auto:rulesGet",
  AUTO_RULES_SAVE: "auto:rulesSave",
  AUTO_MAINTENANCE_GET: "auto:maintenanceGet",
  AUTO_MAINTENANCE_SAVE: "auto:maintenanceSave",
  AUTO_MAINTENANCE_RUN: "auto:maintenanceRun",
  AUTO_PROFILES_GET: "auto:profilesGet",
  AUTO_PROFILE_ACTIVATE: "auto:profileActivate",
  AUTO_ALERTS_GET: "auto:alertsGet",
  AUTO_ALERTS_LIST: "auto:alertsList",
  AUTO_ALERTS_SAVE: "auto:alertsSave",
  // Reports
  REPORTS_ACTIONS_LIST: "reports:actionsList",
  REPORTS_ACTIONS_ADD: "reports:actionsAdd",
  REPORTS_ACTIONS_UNDO: "reports:actionsUndo",
  REPORTS_EXPORT: "reports:export",
  // Widgets
  WIDGETS_SNAPSHOT: "widgets:snapshot",
  WIDGETS_LAYOUT_GET: "widgets:layoutGet",
  WIDGETS_LAYOUT_SAVE: "widgets:layoutSave",
  // Settings
  SETTINGS_GET: "settings:get",
  SETTINGS_SET: "settings:set",
  SETTINGS_RESET: "settings:reset"
};

// electron/main/ipc/registerHandlers.ts
import path7 from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { app as app6, ipcMain } from "electron";

// electron/main/utils/execSafe.ts
import { execFile } from "node:child_process";

// electron/main/utils/logger.ts
import fs from "node:fs";
import path from "node:path";
var MAX_IN_MEMORY = 500;
var logs = [];
var logFilePath = null;
function initLogger(userDataPath) {
  try {
    const dir = path.join(userDataPath, "logs");
    fs.mkdirSync(dir, { recursive: true });
    logFilePath = path.join(dir, "diskpilot.log");
  } catch {
    logFilePath = null;
  }
}
function write(level, scope, message) {
  const entry = {
    time: (/* @__PURE__ */ new Date()).toISOString(),
    level,
    scope,
    message
  };
  logs.push(entry);
  if (logs.length > MAX_IN_MEMORY) logs.shift();
  if (logFilePath) {
    try {
      fs.appendFile(
        logFilePath,
        `${entry.time} [${level.toUpperCase()}] [${scope}] ${message}
`,
        () => {
        }
      );
    } catch {
    }
  }
}
var logger = {
  info: (scope, message) => write("info", scope, message),
  warn: (scope, message) => write("warn", scope, message),
  error: (scope, message) => write("error", scope, message),
  list: () => [...logs].reverse()
};

// electron/main/utils/execSafe.ts
var ACCESS_DENIED_RE = /access is denied|unauthorized|requires elevation|not permitted|eperm|eacces/i;
function execFileSafe(command, args, timeoutMs = 8e3) {
  return new Promise((resolve) => {
    try {
      execFile(
        command,
        args,
        {
          timeout: timeoutMs,
          windowsHide: true,
          maxBuffer: 8 * 1024 * 1024,
          encoding: "utf8"
        },
        (error, stdout, stderr) => {
          const out = typeof stdout === "string" ? stdout : String(stdout ?? "");
          const err = typeof stderr === "string" ? stderr : String(stderr ?? "");
          if (error) {
            const timedOut = Boolean(error.killed);
            const code = typeof error.code === "number" ? error.code : null;
            const needsAdmin = ACCESS_DENIED_RE.test(`${err}
${error.message}`);
            logger.warn("execSafe", `${command} ${args.slice(0, 2).join(" ")} failed: ${error.message}`);
            resolve({ ok: false, stdout: out, stderr: err || error.message, code, timedOut, needsAdmin });
            return;
          }
          resolve({ ok: true, stdout: out, stderr: err, code: 0 });
        }
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logger.error("execSafe", `Spawn failed for ${command}: ${msg}`);
      resolve({ ok: false, stdout: "", stderr: msg, code: null });
    }
  });
}
async function runPowerShell(script, timeoutMs = 12e3) {
  if (process.platform !== "win32") {
    return {
      ok: false,
      stdout: "",
      stderr: "PowerShell is only available on Windows.",
      code: null
    };
  }
  return execFileSafe(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
    timeoutMs
  );
}
async function runPowerShellJson(script, fallback, timeoutMs = 12e3) {
  const res = await runPowerShell(script, timeoutMs);
  if (!res.ok) {
    return { data: fallback, ok: false, error: res.stderr, needsAdmin: res.needsAdmin };
  }
  const trimmed = res.stdout.trim();
  if (!trimmed) return { data: fallback, ok: true };
  try {
    return { data: JSON.parse(trimmed), ok: true };
  } catch (e) {
    logger.warn("execSafe", `JSON parse error from PowerShell: ${e instanceof Error ? e.message : String(e)}`);
    return { data: fallback, ok: false, error: "Failed to parse system response" };
  }
}

// electron/main/utils/admin.ts
import { app } from "electron";
var cachedElevated = null;
async function isProcessElevated() {
  if (cachedElevated !== null) return cachedElevated;
  if (process.platform !== "win32") {
    cachedElevated = typeof process.getuid === "function" ? process.getuid() === 0 : false;
    return cachedElevated;
  }
  const res = await execFileSafe("net", ["session"], 4e3);
  cachedElevated = res.ok;
  return cachedElevated;
}
async function requestElevatedRelaunch() {
  if (process.platform !== "win32") {
    return { ok: false, error: "Admin elevation relaunch is only supported on Windows." };
  }
  const exe = process.execPath.replace(/'/g, "''");
  const args = app.isPackaged ? "" : `-ArgumentList '${process.argv.slice(1).join(" ").replace(/'/g, "''")}'`;
  const script = `Start-Process -FilePath '${exe}' ${args} -Verb RunAs`;
  const res = await runPowerShell(script, 1e4);
  if (!res.ok) {
    return { ok: false, error: res.stderr || "Elevation canceled or denied" };
  }
  setTimeout(() => app.quit(), 400);
  return { ok: true };
}

// electron/main/services/storeService.ts
import Store from "electron-store";
var DEFAULTS = {
  settings: {
    launchAtStartup: false,
    keepInTray: true,
    storageUnit: "GiB",
    language: "en-US",
    theme: "system",
    density: "comfortable",
    fontSize: "medium",
    accent: "neutral",
    animations: true,
    deleteMode: "recycle",
    confirmDestructive: true,
    previewArrangeFirst: true,
    metricsIntervalMs: 1e3,
    notifyLowDisk: true,
    notifyBatteryWear: true,
    notifyBackgroundData: true,
    notifyUpdates: true
  },
  exclusions: ["node_modules", ".git", ".venv", "dist"],
  protectedPaths: [
    "C:\\Windows",
    "C:\\Program Files",
    "C:\\Program Files (x86)",
    "C:\\ProgramData\\Microsoft",
    "C:\\System Volume Information"
  ],
  savedSearches: [],
  tags: [],
  collections: [],
  arrangeRules: [],
  arrangeHistory: [],
  diskHistory: [],
  actionLog: [],
  dataLimit: {
    enabled: false,
    limitValue: 100,
    unit: "GB",
    period: "30d",
    warnThresholdPct: 80,
    onLimitAction: "notify",
    perAppLimitsMB: {}
  },
  networkUsageHistory: [],
  uptimeEvents: [],
  speedLog: [],
  firewallRules: [],
  vaults: [],
  integrityHistory: [],
  automationRules: [],
  maintenance: {
    enabled: false,
    schedule: "Weekly (Sunday 03:00)",
    lastRunAt: null,
    nextRunAt: null,
    tasks: ["temp", "browser_cache"]
  },
  alertThresholds: [
    { id: "at-cpu", metric: "CPU temperature", threshold: "85 \xB0C", enabled: true },
    { id: "at-disk", metric: "Free disk space", threshold: "< 10%", enabled: true },
    { id: "at-ram", metric: "Memory usage", threshold: "> 90%", enabled: true }
  ],
  alerts: [],
  hardwareBaseline: null,
  hardwareLog: [],
  downloads: [],
  downloadSettings: {
    defaultConnections: 8,
    maxConcurrent: 3,
    topSpeedMBs: 0,
    onComplete: "none"
  },
  widgetLayout: null,
  lastAnalyzeResult: null,
  screenTime: []
};
var store = new Store({
  name: "diskpilot-data",
  defaults: DEFAULTS
});
function getAllSettings() {
  return { ...store.get("settings") ?? DEFAULTS.settings };
}
function setSetting(key, value) {
  const next = { ...getAllSettings(), [key]: value };
  store.set("settings", next);
  return next;
}
function resetSettings() {
  store.set("settings", { ...DEFAULTS.settings });
  return getAllSettings();
}

// electron/main/services/metricsService.ts
import si from "systeminformation";
var timer = null;
var intervalMs = 1e3;
var polling = false;
var latest = {
  timestampMs: Date.now(),
  cpu: 0,
  cpuSpeedGHz: 0,
  coreLoads: [],
  cpuTempC: null,
  ramPercent: 0,
  ramUsedGB: 0,
  ramTotalGB: 0,
  diskActive: 0,
  diskReadMBs: 0,
  diskWriteMBs: 0,
  netDownMbps: 0,
  netUpMbps: 0,
  gpu: 0,
  gpuTempC: null,
  batteryPercent: null,
  batteryDrainW: null,
  batteryCharging: null
};
var onSnapshotCb = null;
var onThresholdsCb = null;
async function sampleOnce() {
  if (polling) return latest;
  polling = true;
  try {
    const [load, speed, temp, mem, diskIo, netStats, graphics, battery] = await Promise.all([
      si.currentLoad().catch(() => null),
      si.cpuCurrentSpeed().catch(() => null),
      si.cpuTemperature().catch(() => null),
      si.mem().catch(() => null),
      si.disksIO().catch(() => null),
      si.networkStats().catch(() => []),
      si.graphics().catch(() => null),
      si.battery().catch(() => null)
    ]);
    const rxSec = Array.isArray(netStats) ? netStats.reduce((sum, n) => sum + (n.rx_sec || 0), 0) : 0;
    const txSec = Array.isArray(netStats) ? netStats.reduce((sum, n) => sum + (n.tx_sec || 0), 0) : 0;
    const rSec = diskIo && typeof diskIo.rIO_sec === "number" ? diskIo.rIO_sec : 0;
    const wSec = diskIo && typeof diskIo.wIO_sec === "number" ? diskIo.wIO_sec : 0;
    const primaryGpu = graphics?.controllers?.[0];
    const ramTotalGB = mem ? Number((mem.total / 1024 ** 3).toFixed(1)) : 0;
    const ramUsedGB = mem ? Number((mem.active / 1024 ** 3).toFixed(1)) : 0;
    const ramPercent = mem && mem.total > 0 ? Math.round(mem.active / mem.total * 100) : 0;
    latest = {
      timestampMs: Date.now(),
      cpu: load ? Math.round(load.currentLoad) : 0,
      cpuSpeedGHz: speed ? Number((speed.avg || 0).toFixed(2)) : 0,
      coreLoads: load?.cpus ? load.cpus.map((c) => Math.round(c.load)) : [],
      cpuTempC: temp && typeof temp.main === "number" && temp.main > 0 ? Math.round(temp.main) : null,
      ramPercent,
      ramUsedGB,
      ramTotalGB,
      diskActive: Math.min(100, Math.round(Math.max(0, (rSec + wSec) / 50))),
      diskReadMBs: Number((Math.max(0, rSec) / 256).toFixed(1)),
      diskWriteMBs: Number((Math.max(0, wSec) / 256).toFixed(1)),
      netDownMbps: Number((Math.max(0, rxSec) * 8 / 1e6).toFixed(2)),
      netUpMbps: Number((Math.max(0, txSec) * 8 / 1e6).toFixed(2)),
      gpu: typeof primaryGpu?.utilizationGpu === "number" ? Math.round(primaryGpu.utilizationGpu) : 0,
      gpuTempC: typeof primaryGpu?.temperatureGpu === "number" && primaryGpu.temperatureGpu > 0 ? Math.round(primaryGpu.temperatureGpu) : null,
      batteryPercent: battery?.hasBattery ? Math.round(battery.percent) : null,
      batteryDrainW: battery?.hasBattery && typeof battery.voltage === "number" ? null : null,
      batteryCharging: battery?.hasBattery ? Boolean(battery.isCharging) : null
    };
    onSnapshotCb?.(latest);
    onThresholdsCb?.(latest);
  } catch (e) {
    logger.warn("metrics", `Sampling failed: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    polling = false;
  }
  return latest;
}
var metricsService = {
  getLatest: async () => {
    if (latest.coreLoads.length === 0) return sampleOnce();
    return latest;
  },
  sampleNow: sampleOnce,
  start(onSnapshot, initialIntervalMs = 1e3, onThresholds) {
    onSnapshotCb = onSnapshot;
    onThresholdsCb = onThresholds ?? null;
    intervalMs = Math.max(500, Math.min(1e4, initialIntervalMs));
    this.stop();
    void sampleOnce();
    timer = setInterval(() => void sampleOnce(), intervalMs);
  },
  setIntervalMs(ms) {
    intervalMs = Math.max(500, Math.min(1e4, Math.round(ms)));
    if (timer) {
      clearInterval(timer);
      timer = setInterval(() => void sampleOnce(), intervalMs);
    }
    return intervalMs;
  },
  stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }
};

// electron/main/services/systemService.ts
import os from "node:os";
import si2 from "systeminformation";
function formatUptime(sec) {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor(sec % 86400 / 3600);
  const mins = Math.floor(sec % 3600 / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
var systemService = {
  async getOverview() {
    const [osInfo, system, cpu, mem, graphics, battery, time, temp, diskLayout, fsSizes] = await Promise.all([
      si2.osInfo().catch(() => null),
      si2.system().catch(() => null),
      si2.cpu().catch(() => null),
      si2.mem().catch(() => null),
      si2.graphics().catch(() => null),
      si2.battery().catch(() => null),
      si2.time().catch(() => ({ uptime: os.uptime() })),
      si2.cpuTemperature().catch(() => null),
      si2.diskLayout().catch(() => []),
      si2.fsSize().catch(() => [])
    ]);
    const memTotalGB = mem ? Math.round(mem.total / 1024 ** 3) : Math.round(os.totalmem() / 1024 ** 3);
    const primaryGpu = graphics?.controllers?.[0];
    const primaryDisplay = graphics?.displays?.[0];
    const batteryHealth = battery?.hasBattery && battery.maxCapacity && battery.designedCapacity ? Math.min(100, Math.round(battery.maxCapacity / battery.designedCapacity * 100)) : null;
    const overview = {
      deviceName: osInfo?.hostname || os.hostname(),
      model: [system?.manufacturer, system?.model].filter(Boolean).join(" ") || os.type(),
      os: [osInfo?.distro, osInfo?.release].filter(Boolean).join(" ") || os.version(),
      osShort: osInfo?.platform || process.platform,
      build: osInfo?.build || os.release(),
      uptime: formatUptime(time?.uptime ?? os.uptime()),
      cpu: cpu ? `${cpu.manufacturer} ${cpu.brand}`.trim() : os.cpus()[0]?.model || "Unknown CPU",
      cpuCoresLabel: cpu ? `${cpu.physicalCores} cores / ${cpu.cores} threads` : `${os.cpus().length} threads`,
      memory: `${memTotalGB} GB`,
      memoryInstalledGB: memTotalGB,
      memoryMaxGB: memTotalGB,
      memoryShort: `${memTotalGB} GB`,
      gpu: primaryGpu?.model || "Integrated graphics",
      gpuDriver: primaryGpu?.driverVersion || "Unavailable",
      primaryPanel: primaryDisplay ? `${primaryDisplay.resolutionX ?? 0}\xD7${primaryDisplay.resolutionY ?? 0}` : "Unavailable",
      batteryHealth: batteryHealth ?? 0,
      batteryCycles: battery?.cycleCount ?? 0,
      ssdWear: 0,
      ssdTbwWritten: 0,
      tempsC: temp?.main && temp.main > 0 ? Math.round(temp.main) : 0,
      tempsStatus: temp?.main && temp.main > 80 ? "Hot" : temp?.main && temp.main > 0 ? "Normal" : "N/A",
      serial: system?.serial || "Unavailable",
      diskCount: diskLayout.length,
      volumeCount: fsSizes.length
    };
    const snapshot = {
      cpu: overview.cpu,
      memory: overview.memory,
      gpu: overview.gpu,
      disks: String(diskLayout.length),
      os: overview.build
    };
    const prev = store.get("hardwareBaseline");
    if (prev) {
      const log = store.get("hardwareLog") ?? [];
      for (const [k, v] of Object.entries(snapshot)) {
        if (prev[k] && prev[k] !== v) {
          log.unshift({
            id: `hw-${Date.now()}-${k}`,
            date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
            component: k.toUpperCase(),
            change: "Changed",
            detail: `${prev[k]} \u2192 ${v}`
          });
        }
      }
      store.set("hardwareLog", log.slice(0, 200));
    }
    store.set("hardwareBaseline", snapshot);
    return overview;
  },
  async getBios() {
    const bios = await si2.bios().catch(() => null);
    const settings = [
      { key: "Vendor", value: bios?.vendor || "Unavailable" },
      { key: "Version", value: bios?.version || "Unavailable" },
      { key: "Release date", value: bios?.releaseDate || "Unavailable" },
      { key: "Revision", value: bios?.revision || "Unavailable" }
    ];
    return { settings, vendorKeys: [] };
  },
  async getMemorySlots() {
    const layout = await si2.memLayout().catch(() => []);
    return layout.map((slot, i) => ({
      slot: slot.bank || `Slot ${i + 1}`,
      sizeGB: slot.size ? Math.round(slot.size / 1024 ** 3) : 0,
      type: slot.type || "Unknown",
      speedMTs: slot.clockSpeed || 0,
      manufacturer: slot.manufacturer || "Unknown",
      partNumber: slot.partNum || "Unknown",
      formFactor: slot.formFactor || "Unknown",
      populated: slot.size > 0
    }));
  },
  async getBatteryInfo() {
    const b = await si2.battery().catch(() => null);
    if (!b || !b.hasBattery) {
      return {
        hasBattery: false,
        percent: 0,
        isCharging: false,
        designCapacityMWh: 0,
        fullChargeMWh: 0,
        cycleCount: 0,
        healthPct: 0,
        chemistry: "AC Power / No battery",
        history: []
      };
    }
    const design = b.designedCapacity || 0;
    const full = b.maxCapacity || 0;
    return {
      hasBattery: true,
      percent: Math.round(b.percent),
      isCharging: Boolean(b.isCharging),
      designCapacityMWh: design,
      fullChargeMWh: full,
      cycleCount: b.cycleCount || 0,
      healthPct: design > 0 ? Math.min(100, Math.round(full / design * 100)) : 0,
      chemistry: b.type || "Li-ion",
      history: []
    };
  },
  async getDisplays() {
    const g = await si2.graphics().catch(() => null);
    const displays = g?.displays ?? [];
    return displays.map((d, i) => ({
      id: `disp-${i}`,
      name: d.model || `Display ${i + 1}`,
      w: d.resolutionX || 0,
      h: d.resolutionY || 0,
      refreshHz: d.currentRefreshRate || 60,
      external: !d.builtin,
      primary: Boolean(d.main),
      connection: d.connection || "Unknown"
    }));
  },
  async getHardwareLog() {
    return store.get("hardwareLog") ?? [];
  },
  async getUpgradeItems() {
    const [memLayout, diskLayout] = await Promise.all([
      si2.memLayout().catch(() => []),
      si2.diskLayout().catch(() => [])
    ]);
    const emptySlots = memLayout.filter((s) => !s.size || s.size === 0).length;
    const items = [];
    if (emptySlots > 0) {
      items.push({
        id: "upg-ram",
        component: "Memory",
        status: "Available slot",
        detail: `${emptySlots} empty RAM slot(s) detected.`
      });
    }
    if (diskLayout.some((d) => d.type === "HD")) {
      items.push({
        id: "upg-ssd",
        component: "Storage",
        status: "Upgrade recommended",
        detail: "Mechanical HDD detected; switching to NVMe/SATA SSD improves responsiveness."
      });
    }
    return items;
  },
  async getWin11Checks() {
    const [cpu, mem, fsSizes, osInfo] = await Promise.all([
      si2.cpu().catch(() => null),
      si2.mem().catch(() => null),
      si2.fsSize().catch(() => []),
      si2.osInfo().catch(() => null)
    ]);
    const ramGB = mem ? mem.total / 1024 ** 3 : 0;
    const sysDisk = fsSizes[0];
    const sysDiskGB = sysDisk ? sysDisk.size / 1024 ** 3 : 0;
    let secureBoot = null;
    let tpmReady = null;
    if (process.platform === "win32") {
      const sb = await runPowerShell("Confirm-SecureBootUEFI", 5e3);
      if (sb.ok) secureBoot = sb.stdout.trim().toLowerCase() === "true";
      const tpm = await runPowerShellJson(
        "Get-Tpm | Select-Object TpmReady | ConvertTo-Json",
        {},
        6e3
      );
      if (tpm.ok && typeof tpm.data.TpmReady === "boolean") tpmReady = tpm.data.TpmReady;
    }
    return [
      { id: "w11-cpu", label: "Processor cores", required: "2+ cores, 64-bit", actual: cpu ? `${cpu.physicalCores} cores` : "Unknown", pass: (cpu?.physicalCores ?? 0) >= 2 },
      { id: "w11-ram", label: "Memory (RAM)", required: "4 GB minimum", actual: `${Math.round(ramGB)} GB`, pass: ramGB >= 3.8 },
      { id: "w11-disk", label: "System storage", required: "64 GB minimum", actual: `${Math.round(sysDiskGB)} GB`, pass: sysDiskGB >= 64 },
      { id: "w11-sb", label: "Secure Boot", required: "Enabled", actual: secureBoot === null ? "Unavailable (needs Windows/Admin)" : secureBoot ? "Enabled" : "Disabled", pass: secureBoot === true },
      { id: "w11-tpm", label: "TPM 2.0", required: "Ready", actual: tpmReady === null ? "Unavailable (needs Windows/Admin)" : tpmReady ? "Ready" : "Not ready", pass: tpmReady === true },
      { id: "w11-arch", label: "Architecture", required: "x64 / ARM64", actual: osInfo?.arch || process.arch, pass: ["x64", "arm64"].includes(process.arch) }
    ];
  },
  async rebootToFirmware() {
    if (process.platform !== "win32") {
      return { ok: false, scheduled: false, error: "Firmware reboot is only supported on Windows." };
    }
    const res = await runPowerShell("shutdown.exe /r /fw /t 5", 8e3);
    if (!res.ok) {
      logger.warn("system", `Firmware reboot failed: ${res.stderr}`);
      return { ok: false, scheduled: false, error: res.stderr, needsAdmin: res.needsAdmin };
    }
    return { ok: true, scheduled: true };
  }
};

// electron/main/services/thermalService.ts
import si3 from "systeminformation";
var thermalService = {
  async getSnapshot() {
    const [temp, graphics, procs] = await Promise.all([
      si3.cpuTemperature().catch(() => null),
      si3.graphics().catch(() => null),
      si3.processes().catch(() => null)
    ]);
    const cpuTempC = temp && typeof temp.main === "number" && temp.main > 0 ? Math.round(temp.main) : null;
    const gpuCtrl = graphics?.controllers?.[0];
    const gpuTempC = typeof gpuCtrl?.temperatureGpu === "number" && gpuCtrl.temperatureGpu > 0 ? Math.round(gpuCtrl.temperatureGpu) : null;
    const topApps = (procs?.list ?? []).sort((a, b) => b.cpu - a.cpu).slice(0, 6).map((p) => ({
      pid: p.pid,
      name: p.name,
      cpuPct: Number((p.cpu || 0).toFixed(1)),
      estimatedImpact: p.cpu > 25 ? "High" : p.cpu > 10 ? "Moderate" : "Low"
    }));
    return {
      supported: cpuTempC !== null || gpuTempC !== null,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      sensors: [
        ...cpuTempC !== null ? [{ id: "cpu-pkg", name: "CPU Package", tempC: cpuTempC, maxC: temp?.max ?? 100 }] : [],
        ...gpuTempC !== null ? [{ id: "gpu-core", name: gpuCtrl?.model || "GPU Core", tempC: gpuTempC, maxC: 95 }] : []
      ],
      fans: [],
      topApps,
      note: cpuTempC === null && gpuTempC === null ? "No thermal sensors exposed by OS/hardware without an external sensor driver." : void 0
    };
  }
};

// electron/main/services/processService.ts
import si4 from "systeminformation";
var processService = {
  async getProcesses() {
    const data = await si4.processes().catch(() => null);
    if (!data) return [];
    return data.list.sort((a, b) => b.cpu - a.cpu || b.memRss - a.memRss).slice(0, 300).map((p) => {
      const nameLower = (p.name || "").toLowerCase();
      const isSys = ["system", "root", "nt authority"].some((u) => (p.user || "").toLowerCase().includes(u));
      const group = isSys || ["svchost", "explorer", "csrss", "winlogon", "lsass", "dwm"].some((s) => nameLower.includes(s)) ? "Windows" : p.parentPid && p.parentPid > 1 ? "Background" : "Apps";
      return {
        pid: p.pid,
        name: p.name || `PID ${p.pid}`,
        group,
        publisher: "",
        path: p.path || "",
        commandLine: p.command || p.name || "",
        user: p.user || "",
        status: p.state === "sleeping" || p.state === "running" ? "Running" : "Suspended",
        cpu: Number((p.cpu || 0).toFixed(1)),
        memoryMB: Math.round((p.memRss || 0) / 1024),
        diskMBs: 0,
        netMbps: 0,
        gpu: 0,
        powerUsage: p.cpu > 15 ? "High" : p.cpu > 5 ? "Moderate" : p.cpu > 1 ? "Low" : "Very low",
        threads: 0,
        handles: 0,
        uptime: p.started || ""
      };
    });
  },
  async killProcess(pid) {
    if (!Number.isInteger(pid) || pid <= 4) {
      return { ok: false, error: "Refused to terminate protected system PID." };
    }
    if (process.platform === "win32") {
      const res = await execFileSafe("taskkill", ["/PID", String(pid), "/T", "/F"], 6e3);
      if (!res.ok) return { ok: false, error: res.stderr, needsAdmin: res.needsAdmin };
      return { ok: true };
    }
    try {
      process.kill(pid, "SIGTERM");
      return { ok: true };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return { ok: false, error: msg, needsAdmin: /eperm/i.test(msg) };
    }
  },
  async getHardwareSpecs() {
    const [cpu, mem, memLayout, diskLayout, netIfaces, graphics, battery, time] = await Promise.all([
      si4.cpu().catch(() => null),
      si4.mem().catch(() => null),
      si4.memLayout().catch(() => []),
      si4.diskLayout().catch(() => []),
      si4.networkInterfaces().catch(() => []),
      si4.graphics().catch(() => null),
      si4.battery().catch(() => null),
      si4.time().catch(() => ({ uptime: 0 }))
    ]);
    const list = Array.isArray(netIfaces) ? netIfaces : [netIfaces];
    const activeNet = list.find((n) => n && !n.internal && n.ip4) ?? list[0];
    const gpu = graphics?.controllers?.[0];
    const disk = diskLayout[0];
    const sec = Math.max(0, Math.floor(time?.uptime ?? 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor(sec % 3600 / 60);
    const s = sec % 60;
    const populatedSlots = memLayout.filter((sl) => sl.size > 0).length;
    return {
      cpuCores: cpu?.physicalCores ?? 0,
      cpuThreads: cpu?.cores ?? 0,
      cpuBaseGHz: cpu?.speed ?? 0,
      cpuProcesses: 0,
      cpuThreadsCount: 0,
      cpuHandles: 0,
      cpuUptime: `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
      cpuCacheSummary: cpu?.cache ? `${Math.round((cpu.cache.l1d || 0) / 1024)} KB / ${Math.round((cpu.cache.l2 || 0) / 1024)} KB / ${Math.round((cpu.cache.l3 || 0) / 1024 ** 2)} MB` : "Unavailable",
      ramCachedGB: mem ? Number(((mem.buffcache || 0) / 1024 ** 3).toFixed(1)) : 0,
      ramCommittedGB: mem ? Number(((mem.used || 0) / 1024 ** 3).toFixed(1)) : 0,
      ramCommitLimitGB: mem ? Number(((mem.total + mem.swaptotal) / 1024 ** 3).toFixed(1)) : 0,
      ramSpeedMTs: memLayout[0]?.clockSpeed ?? 0,
      ramSlotsUsed: memLayout.length > 0 ? `${populatedSlots} of ${memLayout.length}` : "Unavailable",
      diskModel: disk ? `${Math.round(disk.size / 1024 ** 3)} GB ${disk.name || disk.type}` : "Unavailable",
      diskTypeLabel: disk?.interfaceType || disk?.type || "Unavailable",
      diskLatencyMs: 0,
      netAdapter: activeNet?.ifaceName || activeNet?.iface || "Unavailable",
      netSsid: activeNet?.type === "wireless" ? activeNet.iface : "Wired / N/A",
      netLinkSpeed: activeNet?.speed ? `${activeNet.speed} Mbps` : "Unavailable",
      netIpv4: activeNet?.ip4 || "Unavailable",
      gpuName: gpu?.model || "Unavailable",
      gpuSharedUsedGB: 0,
      gpuSharedTotalGB: gpu?.vram ? Number((gpu.vram / 1024).toFixed(1)) : 0,
      gpuDriverDate: gpu?.driverVersion || "Unavailable",
      batteryEta: battery?.timeRemaining ? `${Math.floor(battery.timeRemaining / 60)}h ${battery.timeRemaining % 60}m` : "N/A",
      batteryCycles: battery?.cycleCount ?? 0,
      lastBiosBootSec: 0
    };
  },
  async getAppHistory() {
    const procs = await si4.processes().catch(() => null);
    if (!procs) return [];
    const byName = /* @__PURE__ */ new Map();
    for (const p of procs.list) {
      const k = p.name || "unknown";
      const cur = byName.get(k) ?? { name: k, cpuPct: 0, memMB: 0 };
      cur.cpuPct += p.cpu || 0;
      cur.memMB += (p.memRss || 0) / 1024;
      byName.set(k, cur);
    }
    return [...byName.values()].sort((a, b) => b.memMB - a.memMB).slice(0, 30).map((r, i) => ({
      id: `ah-${i}`,
      name: r.name,
      publisher: "",
      cpuTimeMin: Number((r.cpuPct * 0.5).toFixed(1)),
      networkMB: 0,
      meteredMB: 0,
      tileUpdates: 0,
      downloadsMB: 0
    }));
  },
  async getScreenTime() {
    const rows = store.get("screenTime") ?? [];
    const days = rows.slice(-7).map((r) => {
      const d = new Date(r.date);
      const minutes = Object.values(r.appMinutes).reduce((a, b) => a + b, 0);
      return {
        day: d.toLocaleDateString([], { weekday: "short" }),
        date: r.date,
        minutes
      };
    });
    const totals = /* @__PURE__ */ new Map();
    for (const r of rows.slice(-7)) {
      for (const [app9, min] of Object.entries(r.appMinutes)) {
        totals.set(app9, (totals.get(app9) ?? 0) + min);
      }
    }
    const apps = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, minutes], i) => ({ id: `st-${i}`, name, publisher: "", minutes }));
    return { days, apps };
  },
  async getStartup() {
    if (process.platform !== "win32") return [];
    const script = `
$items = @()
foreach ($hive in @('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run')) {
  if (Test-Path $hive) {
    $props = Get-ItemProperty -Path $hive
    foreach ($p in $props.PSObject.Properties) {
      if ($p.Name -notlike 'PS*') {
        $items += [PSCustomObject]@{ id = "$hive::$($p.Name)"; name = $p.Name; path = [string]$p.Value; enabled = $true; type = 'Registry'; hive = $hive }
      }
    }
  }
}
$items | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson(script, []);
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((item) => {
      const r = item;
      return {
        id: String(r.id ?? ""),
        name: String(r.name ?? ""),
        publisher: "",
        path: String(r.path ?? ""),
        enabled: Boolean(r.enabled ?? true),
        impact: "Not measured",
        bootTimeMs: 0,
        type: "Registry",
        signature: "Unknown"
      };
    });
  },
  async toggleStartup(id, enabled) {
    if (process.platform !== "win32") {
      return { ok: false, error: "Startup items are managed on Windows only." };
    }
    if (!enabled) {
      const [hive, name] = id.split("::");
      if (!hive || !name) return { ok: false, error: "Invalid startup entry id." };
      const safeName = name.replace(/'/g, "''");
      const res = await runPowerShell(`Remove-ItemProperty -Path '${hive}' -Name '${safeName}' -ErrorAction Stop`, 6e3);
      return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
    }
    return { ok: false, error: "Re-enabling deleted registry Run values requires restoring from backup." };
  },
  async getUsers() {
    if (process.platform !== "win32") return [];
    const res = await execFileSafe("quser", [], 5e3);
    if (!res.ok) return [];
    const lines = res.stdout.split(/\r?\n/).slice(1).filter(Boolean);
    return lines.map((line, i) => {
      const parts = line.trim().replace(/^>/, "").split(/\s+/);
      return {
        id: `u-${i}`,
        username: parts[0] || "unknown",
        sessionId: Number(parts[2]) || Number(parts[1]) || i + 1,
        status: /active/i.test(line) ? "Active" : "Disconnected",
        cpu: 0,
        memoryMB: 0,
        diskMBs: 0,
        networkMbps: 0
      };
    });
  },
  async disconnectUser(sessionId) {
    if (process.platform !== "win32") {
      return { ok: false, error: "Only supported on Windows." };
    }
    const res = await execFileSafe("logoff", [String(sessionId)], 6e3);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  async getServices() {
    if (process.platform !== "win32") return [];
    const res = await runPowerShellJson(
      'Get-Service | Select-Object Name,DisplayName,@{n="Status";e={$_.Status.ToString()}},@{n="StartType";e={$_.StartType.ToString()}} | ConvertTo-Json -Compress',
      [],
      1e4
    );
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.slice(0, 200).map((s) => {
      const r = s;
      return {
        name: String(r.Name ?? ""),
        displayName: String(r.DisplayName ?? r.Name ?? ""),
        pid: null,
        description: "",
        status: r.Status === "Running" ? "Running" : "Stopped",
        startupType: r.StartType === "Automatic" ? "Automatic" : r.StartType === "Disabled" ? "Disabled" : "Manual",
        group: "",
        account: "",
        linkedProcess: "",
        dependencies: [],
        recoveryFirst: ""
      };
    });
  },
  async serviceAction(name, action) {
    if (process.platform !== "win32") {
      return { ok: false, error: "Service management is only available on Windows." };
    }
    const safe = name.replace(/'/g, "''");
    const cmd = action === "start" ? `Start-Service -Name '${safe}' -ErrorAction Stop` : action === "stop" ? `Stop-Service -Name '${safe}' -ErrorAction Stop` : `Restart-Service -Name '${safe}' -ErrorAction Stop`;
    const res = await runPowerShell(cmd, 12e3);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  async setServiceStartup(name, startupType) {
    if (process.platform !== "win32") {
      return { ok: false, error: "Service management is only available on Windows." };
    }
    const safe = name.replace(/'/g, "''");
    const res = await runPowerShell(`Set-Service -Name '${safe}' -StartupType ${startupType} -ErrorAction Stop`, 8e3);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  }
};

// electron/main/services/storageService.ts
import fsp from "node:fs/promises";
import os2 from "node:os";
import path3 from "node:path";
import { app as app2, shell } from "electron";
import si5 from "systeminformation";

// electron/shared/pureLogic.ts
import path2 from "node:path";
function normalizePathForCompare(input) {
  const trimmed = (input || "").trim();
  if (!trimmed) return "";
  const isWin = /^[a-zA-Z]:/.test(trimmed) || trimmed.startsWith("\\\\");
  if (isWin) {
    return trimmed.replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
  }
  return path2.normalize(trimmed).replace(/\/+$/, "").toLowerCase();
}
var DEFAULT_PROTECTED_PREFIXES = [
  "c:\\windows",
  "c:\\program files",
  "c:\\program files (x86)",
  "c:\\programdata\\microsoft",
  "c:\\system volume information",
  "c:\\$recycle.bin",
  "c:\\recovery",
  "c:\\boot",
  "c:\\efi",
  "c:\\pagefile.sys",
  "c:\\hiberfil.sys",
  "c:\\swapfile.sys",
  "/System",
  "/bin",
  "/sbin",
  "/usr",
  "/etc",
  "/proc",
  "/sys",
  "/dev"
];
function isProtectedPath(targetPath, extraProtected = []) {
  const norm = normalizePathForCompare(targetPath);
  if (!norm) return true;
  if (/^[a-z]:$/i.test(norm) || norm === "/" || norm === "\\") {
    return true;
  }
  const allPrefixes = [...DEFAULT_PROTECTED_PREFIXES, ...extraProtected];
  for (const raw of allPrefixes) {
    const prefix = normalizePathForCompare(raw);
    if (!prefix) continue;
    const sep = prefix.includes("\\") ? "\\" : "/";
    if (norm === prefix || norm.startsWith(prefix + sep)) {
      return true;
    }
  }
  return false;
}
function assertSafePath(targetPath, extraProtected = []) {
  if (isProtectedPath(targetPath, extraProtected)) {
    throw new Error(`Refused to modify protected system path: ${targetPath}`);
  }
}
function parseSizeBytes(raw) {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb|tb)?$/i);
  if (!m) return Number(raw) || 0;
  const val = Number(m[1]);
  const unit = (m[2] ?? "b").toLowerCase();
  const mult = {
    b: 1,
    kb: 1024,
    mb: 1024 ** 2,
    gb: 1024 ** 3,
    tb: 1024 ** 4
  };
  return val * (mult[unit] ?? 1);
}
function getExtension(filename) {
  const idx = filename.lastIndexOf(".");
  if (idx <= 0 || idx === filename.length - 1) return "";
  return filename.slice(idx + 1).toLowerCase();
}
function matchesArrangeCondition(file, cond, nowMs = Date.now()) {
  if (file.isDir) return false;
  const rawVal = cond.value.trim();
  if (!rawVal) return false;
  switch (cond.field) {
    case "extension": {
      const ext = getExtension(file.name);
      const allowed = rawVal.split(",").map((s) => s.trim().replace(/^\./, "").toLowerCase()).filter(Boolean);
      if (cond.operator === "is") return allowed.includes(ext);
      if (cond.operator === "contains") return allowed.some((a) => ext.includes(a));
      return false;
    }
    case "name": {
      const lower = file.name.toLowerCase();
      const needle = rawVal.toLowerCase();
      if (cond.operator === "is") return lower === needle;
      if (cond.operator === "contains") return lower.includes(needle);
      return false;
    }
    case "size": {
      const threshold = parseSizeBytes(rawVal);
      if (cond.operator === "gt") return file.sizeBytes > threshold;
      if (cond.operator === "lt") return file.sizeBytes < threshold;
      if (cond.operator === "is") return file.sizeBytes === threshold;
      return false;
    }
    case "ageDays": {
      const ageDays = Math.max(0, (nowMs - file.mtimeMs) / 864e5);
      const target = Number(rawVal) || 0;
      if (cond.operator === "gt") return ageDays > target;
      if (cond.operator === "lt") return ageDays < target;
      if (cond.operator === "is") return Math.floor(ageDays) === Math.floor(target);
      return false;
    }
    default:
      return false;
  }
}
function buildArrangeDestination(template, file, now = new Date(file.mtimeMs || Date.now())) {
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const ext = getExtension(file.name) || "other";
  const driveMatch = file.path.match(/^([a-zA-Z]:)/);
  const drive = driveMatch ? driveMatch[1].toUpperCase() : "";
  const sep = template.includes("\\") || /^[a-zA-Z]:/.test(template) ? "\\" : "/";
  const resolvedDir = template.replace(/\{year\}/g, year).replace(/\{month\}/g, month).replace(/\{ext\}/g, ext).replace(/\{drive\}/g, drive).replace(/[\\/]+$/, "");
  return `${resolvedDir}${sep}${file.name}`;
}
function planArrangeMoves(rules, files, existingPaths, nowMs = Date.now()) {
  const moves = [];
  const usedSources = /* @__PURE__ */ new Set();
  const existingNorm = new Set([...existingPaths].map(normalizePathForCompare));
  for (const rule of rules) {
    if (!rule.enabled || rule.conditions.length === 0) continue;
    const srcNorm = normalizePathForCompare(rule.sourceFolder);
    for (const file of files) {
      if (file.isDir) continue;
      const fNorm = normalizePathForCompare(file.path);
      if (usedSources.has(fNorm)) continue;
      const sep = srcNorm.includes("\\") ? "\\" : "/";
      if (!fNorm.startsWith(srcNorm + sep)) continue;
      const allMatch = rule.conditions.every(
        (c) => matchesArrangeCondition(file, c, nowMs)
      );
      if (!allMatch) continue;
      const destination = buildArrangeDestination(rule.destinationTemplate, file);
      const destNorm = normalizePathForCompare(destination);
      if (destNorm === fNorm) continue;
      usedSources.add(fNorm);
      moves.push({
        ruleId: rule.id,
        ruleName: rule.name,
        source: file.path,
        destination,
        sizeBytes: file.sizeBytes,
        conflict: existingNorm.has(destNorm),
        conflictPolicy: rule.conflictPolicy
      });
    }
  }
  return moves;
}
function computeStorageForecast(samples, horizonDays = 90) {
  if (samples.length === 0) {
    return {
      slopeGBPerDay: 0,
      interceptGB: 0,
      currentUsedGB: 0,
      totalGB: 0,
      daysUntilFull: null,
      projectedDateIso: null,
      confidence: "low",
      points: []
    };
  }
  const sorted = [...samples].sort((a, b) => a.timestampMs - b.timestampMs);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const t0 = first.timestampMs;
  if (sorted.length === 1) {
    return {
      slopeGBPerDay: 0,
      interceptGB: last.usedGB,
      currentUsedGB: last.usedGB,
      totalGB: last.totalGB,
      daysUntilFull: null,
      projectedDateIso: null,
      confidence: "low",
      points: [
        {
          dayOffset: 0,
          label: "Today",
          actualGB: Number(last.usedGB.toFixed(2)),
          forecastGB: Number(last.usedGB.toFixed(2))
        }
      ]
    };
  }
  const xs = sorted.map((s) => (s.timestampMs - t0) / 864e5);
  const ys = sorted.map((s) => s.usedGB);
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    num += dx * (ys[i] - meanY);
    den += dx * dx;
  }
  const slope = den > 0 ? num / den : 0;
  const intercept = meanY - slope * meanX;
  const lastX = xs[n - 1];
  let daysUntilFull = null;
  let projectedDateIso = null;
  if (slope > 0.01 && last.totalGB > last.usedGB) {
    daysUntilFull = Math.ceil((last.totalGB - last.usedGB) / slope);
    projectedDateIso = new Date(
      last.timestampMs + daysUntilFull * 864e5
    ).toISOString();
  }
  const confidence = n >= 14 && lastX >= 7 ? "high" : n >= 5 && lastX >= 2 ? "medium" : "low";
  const points = [];
  const step = Math.max(1, Math.round(horizonDays / 12));
  for (let d = 0; d <= horizonDays; d += step) {
    const projected = Math.max(0, Math.min(last.totalGB * 1.1, last.usedGB + slope * d));
    const date = new Date(last.timestampMs + d * 864e5);
    points.push({
      dayOffset: d,
      label: d === 0 ? "Today" : `${date.getMonth() + 1}/${date.getDate()}`,
      actualGB: d === 0 ? Number(last.usedGB.toFixed(2)) : void 0,
      forecastGB: Number(projected.toFixed(2))
    });
  }
  return {
    slopeGBPerDay: Number(slope.toFixed(3)),
    interceptGB: Number(intercept.toFixed(3)),
    currentUsedGB: Number(last.usedGB.toFixed(2)),
    totalGB: Number(last.totalGB.toFixed(2)),
    daysUntilFull,
    projectedDateIso,
    confidence,
    points
  };
}

// electron/main/services/storageService.ts
async function folderSizeFast(dirPath, maxFiles = 2e3) {
  let bytes = 0;
  let count = 0;
  let skipped = 0;
  const stack = [dirPath];
  while (stack.length > 0 && count < maxFiles) {
    const cur = stack.pop();
    let entries;
    try {
      entries = await fsp.readdir(cur, { withFileTypes: true });
    } catch {
      skipped++;
      continue;
    }
    for (const ent of entries) {
      if (count >= maxFiles) break;
      const full = path3.join(cur, ent.name);
      if (ent.isDirectory() && !ent.isSymbolicLink()) {
        stack.push(full);
      } else if (ent.isFile()) {
        try {
          const st = await fsp.lstat(full);
          bytes += st.size;
          count++;
        } catch {
          skipped++;
        }
      }
    }
  }
  return { bytes, count, skipped };
}
function getJunkPaths() {
  const localAppData = process.env.LOCALAPPDATA ?? path3.join(os2.homedir(), "AppData", "Local");
  const winDir = process.env.WINDIR ?? "C:\\Windows";
  const temp = os2.tmpdir();
  return [
    {
      id: "junk-user-temp",
      name: "User temporary files",
      description: "Temporary files created by applications in your user profile.",
      risk: "Safe",
      paths: [temp]
    },
    {
      id: "junk-win-temp",
      name: "Windows temporary files",
      description: "System temporary files in Windows Temp (may need admin rights).",
      risk: "Safe",
      paths: process.platform === "win32" ? [path3.join(winDir, "Temp")] : []
    },
    {
      id: "junk-chrome-cache",
      name: "Chrome cache",
      description: "Cached images and web assets from Google Chrome.",
      risk: "Safe",
      paths: [
        path3.join(localAppData, "Google", "Chrome", "User Data", "Default", "Cache")
      ]
    },
    {
      id: "junk-edge-cache",
      name: "Edge cache",
      description: "Cached images and web assets from Microsoft Edge.",
      risk: "Safe",
      paths: [
        path3.join(localAppData, "Microsoft", "Edge", "User Data", "Default", "Cache")
      ]
    },
    {
      id: "junk-brave-cache",
      name: "Brave cache",
      description: "Cached images and web assets from Brave Browser.",
      risk: "Safe",
      paths: [
        path3.join(localAppData, "BraveSoftware", "Brave-Browser", "User Data", "Default", "Cache")
      ]
    }
  ];
}
var storageService = {
  async getDrives() {
    const [fsSizes, layout] = await Promise.all([
      si5.fsSize().catch(() => []),
      si5.diskLayout().catch(() => [])
    ]);
    const drives = fsSizes.map((f, i) => {
      const letterMatch = f.mount.match(/^([a-zA-Z]:)/);
      const letter = letterMatch ? letterMatch[1] : f.mount;
      const disk = layout[i] ?? layout[0];
      return {
        id: letter.toLowerCase().replace(/[^a-z0-9]/g, "") || `d${i}`,
        letter,
        label: f.fs || f.mount,
        mount: f.mount,
        fsType: f.type || "Unknown",
        totalBytes: f.size || 0,
        usedBytes: f.used || 0,
        freeBytes: Math.max(0, (f.size || 0) - (f.used || 0)),
        health: "Healthy",
        model: disk?.name || "Local disk",
        interfaceType: disk?.interfaceType || disk?.type || "Unknown",
        tempC: typeof disk?.temperature === "number" ? disk.temperature : null
      };
    });
    if (drives.length > 0) {
      const sys = drives[0];
      const history = store.get("diskHistory") ?? [];
      const todayKey = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const existsIdx = history.findIndex(
        (h) => new Date(h.timestampMs).toISOString().slice(0, 10) === todayKey
      );
      const sample = {
        timestampMs: Date.now(),
        usedGB: Number((sys.usedBytes / 1024 ** 3).toFixed(2)),
        totalGB: Number((sys.totalBytes / 1024 ** 3).toFixed(2))
      };
      if (existsIdx >= 0) history[existsIdx] = sample;
      else history.push(sample);
      store.set("diskHistory", history.slice(-90));
    }
    return drives;
  },
  async getHistory30Days() {
    const history = store.get("diskHistory") ?? [];
    return history.slice(-30).map((h) => ({
      label: new Date(h.timestampMs).toLocaleDateString([], { month: "short", day: "numeric" }),
      totalGB: h.usedGB,
      appsGB: 0,
      mediaGB: 0,
      systemGB: 0,
      otherGB: h.usedGB
    }));
  },
  async getForecast(horizonDays = 90) {
    const history = store.get("diskHistory") ?? [];
    return computeStorageForecast(history, horizonDays);
  },
  async getLastAnalyzeResult() {
    return store.get("lastAnalyzeResult") ?? null;
  },
  async getBreakdown() {
    const last = store.get("lastAnalyzeResult");
    return last?.breakdown ?? [];
  },
  async getLargestFolders() {
    const last = store.get("lastAnalyzeResult");
    return last?.largestFolders ?? [];
  },
  async scanJunk() {
    const defs = getJunkPaths();
    const results = [];
    for (const def of defs) {
      let bytes = 0;
      let fileCount = 0;
      const existingPaths = [];
      for (const p of def.paths) {
        try {
          await fsp.access(p);
          const stat = await folderSizeFast(p);
          bytes += stat.bytes;
          fileCount += stat.count;
          existingPaths.push(p);
        } catch {
        }
      }
      results.push({
        id: def.id,
        name: def.name,
        description: def.description,
        risk: def.risk,
        sizeBytes: bytes,
        itemCount: fileCount,
        paths: existingPaths,
        selected: def.risk === "Safe" && bytes > 0
      });
    }
    return results;
  },
  async cleanJunk(categoryIds, permanent = false) {
    const defs = getJunkPaths().filter((d) => categoryIds.includes(d.id));
    const extraProtected = store.get("protectedPaths") ?? [];
    let freedBytes = 0;
    let removedCount = 0;
    const skipped = [];
    for (const def of defs) {
      for (const dir of def.paths) {
        const isAllowedWinTemp = dir.toLowerCase().endsWith("\\windows\\temp");
        if (!isAllowedWinTemp && isProtectedPath(dir, extraProtected)) {
          skipped.push(dir);
          continue;
        }
        let entries;
        try {
          entries = await fsp.readdir(dir, { withFileTypes: true });
        } catch {
          skipped.push(dir);
          continue;
        }
        for (const ent of entries) {
          const full = path3.join(dir, ent.name);
          try {
            const st = await fsp.lstat(full);
            if (permanent) {
              await fsp.rm(full, { recursive: true, force: true });
            } else {
              await shell.trashItem(full);
            }
            freedBytes += st.size;
            removedCount++;
          } catch {
            skipped.push(full);
          }
        }
      }
    }
    logger.info("cleanup", `Cleaned ${removedCount} items (${freedBytes} bytes), skipped ${skipped.length}`);
    return { freedBytes, removedCount, skipped };
  },
  async getDevCaches(rootPath) {
    const base = rootPath || os2.homedir();
    const targets = ["node_modules", ".cache", ".gradle", ".cargo", "target", "__pycache__"];
    const found = [];
    async function walk(dir, depth) {
      if (depth > 3) return;
      let entries;
      try {
        entries = await fsp.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const ent of entries) {
        if (!ent.isDirectory() || ent.isSymbolicLink()) continue;
        const full = path3.join(dir, ent.name);
        if (targets.includes(ent.name)) {
          const sz = await folderSizeFast(full, 1500);
          found.push({
            id: full,
            project: path3.basename(dir),
            path: full,
            type: ent.name,
            sizeBytes: sz.bytes
          });
        } else if (!ent.name.startsWith(".") || ent.name === ".cache") {
          await walk(full, depth + 1);
        }
      }
    }
    await walk(base, 0);
    return found.sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, 50);
  },
  async listRecycleBin() {
    if (process.platform !== "win32") return [];
    const script = `
$shell = New-Object -ComObject Shell.Application
$bin = $shell.Namespace(0xA)
$items = @()
foreach ($item in $bin.Items()) {
  $items += [PSCustomObject]@{ id = $item.Path; name = $item.Name; originalPath = $bin.GetDetailsOf($item, 1); sizeBytes = [int64]$item.Size; deletedAt = $bin.GetDetailsOf($item, 2) }
}
$items | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson(script, [], 1e4);
    return Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  },
  async emptyRecycleBin() {
    if (process.platform !== "win32") {
      return { emptied: false, freedBytes: 0, error: "Recycle Bin is only available on Windows." };
    }
    const items = await this.listRecycleBin();
    const total = items.reduce((sum, it) => sum + Number(it.sizeBytes ?? 0), 0);
    const res = await runPowerShell("Clear-RecycleBin -Force -ErrorAction Stop", 15e3);
    return { emptied: res.ok, freedBytes: res.ok ? total : 0, error: res.ok ? void 0 : res.stderr, needsAdmin: res.needsAdmin };
  },
  async scanLeftovers() {
    if (process.platform !== "win32") return { groups: [], items: [] };
    const installedRes = await runPowerShellJson(
      `Get-ItemProperty 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | Select-Object -ExpandProperty DisplayName | ConvertTo-Json -Compress`,
      [],
      1e4
    );
    const installedNames = (Array.isArray(installedRes.data) ? installedRes.data : []).map((s) => String(s).toLowerCase());
    const roots = [
      process.env.LOCALAPPDATA ?? path3.join(os2.homedir(), "AppData", "Local"),
      process.env.APPDATA ?? path3.join(os2.homedir(), "AppData", "Roaming")
    ];
    const ignore = /* @__PURE__ */ new Set(["microsoft", "packages", "temp", "programs", "cache", "pip", "npm", "npm-cache"]);
    const groups = [];
    const items = [];
    for (const root of roots) {
      let entries;
      try {
        entries = await fsp.readdir(root, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of entries) {
        if (!ent.isDirectory()) continue;
        const low = ent.name.toLowerCase();
        if (ignore.has(low) || low.length < 4) continue;
        const stillInstalled = installedNames.some((n) => n.includes(low) || low.includes(n));
        if (stillInstalled) continue;
        const full = path3.join(root, ent.name);
        const sz = await folderSizeFast(full, 500);
        if (sz.bytes === 0) continue;
        const gid = `lo-grp-${low}`;
        if (!groups.some((g) => g.id === gid)) {
          groups.push({ id: gid, appName: ent.name, totalBytes: sz.bytes, itemCount: 1 });
        }
        items.push({
          id: full,
          groupId: gid,
          appName: ent.name,
          type: "Folder",
          path: full,
          sizeBytes: sz.bytes,
          risk: "Review",
          selected: false
        });
      }
    }
    return { groups, items: items.slice(0, 100) };
  },
  async cleanLeftovers(itemPaths, backupRegistry = true) {
    const extraProtected = store.get("protectedPaths") ?? [];
    let freedBytes = 0;
    let removedCount = 0;
    const skipped = [];
    let backupPath;
    if (backupRegistry && process.platform === "win32") {
      backupPath = path3.join(app2.getPath("documents"), `diskpilot-leftover-backup-${Date.now()}.txt`);
      await fsp.writeFile(backupPath, itemPaths.join("\n"), "utf8").catch(() => {
        backupPath = void 0;
      });
    }
    for (const p of itemPaths) {
      try {
        assertSafePath(p, extraProtected);
        const st = await fsp.lstat(p);
        await shell.trashItem(p);
        freedBytes += st.size;
        removedCount++;
      } catch {
        skipped.push(p);
      }
    }
    return { freedBytes, removedCount, backupPath, skipped };
  }
};

// electron/main/services/filesService.ts
import crypto from "node:crypto";
import fs2 from "node:fs";
import fsp2 from "node:fs/promises";
import path4 from "node:path";
import { app as app3, dialog, shell as shell2 } from "electron";
function inferType(name, isDir) {
  if (isDir) return "Folder";
  const ext = path4.extname(name).slice(1).toUpperCase();
  return ext || "File";
}
async function toEntry(fullPath, name, parentPath, isDir) {
  try {
    const st = await fsp2.lstat(fullPath);
    if (st.isSymbolicLink()) return null;
    return {
      id: fullPath,
      name,
      path: fullPath,
      parentPath,
      isDir,
      ext: isDir ? "" : path4.extname(name).slice(1).toLowerCase(),
      type: inferType(name, isDir),
      sizeBytes: isDir ? 0 : st.size,
      modified: st.mtime.toISOString().replace("T", " ").slice(0, 16),
      mtimeMs: st.mtimeMs,
      hidden: name.startsWith("."),
      readOnly: (st.mode & 146) === 0
    };
  } catch {
    return null;
  }
}
var filesService = {
  getQuickAccess() {
    return {
      home: app3.getPath("home"),
      desktop: app3.getPath("desktop"),
      downloads: app3.getPath("downloads"),
      documents: app3.getPath("documents"),
      pictures: app3.getPath("pictures"),
      videos: app3.getPath("videos")
    };
  },
  async getRecentFiles(limit = 20) {
    const qa = this.getQuickAccess();
    const dirs = [qa.downloads, qa.documents, qa.desktop];
    const items = [];
    for (const d of dirs) {
      let ents;
      try {
        ents = await fsp2.readdir(d, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of ents) {
        if (!ent.isFile()) continue;
        const entry = await toEntry(path4.join(d, ent.name), ent.name, d, false);
        if (entry) items.push(entry);
      }
    }
    return items.sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, limit);
  },
  async list(folderPath, includeHidden = false) {
    const dir = folderPath || app3.getPath("home");
    const ents = await fsp2.readdir(dir, { withFileTypes: true });
    const out = [];
    for (const ent of ents) {
      if (!includeHidden && ent.name.startsWith(".")) continue;
      const entry = await toEntry(path4.join(dir, ent.name), ent.name, dir, ent.isDirectory());
      if (entry) out.push(entry);
    }
    return out.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  },
  async mkdir(parentPath, name) {
    const clean = name.trim();
    if (!clean || /[\\/:*?"<>|]/.test(clean)) throw new Error("Invalid folder name.");
    const target = path4.join(parentPath, clean);
    await fsp2.mkdir(target, { recursive: false });
    const entry = await toEntry(target, clean, parentPath, true);
    if (!entry) throw new Error("Created folder could not be inspected.");
    return entry;
  },
  async rename(targetPath, newName) {
    assertSafePath(targetPath, store.get("protectedPaths") ?? []);
    const clean = newName.trim();
    if (!clean || /[\\/:*?"<>|]/.test(clean)) throw new Error("Invalid name.");
    const parent = path4.dirname(targetPath);
    const dest = path4.join(parent, clean);
    await fsp2.rename(targetPath, dest);
    const st = await fsp2.lstat(dest);
    const entry = await toEntry(dest, clean, parent, st.isDirectory());
    if (!entry) throw new Error("Renamed item could not be inspected.");
    return entry;
  },
  async trash(paths) {
    const extraProtected = store.get("protectedPaths") ?? [];
    const trashed = [];
    const failed = [];
    for (const p of paths) {
      try {
        assertSafePath(p, extraProtected);
        await shell2.trashItem(p);
        trashed.push(p);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        logger.warn("files", `Trash failed for ${p}: ${msg}`);
        failed.push({ path: p, error: msg });
      }
    }
    return { trashed, failed };
  },
  async deletePermanent(paths) {
    const extraProtected = store.get("protectedPaths") ?? [];
    const deleted = [];
    const failed = [];
    for (const p of paths) {
      try {
        assertSafePath(p, extraProtected);
        await fsp2.rm(p, { recursive: true, force: true });
        deleted.push(p);
      } catch (e) {
        failed.push({ path: p, error: e instanceof Error ? e.message : String(e) });
      }
    }
    return { deleted, failed };
  },
  async openPath(targetPath) {
    const err = await shell2.openPath(targetPath);
    if (err) throw new Error(err);
    return true;
  },
  revealInExplorer(targetPath) {
    shell2.showItemInFolder(targetPath);
    return true;
  },
  async pickFolder(title) {
    const res = await dialog.showOpenDialog({
      title: title || "Select folder",
      properties: ["openDirectory"]
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  },
  async pickFile(title) {
    const res = await dialog.showOpenDialog({
      title: title || "Select file",
      properties: ["openFile"]
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  },
  async computeHash(filePath, algo) {
    const nodeAlgo = algo.toLowerCase().replace("-", "");
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash(nodeAlgo);
      const stream = fs2.createReadStream(filePath);
      stream.on("data", (chunk) => hash.update(chunk));
      stream.on("end", () => resolve(hash.digest("hex")));
      stream.on("error", reject);
    });
  },
  async testArchive(archivePath) {
    try {
      const st = await fsp2.stat(archivePath);
      if (st.size === 0) {
        return { ok: false, message: "Archive file is empty", details: [archivePath] };
      }
      return {
        ok: true,
        message: "Archive readable on disk",
        details: [`Verified ${st.size.toLocaleString()} bytes at ${archivePath}`]
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "Unable to read archive",
        details: [archivePath]
      };
    }
  },
  async previewArrange(rulesInput) {
    const rules = rulesInput ?? store.get("arrangeRules") ?? [];
    const seenFolders = new Set(rules.filter((r) => r.enabled).map((r) => r.sourceFolder));
    const files = [];
    const existing = /* @__PURE__ */ new Set();
    for (const folder of seenFolders) {
      let ents;
      try {
        ents = await fsp2.readdir(folder, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of ents) {
        const full = path4.join(folder, ent.name);
        existing.add(full);
        if (!ent.isFile()) continue;
        try {
          const st = await fsp2.lstat(full);
          files.push({ name: ent.name, path: full, sizeBytes: st.size, mtimeMs: st.mtimeMs, isDir: false });
        } catch {
        }
      }
    }
    return planArrangeMoves(rules, files, existing);
  },
  async applyArrange(moves) {
    const extraProtected = store.get("protectedPaths") ?? [];
    const applied = [];
    const failed = [];
    for (const m of moves) {
      try {
        assertSafePath(m.source, extraProtected);
        assertSafePath(m.destination, extraProtected);
        await fsp2.mkdir(path4.dirname(m.destination), { recursive: true });
        await fsp2.rename(m.source, m.destination);
        applied.push({ source: m.source, destination: m.destination, sizeBytes: m.sizeBytes });
      } catch {
        failed.push(m.source);
      }
    }
    const batchId = `ab-${Date.now()}`;
    const history = store.get("arrangeHistory") ?? [];
    history.unshift({
      id: batchId,
      runAt: (/* @__PURE__ */ new Date()).toLocaleString(),
      ruleName: moves[0]?.ruleName || "Sort batch",
      filesMoved: applied.length,
      totalBytes: applied.reduce((s, x) => s + x.sizeBytes, 0),
      undone: false,
      moves: applied
    });
    store.set("arrangeHistory", history.slice(0, 100));
    return { batchId, movedCount: applied.length, failed };
  },
  async undoArrange(batchId) {
    const history = store.get("arrangeHistory") ?? [];
    const batch = history.find((b) => b.id === batchId);
    if (!batch || batch.undone) return { restoredCount: 0, failed: [] };
    let restoredCount = 0;
    const failed = [];
    for (const m of [...batch.moves].reverse()) {
      try {
        await fsp2.mkdir(path4.dirname(m.source), { recursive: true });
        await fsp2.rename(m.destination, m.source);
        restoredCount++;
      } catch {
        failed.push(m.destination);
      }
    }
    batch.undone = true;
    store.set("arrangeHistory", history);
    return { restoredCount, failed };
  }
};

// electron/main/services/downloadsService.ts
import fs3 from "node:fs";
import fsp3 from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import path5 from "node:path";
import { app as app4, shell as shell3 } from "electron";
var activeRequests = /* @__PURE__ */ new Map();
var onUpdateCb = null;
function listDownloads() {
  return store.get("downloads") ?? [];
}
function saveDownloads(items) {
  store.set("downloads", items);
  onUpdateCb?.(items);
}
function startDownload(id) {
  const items = listDownloads();
  const dl = items.find((d) => d.id === id);
  if (!dl) return;
  let parsed;
  try {
    parsed = new URL(dl.url);
  } catch {
    dl.status = "Failed";
    dl.error = "Invalid URL";
    saveDownloads(items);
    return;
  }
  const targetFile = path5.join(dl.destination, dl.fileName);
  fs3.mkdirSync(dl.destination, { recursive: true });
  const mod = parsed.protocol === "https:" ? https : http;
  const startOffset = dl.downloadedBytes;
  const headers = startOffset > 0 ? { Range: `bytes=${startOffset}-` } : {};
  dl.status = "Downloading";
  dl.error = void 0;
  saveDownloads(items);
  const req = mod.get(parsed, { headers }, (res) => {
    if (res.statusCode && res.statusCode >= 400) {
      dl.status = "Failed";
      dl.error = `HTTP ${res.statusCode}`;
      saveDownloads(listDownloads().map((x) => x.id === id ? dl : x));
      return;
    }
    const totalHeader = Number(res.headers["content-length"] || 0);
    if (totalHeader > 0 && dl.totalBytes === 0) dl.totalBytes = startOffset + totalHeader;
    const out = fs3.createWriteStream(targetFile, { flags: res.statusCode === 206 ? "a" : "w" });
    const startedAt = Date.now();
    let lastEmit = 0;
    res.on("data", (chunk) => {
      dl.downloadedBytes += chunk.length;
      const now = Date.now();
      if (now - lastEmit > 400) {
        lastEmit = now;
        const elapsed = Math.max(0.1, (now - startedAt) / 1e3);
        dl.speedMBs = Number(((dl.downloadedBytes - startOffset) / 1024 ** 2 / elapsed).toFixed(2));
        saveDownloads(listDownloads().map((x) => x.id === id ? { ...dl } : x));
      }
    });
    res.pipe(out);
    out.on("finish", () => {
      activeRequests.delete(id);
      if (dl.status === "Downloading") {
        dl.status = "Completed";
        dl.speedMBs = 0;
        dl.totalBytes = Math.max(dl.totalBytes, dl.downloadedBytes);
        saveDownloads(listDownloads().map((x) => x.id === id ? { ...dl } : x));
      }
    });
    out.on("error", (err) => {
      activeRequests.delete(id);
      dl.status = "Failed";
      dl.error = err.message;
      saveDownloads(listDownloads().map((x) => x.id === id ? { ...dl } : x));
    });
  });
  req.on("error", (err) => {
    activeRequests.delete(id);
    if (dl.status !== "Paused") {
      dl.status = "Failed";
      dl.error = err.message;
      saveDownloads(listDownloads().map((x) => x.id === id ? { ...dl } : x));
    }
  });
  activeRequests.set(id, req);
}
var downloadsService = {
  setListener(cb) {
    onUpdateCb = cb;
  },
  list: listDownloads,
  getSettings: () => store.get("downloadSettings"),
  saveSettings: (s) => {
    store.set("downloadSettings", s);
    return true;
  },
  add(input) {
    const parsed = new URL(input.url);
    const fileName = path5.basename(parsed.pathname) || `download-${Date.now()}`;
    const dest = input.destination || app4.getPath("downloads");
    const item = {
      id: `dl-${Date.now()}`,
      url: input.url,
      fileName,
      destination: dest,
      status: input.startNow ? "Downloading" : "Queued",
      totalBytes: 0,
      downloadedBytes: 0,
      speedMBs: 0,
      connections: input.connections || 1,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const items = [item, ...listDownloads()];
    saveDownloads(items);
    if (input.startNow) startDownload(item.id);
    return item;
  },
  async action(id, action, alsoDeleteFile = false) {
    const items = listDownloads();
    const dl = items.find((d) => d.id === id);
    if (!dl) return false;
    const targetFile = path5.join(dl.destination, dl.fileName);
    if (action === "pause" || action === "cancel") {
      dl.status = "Paused";
      dl.speedMBs = 0;
      activeRequests.get(id)?.destroy();
      activeRequests.delete(id);
      saveDownloads(items);
      return true;
    }
    if (action === "resume" || action === "retry") {
      startDownload(id);
      return true;
    }
    if (action === "open") {
      await shell3.openPath(targetFile);
      return true;
    }
    if (action === "reveal") {
      shell3.showItemInFolder(targetFile);
      return true;
    }
    if (action === "remove") {
      activeRequests.get(id)?.destroy();
      activeRequests.delete(id);
      if (alsoDeleteFile) await fsp3.unlink(targetFile).catch(() => {
      });
      saveDownloads(items.filter((x) => x.id !== id));
      return true;
    }
    return false;
  }
};

// electron/main/services/appsService.ts
var appsService = {
  async getInstalled() {
    if (process.platform !== "win32") return [];
    const script = `
$paths = @(
  'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
)
Get-ItemProperty $paths -ErrorAction SilentlyContinue |
  Where-Object { $_.DisplayName } |
  Sort-Object DisplayName -Unique |
  Select-Object -First 250 DisplayName,DisplayVersion,Publisher,InstallDate,EstimatedSize,UninstallString |
  ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson(script, [], 15e3);
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((it, i) => {
      const r = it;
      return {
        id: String(r.DisplayName ?? `app-${i}`),
        name: String(r.DisplayName ?? ""),
        version: String(r.DisplayVersion ?? ""),
        publisher: String(r.Publisher ?? ""),
        installedAt: String(r.InstallDate ?? ""),
        sizeBytes: Number(r.EstimatedSize ?? 0) * 1024,
        hasUpdate: false,
        pinned: false
      };
    });
  },
  async getUpdates() {
    if (process.platform !== "win32") return [];
    const res = await execFileSafe("winget", ["upgrade", "--accept-source-agreements"], 15e3);
    if (!res.ok) return [];
    return [];
  },
  async uninstall(id, name) {
    if (process.platform !== "win32") {
      return { ok: false, error: "Uninstalling applications is only available on Windows." };
    }
    const target = name || id;
    const res = await execFileSafe("winget", ["uninstall", "--name", target, "--accept-source-agreements"], 3e4);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  async getDebloatList() {
    if (process.platform !== "win32") return [];
    const res = await runPowerShellJson(
      'Get-AppxPackage | Where-Object { -not $_.IsFramework -and $_.SignatureKind -eq "Store" } | Select-Object -First 120 Name,PackageFullName,Publisher | ConvertTo-Json -Compress',
      [],
      15e3
    );
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((it) => {
      const r = it;
      return {
        id: String(r.PackageFullName ?? r.Name ?? ""),
        name: String(r.Name ?? ""),
        packageFullName: String(r.PackageFullName ?? ""),
        publisher: String(r.Publisher ?? ""),
        safeToRemove: false
      };
    });
  },
  async removeDebloat(packageNames) {
    if (process.platform !== "win32") {
      return { removed: [], failed: packageNames, error: "Appx removal is only available on Windows." };
    }
    const removed = [];
    const failed = [];
    for (const pkg of packageNames) {
      const safe = pkg.replace(/'/g, "''");
      const res = await runPowerShell(`Get-AppxPackage -Name '${safe}' | Remove-AppxPackage -ErrorAction Stop`, 15e3);
      if (res.ok) removed.push(pkg);
      else failed.push(pkg);
    }
    return { removed, failed };
  }
};

// electron/main/services/networkService.ts
import https2 from "node:https";
import si6 from "systeminformation";
var networkService = {
  async getConnections() {
    const list = await si6.networkConnections().catch(() => []);
    return list.filter((c) => c.peerAddress && c.peerAddress !== "0.0.0.0" && c.peerAddress !== "*").slice(0, 150).map((c, i) => ({
      id: `conn-${i}-${c.pid ?? 0}`,
      process: c.process || `PID ${c.pid ?? "?"}`,
      pid: c.pid ?? 0,
      local: `${c.localAddress}:${c.localPort}`,
      remote: `${c.peerAddress}:${c.peerPort}`,
      protocol: (c.protocol || "TCP").toUpperCase(),
      state: c.state || "UNKNOWN"
    }));
  },
  async getFirewallRules() {
    if (process.platform !== "win32") return [];
    const res = await runPowerShellJson(
      "Get-NetFirewallRule -Enabled True | Select-Object -First 80 Name,DisplayName,Direction,Action,Enabled | ConvertTo-Json -Compress",
      [],
      1e4
    );
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((r) => {
      const o = r;
      return {
        id: String(o.Name ?? ""),
        name: String(o.DisplayName ?? o.Name ?? ""),
        program: "",
        direction: Number(o.Direction) === 1 ? "In" : "Out",
        action: Number(o.Action) === 2 ? "Allow" : "Block",
        enabled: Boolean(o.Enabled),
        port: "Any"
      };
    });
  },
  async toggleFirewallRule(name, enabled) {
    if (process.platform !== "win32") return { ok: false, error: "Windows Firewall is only available on Windows." };
    const safe = name.replace(/'/g, "''");
    const cmd = enabled ? `Enable-NetFirewallRule -Name '${safe}'` : `Disable-NetFirewallRule -Name '${safe}'`;
    const res = await runPowerShell(cmd, 8e3);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  async addFirewallRule(rule) {
    if (process.platform !== "win32") return { ok: false, error: "Windows Firewall is only available on Windows." };
    const args = [
      "advfirewall",
      "firewall",
      "add",
      "rule",
      `name=${rule.name}`,
      `dir=${rule.direction === "In" ? "in" : "out"}`,
      `action=${rule.action === "Allow" ? "allow" : "block"}`
    ];
    if (rule.program) args.push(`program=${rule.program}`);
    if (rule.port && rule.port !== "Any") args.push(`localport=${rule.port}`, "protocol=TCP");
    const res = await execFileSafe("netsh", args, 8e3);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  async getUsage() {
    const stats = await si6.networkStats().catch(() => []);
    const arr = Array.isArray(stats) ? stats : [];
    const totalRx = arr.reduce((s, n) => s + (n.rx_bytes || 0), 0);
    const totalTx = arr.reduce((s, n) => s + (n.tx_bytes || 0), 0);
    const dailyBurnGB = Number(((totalRx + totalTx) / 1024 ** 3).toFixed(2));
    const limit = store.get("dataLimit");
    return {
      totalRxBytes: totalRx,
      totalTxBytes: totalTx,
      dailyBurnGB,
      usedGB: dailyBurnGB,
      capGB: limit.unit === "GB" ? limit.limitValue : Number((limit.limitValue / 1024).toFixed(2)),
      interfaces: arr.map((n) => ({
        iface: n.iface,
        rxBytes: n.rx_bytes || 0,
        txBytes: n.tx_bytes || 0,
        rxSec: n.rx_sec || 0,
        txSec: n.tx_sec || 0
      })),
      dataLimit: limit
    };
  },
  getDataLimit: () => store.get("dataLimit"),
  saveDataLimit: (cfg) => {
    store.set("dataLimit", cfg);
    return cfg;
  },
  resetDataLimit: () => {
    const def = {
      enabled: false,
      limitValue: 100,
      unit: "GB",
      period: "30d",
      warnThresholdPct: 80,
      onLimitAction: "notify",
      perAppLimitsMB: {}
    };
    store.set("dataLimit", def);
    return def;
  },
  async pingOnce(host = "1.1.1.1") {
    const start = Date.now();
    const ok = await new Promise((resolve) => {
      const req = https2.request({ host: host === "1.1.1.1" ? "one.one.one.one" : host, method: "HEAD", timeout: 4e3 }, (res) => {
        res.resume();
        resolve(true);
      });
      req.on("error", () => resolve(false));
      req.on("timeout", () => {
        req.destroy();
        resolve(false);
      });
      req.end();
    });
    return { ok, latencyMs: ok ? Date.now() - start : null };
  },
  async runSpeedTest() {
    const p1 = await this.pingOnce();
    const p2 = await this.pingOnce();
    const pingMs = p1.latencyMs ?? p2.latencyMs ?? 0;
    const jitterMs = p1.latencyMs !== null && p2.latencyMs !== null ? Math.abs(p1.latencyMs - p2.latencyMs) : 0;
    const downMbps = await new Promise((resolve) => {
      const started = Date.now();
      let bytes = 0;
      const req = https2.get("https://speed.cloudflare.com/__down?bytes=2000000", { timeout: 1e4 }, (res) => {
        res.on("data", (chunk) => {
          bytes += chunk.length;
        });
        res.on("end", () => {
          const sec = Math.max(0.05, (Date.now() - started) / 1e3);
          resolve(Number((bytes * 8 / sec / 1e6).toFixed(1)));
        });
      });
      req.on("error", () => resolve(0));
      req.on("timeout", () => {
        req.destroy();
        resolve(0);
      });
    });
    const result = {
      pingMs,
      jitterMs,
      downMbps,
      upMbps: 0,
      serverLabel: "speed.cloudflare.com",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    const log = store.get("speedLog") ?? [];
    log.push({ time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), downMbps, upMbps: 0, pingMs });
    store.set("speedLog", log.slice(-60));
    return result;
  },
  async getUptime() {
    return {
      events: store.get("uptimeEvents") ?? [],
      speedLog: store.get("speedLog") ?? []
    };
  },
  async getTelemetryList() {
    return [];
  }
};

// electron/main/services/securityService.ts
import crypto2 from "node:crypto";
import fs4 from "node:fs";
import fsp4 from "node:fs/promises";
import path6 from "node:path";
import { app as app5 } from "electron";
import si7 from "systeminformation";
var securityService = {
  async getStartupAudit() {
    if (process.platform !== "win32") return [];
    const script = `
$items = @()
foreach ($hive in @('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run')) {
  if (Test-Path $hive) {
    $props = Get-ItemProperty -Path $hive
    foreach ($p in $props.PSObject.Properties) {
      if ($p.Name -notlike 'PS*') {
        $raw = ([string]$p.Value).Trim()
        $exe = if ($raw.StartsWith('"')) { $raw.Split('"')[1] } else { $raw.Split(' ')[0] }
        $sig = 'Unknown'
        if (Test-Path $exe) {
          $sig = (Get-AuthenticodeSignature -FilePath $exe).Status.ToString()
        }
        $items += [PSCustomObject]@{ id = "$hive::$($p.Name)"; name = $p.Name; path = $raw; signature = $sig; enabled = $true; impact = 'Not measured'; type = 'Registry' }
      }
    }
  }
}
$items | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson(script, [], 15e3);
    return Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  },
  async getPermissions() {
    if (process.platform !== "win32") return [];
    const script = `
$caps = @('webcam','microphone','location')
$out = @{}
foreach ($cap in $caps) {
  $base = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\$cap\\NonPackaged"
  if (Test-Path $base) {
    Get-ChildItem $base -ErrorAction SilentlyContinue | ForEach-Object {
      $name = $_.PSChildName -replace '#','\\'
      if (-not $out.ContainsKey($name)) { $out[$name] = @{ app = (Split-Path $name -Leaf); path = $name; camera = $null; microphone = $null; location = $null } }
      $val = (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).LastUsedTimeStop
      if ($val -and $val -gt 0) {
        $dt = [DateTime]::FromFileTime($val).ToString('yyyy-MM-dd HH:mm')
        if ($cap -eq 'webcam') { $out[$name].camera = $dt }
        elseif ($cap -eq 'microphone') { $out[$name].microphone = $dt }
        else { $out[$name].location = $dt }
      }
    }
  }
}
$out.Values | Select-Object -First 60 | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson(script, [], 1e4);
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((it, i) => ({ id: `perm-${i}`, ...it }));
  },
  async getUsbDevices() {
    const list = await si7.usb().catch(() => []);
    return list.map((d, i) => ({
      id: `usb-${d.id ?? i}`,
      name: d.name || d.type || "USB Device",
      vendor: d.vendor || "",
      serial: String(d.deviceId ?? ""),
      removable: Boolean(d.removable),
      path: d.name || ""
    }));
  },
  async ejectUsb(devicePath) {
    if (process.platform !== "win32") return { ok: false, error: "USB safe eject is only supported on Windows." };
    const safe = devicePath.replace(/'/g, "''");
    const res = await runPowerShell(
      `$d = New-Object -ComObject Shell.Application; $d.Namespace(17).ParseName('${safe}').InvokeVerb('Eject')`,
      8e3
    );
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  getVaults() {
    return store.get("vaults") ?? [];
  },
  async createVault(name, folderPath, password) {
    if (!name.trim() || !password) throw new Error("Vault name and password are required.");
    const id = `vault-${Date.now()}`;
    const vaultDir = path6.join(app5.getPath("userData"), "vaults");
    await fsp4.mkdir(vaultDir, { recursive: true });
    const encryptedPath = path6.join(vaultDir, `${id}.dpv`);
    const salt = crypto2.randomBytes(16);
    const key = crypto2.scryptSync(password, salt, 32);
    const iv = crypto2.randomBytes(12);
    const cipher = crypto2.createCipheriv("aes-256-gcm", key, iv);
    const payload = JSON.stringify({ name, folderPath, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
    const enc = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    await fsp4.writeFile(encryptedPath, Buffer.concat([salt, iv, tag, enc]));
    const entry = {
      id,
      name,
      folderPath,
      encryptedPath,
      locked: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.set("vaults", [entry, ...store.get("vaults") ?? []]);
    return entry;
  },
  async toggleVaultLock(id, password) {
    const vaults = store.get("vaults") ?? [];
    const vault = vaults.find((v) => v.id === id);
    if (!vault) throw new Error("Vault not found.");
    const buf = await fsp4.readFile(vault.encryptedPath);
    const salt = buf.subarray(0, 16);
    const iv = buf.subarray(16, 28);
    const tag = buf.subarray(28, 44);
    const enc = buf.subarray(44);
    const key = crypto2.scryptSync(password, salt, 32);
    const decipher = crypto2.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    Buffer.concat([decipher.update(enc), decipher.final()]);
    vault.locked = !vault.locked;
    store.set("vaults", vaults);
    return vault.locked;
  },
  async checkIntegrity(filePath, algo, expectedHash) {
    const st = await fsp4.stat(filePath);
    const nodeAlgo = algo.toLowerCase().replace("-", "");
    const actualHash = await new Promise((resolve, reject) => {
      const hash = crypto2.createHash(nodeAlgo);
      const stream = fs4.createReadStream(filePath);
      stream.on("data", (c) => hash.update(c));
      stream.on("end", () => resolve(hash.digest("hex")));
      stream.on("error", reject);
    });
    const cleanExpected = expectedHash?.trim().toLowerCase() || void 0;
    const match = cleanExpected ? actualHash.toLowerCase() === cleanExpected : null;
    const rec = {
      id: `int-${Date.now()}`,
      fileName: path6.basename(filePath),
      filePath,
      sizeBytes: st.size,
      algorithm: algo,
      hash: actualHash,
      expectedHash: cleanExpected,
      match,
      checkedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const hist = store.get("integrityHistory") ?? [];
    store.set("integrityHistory", [rec, ...hist].slice(0, 100));
    return rec;
  },
  getIntegrityHistory: () => store.get("integrityHistory") ?? []
};

// electron/main/services/automationService.ts
import { Notification } from "electron";
var notifiedMap = /* @__PURE__ */ new Map();
function canNotify(key, cooldownMs = 5 * 6e4) {
  const last = notifiedMap.get(key) ?? 0;
  if (Date.now() - last < cooldownMs) return false;
  notifiedMap.set(key, Date.now());
  return true;
}
var automationService = {
  getRules: () => store.get("automationRules") ?? [],
  saveRules: (rules) => {
    store.set("automationRules", rules);
    return true;
  },
  getMaintenance: () => store.get("maintenance"),
  saveMaintenance: (cfg) => {
    store.set("maintenance", cfg);
    return true;
  },
  async runMaintenanceNow() {
    const cfg = store.get("maintenance");
    const categories = ["junk-user-temp"];
    if (cfg.tasks.includes("browser_cache")) {
      categories.push("junk-chrome-cache", "junk-edge-cache", "junk-brave-cache");
    }
    const res = await storageService.cleanJunk(categories, false);
    const ranAt = (/* @__PURE__ */ new Date()).toISOString();
    store.set("maintenance", { ...cfg, lastRunAt: ranAt });
    return { freedBytes: res.freedBytes, ranAt };
  },
  async getProfiles() {
    if (process.platform !== "win32") return [];
    const res = await execFileSafe("powercfg", ["/list"], 6e3);
    if (!res.ok) return [];
    const lines = res.stdout.split(/\r?\n/).filter((l) => /power scheme guid/i.test(l));
    return lines.map((line) => {
      const m = line.match(/([0-9a-f-]{36})\s+\(([^)]+)\)\s*(\*)?/i);
      return {
        id: m?.[1] ?? line,
        name: m?.[2] ?? "Power Scheme",
        description: "Windows power plan",
        active: Boolean(m?.[3]),
        changes: []
      };
    });
  },
  async activateProfile(guid) {
    if (process.platform !== "win32") {
      return { ok: false, error: "Power plans are only supported on Windows." };
    }
    const res = await execFileSafe("powercfg", ["/setactive", guid], 6e3);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
  getAlertThresholds: () => store.get("alertThresholds") ?? [],
  saveAlertThresholds: (rows) => {
    store.set("alertThresholds", rows);
    return true;
  },
  getAlerts: () => store.get("alerts") ?? [],
  evaluateMetrics(snapshot) {
    const settings = store.get("settings");
    if (snapshot.cpuTempC && snapshot.cpuTempC >= 85 && settings.notifyLowDisk && canNotify("cpu-temp")) {
      this.pushAlert("warning", "High CPU temperature", `CPU reached ${snapshot.cpuTempC} \xB0C`, "/system/temperature");
    }
    if (snapshot.ramPercent >= 92 && canNotify("ram-high")) {
      this.pushAlert("warning", "High memory usage", `Memory is at ${snapshot.ramPercent}%`, "/performance/processes");
    }
    void runPowerShell;
  },
  pushAlert(tone, title, detail, actionPath) {
    const entry = {
      id: `al-${Date.now()}`,
      tone,
      title,
      detail,
      time: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      read: false,
      actionLabel: "Open",
      actionPath
    };
    const list = store.get("alerts") ?? [];
    store.set("alerts", [entry, ...list].slice(0, 50));
    if (Notification.isSupported()) {
      try {
        new Notification({ title: `DiskPilot: ${title}`, body: detail }).show();
      } catch {
      }
    }
  }
};

// electron/main/services/reportsService.ts
import fsp5 from "node:fs/promises";
import { BrowserWindow, dialog as dialog2 } from "electron";
var reportsService = {
  getActionLog: () => store.get("actionLog") ?? [],
  appendActionLog(entry) {
    const rec = {
      id: `act-${Date.now()}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      ...entry
    };
    const list = store.get("actionLog") ?? [];
    store.set("actionLog", [rec, ...list].slice(0, 500));
    return rec;
  },
  async undoAction(id) {
    const list = store.get("actionLog") ?? [];
    const target = list.find((x) => x.id === id);
    if (!target || target.undone) return false;
    if (target.batchId) {
      await filesService.undoArrange(target.batchId);
    }
    target.undone = true;
    store.set("actionLog", list);
    return true;
  },
  async exportReport(format) {
    const [overview, drives] = await Promise.all([
      systemService.getOverview(),
      storageService.getDrives()
    ]);
    const log = store.get("actionLog") ?? [];
    const res = await dialog2.showSaveDialog({
      title: "Export DiskPilot report",
      defaultPath: `diskpilot-report-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.${format}`,
      filters: [{ name: format.toUpperCase(), extensions: [format] }]
    });
    if (res.canceled || !res.filePath) return { savedPath: null };
    if (format === "json") {
      await fsp5.writeFile(res.filePath, JSON.stringify({ generatedAt: (/* @__PURE__ */ new Date()).toISOString(), overview, drives, actionLog: log }, null, 2), "utf8");
      return { savedPath: res.filePath };
    }
    if (format === "csv") {
      const header = "Drive,Mount,TotalBytes,UsedBytes,FreeBytes,Type\n";
      const rows = drives.map((d) => `"${d.letter}","${d.mount}",${d.totalBytes},${d.usedBytes},${d.freeBytes},"${d.fsType}"`).join("\n");
      await fsp5.writeFile(res.filePath, header + rows, "utf8");
      return { savedPath: res.filePath };
    }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>DiskPilot Report</title><style>body{font-family:sans-serif;padding:24px;color:#111}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:8px;text-align:left}</style></head><body><h1>DiskPilot Report</h1><p>Generated: ${(/* @__PURE__ */ new Date()).toLocaleString()}</p><h2>System</h2><p>${overview.deviceName} \xB7 ${overview.os} \xB7 ${overview.cpu} \xB7 ${overview.memory}</p><h2>Drives</h2><table><tr><th>Drive</th><th>Total</th><th>Used</th><th>Free</th></tr>${drives.map((d) => `<tr><td>${d.letter}</td><td>${Math.round(d.totalBytes / 1024 ** 3)} GB</td><td>${Math.round(d.usedBytes / 1024 ** 3)} GB</td><td>${Math.round(d.freeBytes / 1024 ** 3)} GB</td></tr>`).join("")}</table></body></html>`;
    if (format === "html") {
      await fsp5.writeFile(res.filePath, html, "utf8");
      return { savedPath: res.filePath };
    }
    const win = new BrowserWindow({ show: false });
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    const pdf = await win.webContents.printToPDF({ printBackground: true });
    win.destroy();
    await fsp5.writeFile(res.filePath, pdf);
    return { savedPath: res.filePath };
  }
};

// electron/main/services/widgetsService.ts
var widgetsService = {
  async getSnapshot() {
    const [drives, breakdown, forecast, largestFolders, procs, thermal, battery, recentFiles, recycleItems, netUsage, vaults, usb, profiles] = await Promise.all([
      storageService.getDrives().catch(() => []),
      storageService.getBreakdown().catch(() => []),
      storageService.getForecast().catch(() => null),
      storageService.getLargestFolders().catch(() => []),
      processService.getProcesses().catch(() => []),
      thermalService.getSnapshot().catch(() => null),
      systemService.getBatteryInfo().catch(() => null),
      filesService.getRecentFiles(6).catch(() => []),
      storageService.listRecycleBin().catch(() => []),
      networkService.getUsage().catch(() => null),
      Promise.resolve(securityService.getVaults()),
      securityService.getUsbDevices().catch(() => []),
      automationService.getProfiles().catch(() => [])
    ]);
    return {
      drives,
      breakdown,
      forecast,
      largestFolders,
      topProcesses: procs.slice(0, 5),
      thermal,
      battery,
      recentFiles,
      downloads: downloadsService.list(),
      recycleItems,
      netUsage,
      vaults,
      usb,
      maintenance: automationService.getMaintenance(),
      profiles
    };
  },
  getLayout: () => store.get("widgetLayout"),
  saveLayout: (layout) => {
    store.set("widgetLayout", layout);
    return true;
  }
};

// electron/main/ipc/registerHandlers.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path7.dirname(__filename);
var activeWorkers = /* @__PURE__ */ new Map();
function wrap(scope, fn) {
  return async (_event, ...args) => {
    try {
      const data = await fn(...args);
      return { ok: true, data };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const needsAdmin = /access is denied|eperm|eacces|elevation|unauthorized/i.test(msg);
      logger.error(scope, msg);
      return { ok: false, error: msg, needsAdmin };
    }
  };
}
function workerPath(name) {
  return path7.join(__dirname, "workers", `${name}.mjs`);
}
function spawnTrackedWorker(id, file, workerData, onMessage) {
  const existing = activeWorkers.get(id);
  if (existing) {
    existing.postMessage("cancel");
    void existing.terminate();
  }
  const w = new Worker(workerPath(file), { workerData });
  activeWorkers.set(id, w);
  w.on("message", (msg) => {
    onMessage(msg);
    const m = msg;
    if (m.done || m.stage === "done" || m.stage === "cancelled" || m.stage === "error" || m.status === "Completed" || m.status === "Cancelled" || m.status === "Error") {
      activeWorkers.delete(id);
    }
  });
  w.on("error", (err) => {
    logger.error("worker", `${file} error: ${err.message}`);
    activeWorkers.delete(id);
  });
  w.on("exit", () => {
    activeWorkers.delete(id);
  });
}
function registerIpcHandlers(opts) {
  const emit = (channel, payload) => {
    const win = opts.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  };
  downloadsService.setListener((items) => emit(IPC.DOWNLOADS_UPDATE, items));
  ipcMain.handle(IPC.APP_INFO, wrap("app:info", async () => ({
    name: app6.getName(),
    version: app6.getVersion(),
    platform: process.platform,
    arch: process.arch,
    userDataPath: app6.getPath("userData"),
    isElevated: await isProcessElevated()
  })));
  ipcMain.handle(IPC.APP_LOG_LIST, wrap("app:logs", () => logger.list()));
  ipcMain.handle(IPC.APP_IS_ELEVATED, wrap("app:isElevated", () => isProcessElevated()));
  ipcMain.handle(IPC.APP_REQUEST_ELEVATION, async () => {
    const res = await requestElevatedRelaunch();
    return res.ok ? { ok: true, data: true } : { ok: false, error: res.error };
  });
  ipcMain.handle(IPC.APP_SMOKE_PING, wrap("app:smokePing", () => ({ ok: true, timestamp: (/* @__PURE__ */ new Date()).toISOString() })));
  ipcMain.handle(IPC.METRICS_GET_LATEST, wrap("metrics:getLatest", () => metricsService.getLatest()));
  ipcMain.handle(IPC.METRICS_SET_INTERVAL, wrap("metrics:setInterval", (ms) => {
    const applied = metricsService.setIntervalMs(Number(ms) || 1e3);
    setSetting("metricsIntervalMs", applied);
    return applied;
  }));
  ipcMain.handle(IPC.SYSTEM_OVERVIEW, wrap("system:overview", () => systemService.getOverview()));
  ipcMain.handle(IPC.SYSTEM_BIOS, wrap("system:bios", () => systemService.getBios()));
  ipcMain.handle(IPC.SYSTEM_MEMORY_SLOTS, wrap("system:memorySlots", () => systemService.getMemorySlots()));
  ipcMain.handle(IPC.SYSTEM_BATTERY, wrap("system:battery", () => systemService.getBatteryInfo()));
  ipcMain.handle(IPC.SYSTEM_DISPLAYS, wrap("system:displays", () => systemService.getDisplays()));
  ipcMain.handle(IPC.SYSTEM_HARDWARE_LOG, wrap("system:hardwareLog", () => systemService.getHardwareLog()));
  ipcMain.handle(IPC.SYSTEM_UPGRADE_ITEMS, wrap("system:upgradeItems", () => systemService.getUpgradeItems()));
  ipcMain.handle(IPC.SYSTEM_WIN11_CHECKS, wrap("system:win11Checks", () => systemService.getWin11Checks()));
  ipcMain.handle(IPC.SYSTEM_REBOOT_FIRMWARE, async () => {
    const r = await systemService.rebootToFirmware();
    return r.ok ? { ok: true, data: { scheduled: true } } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.THERMAL_SNAPSHOT, wrap("thermal:snapshot", () => thermalService.getSnapshot()));
  ipcMain.handle(IPC.PERF_PROCESSES, wrap("perf:processes", () => processService.getProcesses()));
  ipcMain.handle(IPC.PERF_PROCESS_KILL, async (_e, pid) => {
    const r = await processService.killProcess(Number(pid));
    return r.ok ? { ok: true, data: { killed: true } } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_HARDWARE_SPECS, wrap("perf:hardwareSpecs", () => processService.getHardwareSpecs()));
  ipcMain.handle(IPC.PERF_APP_HISTORY, wrap("perf:appHistory", () => processService.getAppHistory()));
  ipcMain.handle(IPC.PERF_SCREEN_TIME, wrap("perf:screenTime", () => processService.getScreenTime()));
  ipcMain.handle(IPC.PERF_STARTUP, wrap("perf:startup", () => processService.getStartup()));
  ipcMain.handle(IPC.PERF_STARTUP_TOGGLE, async (_e, id, enabled) => {
    const r = await processService.toggleStartup(String(id), Boolean(enabled));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_USERS, wrap("perf:users", () => processService.getUsers()));
  ipcMain.handle(IPC.PERF_USER_DISCONNECT, async (_e, sid) => {
    const r = await processService.disconnectUser(Number(sid));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_SERVICES, wrap("perf:services", () => processService.getServices()));
  ipcMain.handle(IPC.PERF_SERVICE_ACTION, async (_e, name, action) => {
    const r = await processService.serviceAction(String(name), action);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_SERVICE_STARTUP, async (_e, name, startupType) => {
    const r = await processService.setServiceStartup(String(name), startupType);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.STORAGE_DRIVES, wrap("storage:drives", () => storageService.getDrives()));
  ipcMain.handle(IPC.STORAGE_ANALYZE_START, wrap("storage:analyzeStart", (rootPath) => {
    const scanId = `an-${Date.now()}`;
    spawnTrackedWorker(scanId, "analyzeWorker", {
      scanId,
      rootPath: String(rootPath || app6.getPath("home")),
      exclusions: store.get("exclusions") ?? []
    }, (msg) => {
      const m = msg;
      if (m.done && m.tree) {
        store.set("lastAnalyzeResult", { tree: m.tree, breakdown: m.breakdown, largestFolders: m.largestFolders, largestFiles: m.largestFiles });
      }
      emit(IPC.STORAGE_ANALYZE_PROGRESS, msg);
    });
    return { scanId };
  }));
  ipcMain.handle(IPC.STORAGE_ANALYZE_CANCEL, wrap("storage:analyzeCancel", (scanId) => {
    const w = activeWorkers.get(String(scanId));
    w?.postMessage("cancel");
    return true;
  }));
  ipcMain.handle(IPC.STORAGE_ANALYZE_RESULT, wrap("storage:analyzeResult", () => storageService.getLastAnalyzeResult()));
  ipcMain.handle(IPC.STORAGE_BREAKDOWN, wrap("storage:breakdown", () => storageService.getBreakdown()));
  ipcMain.handle(IPC.STORAGE_LARGEST_FOLDERS, wrap("storage:largestFolders", () => storageService.getLargestFolders()));
  ipcMain.handle(IPC.STORAGE_HISTORY_30D, wrap("storage:history30d", () => storageService.getHistory30Days()));
  ipcMain.handle(IPC.STORAGE_FORECAST, wrap("storage:forecast", (horizonDays) => storageService.getForecast(Number(horizonDays) || 90)));
  ipcMain.handle(IPC.STORAGE_JUNK_SCAN, wrap("storage:junkScan", () => storageService.scanJunk()));
  ipcMain.handle(IPC.STORAGE_JUNK_CLEAN, wrap("storage:junkClean", (ids, permanent) => storageService.cleanJunk(ids, Boolean(permanent))));
  ipcMain.handle(IPC.STORAGE_DUP_SCAN_START, wrap("storage:dupScanStart", (rootPath, minBytes) => {
    const scanId = `dup-${Date.now()}`;
    spawnTrackedWorker(scanId, "duplicateWorker", {
      scanId,
      rootPath: String(rootPath || app6.getPath("home")),
      minBytes: Number(minBytes) || 1024,
      exclusions: store.get("exclusions") ?? []
    }, (msg) => emit(IPC.STORAGE_DUP_PROGRESS, msg));
    return { scanId };
  }));
  ipcMain.handle(IPC.STORAGE_DUP_SCAN_CANCEL, wrap("storage:dupScanCancel", (scanId) => {
    const w = activeWorkers.get(String(scanId));
    w?.postMessage("cancel");
    return true;
  }));
  ipcMain.handle(IPC.STORAGE_DEV_CACHES, wrap("storage:devCaches", (rootPath) => storageService.getDevCaches(rootPath ? String(rootPath) : void 0)));
  ipcMain.handle(IPC.STORAGE_RECYCLE_LIST, wrap("storage:recycleList", () => storageService.listRecycleBin()));
  ipcMain.handle(IPC.STORAGE_RECYCLE_EMPTY, wrap("storage:recycleEmpty", () => storageService.emptyRecycleBin()));
  ipcMain.handle(IPC.STORAGE_LEFTOVERS_SCAN, wrap("storage:leftoversScan", () => storageService.scanLeftovers()));
  ipcMain.handle(IPC.STORAGE_LEFTOVERS_CLEAN, wrap("storage:leftoversClean", (ids, backup) => storageService.cleanLeftovers(ids, backup !== false)));
  ipcMain.handle(IPC.FILES_QUICK_ACCESS, wrap("files:quickAccess", () => filesService.getQuickAccess()));
  ipcMain.handle(IPC.FILES_RECENT, wrap("files:recent", (limit) => filesService.getRecentFiles(Number(limit) || 20)));
  ipcMain.handle(IPC.FILES_LIST, wrap("files:list", (dir, includeHidden) => filesService.list(String(dir || ""), Boolean(includeHidden))));
  ipcMain.handle(IPC.FILES_MKDIR, wrap("files:mkdir", (parent, name) => filesService.mkdir(String(parent), String(name))));
  ipcMain.handle(IPC.FILES_RENAME, wrap("files:rename", (target, newName) => filesService.rename(String(target), String(newName))));
  ipcMain.handle(IPC.FILES_COPY_START, wrap("files:copyStart", (sources, destDir, verify) => {
    const jobId = `tr-${Date.now()}`;
    spawnTrackedWorker(jobId, "transferWorker", {
      jobId,
      mode: "copy",
      sources,
      destinationDir: String(destDir),
      verify: Boolean(verify)
    }, (msg) => emit(IPC.FILES_TRANSFER_PROGRESS, msg));
    return { jobId };
  }));
  ipcMain.handle(IPC.FILES_MOVE_START, wrap("files:moveStart", (sources, destDir, verify) => {
    const jobId = `tr-${Date.now()}`;
    spawnTrackedWorker(jobId, "transferWorker", {
      jobId,
      mode: "move",
      sources,
      destinationDir: String(destDir),
      verify: Boolean(verify)
    }, (msg) => emit(IPC.FILES_TRANSFER_PROGRESS, msg));
    return { jobId };
  }));
  ipcMain.handle(IPC.FILES_TRANSFER_CANCEL, wrap("files:transferCancel", (jobId) => {
    activeWorkers.get(String(jobId))?.postMessage("cancel");
    return true;
  }));
  ipcMain.handle(IPC.FILES_TRASH, wrap("files:trash", (paths) => filesService.trash(paths)));
  ipcMain.handle(IPC.FILES_DELETE_PERMANENT, wrap("files:deletePermanent", (paths) => filesService.deletePermanent(paths)));
  ipcMain.handle(IPC.FILES_OPEN, wrap("files:open", (p) => filesService.openPath(String(p))));
  ipcMain.handle(IPC.FILES_REVEAL, wrap("files:reveal", (p) => filesService.revealInExplorer(String(p))));
  ipcMain.handle(IPC.FILES_PICK_FOLDER, wrap("files:pickFolder", (t) => filesService.pickFolder(t ? String(t) : void 0)));
  ipcMain.handle(IPC.FILES_PICK_FILE, wrap("files:pickFile", (t) => filesService.pickFile(t ? String(t) : void 0)));
  ipcMain.handle(IPC.FILES_HASH, wrap("files:hash", (p, algo) => filesService.computeHash(String(p), algo || "SHA-256")));
  ipcMain.handle(IPC.FILES_ARCHIVE_TEST, wrap("files:archiveTest", (p) => filesService.testArchive(String(p))));
  ipcMain.handle(IPC.FILES_SEARCH_START, wrap("files:searchStart", (rootPath, query, options) => {
    const scanId = `srch-${Date.now()}`;
    const optsObj = options ?? {};
    spawnTrackedWorker(scanId, "searchWorker", {
      scanId,
      rootPath: String(rootPath || app6.getPath("home")),
      query: String(query || ""),
      extFilter: optsObj.extFilter,
      maxResults: optsObj.maxResults ?? 2e3,
      exclusions: store.get("exclusions") ?? []
    }, (msg) => emit(IPC.FILES_SEARCH_RESULT, msg));
    return { scanId };
  }));
  ipcMain.handle(IPC.FILES_SEARCH_CANCEL, wrap("files:searchCancel", (scanId) => {
    activeWorkers.get(String(scanId))?.postMessage("cancel");
    return true;
  }));
  ipcMain.handle(IPC.FILES_SAVED_SEARCHES_GET, wrap("files:savedSearchesGet", () => store.get("savedSearches") ?? []));
  ipcMain.handle(IPC.FILES_SAVED_SEARCHES_SAVE, wrap("files:savedSearchesSave", (items) => {
    store.set("savedSearches", items);
    return true;
  }));
  ipcMain.handle(IPC.FILES_TAGS_GET, wrap("files:tagsGet", () => store.get("tags") ?? []));
  ipcMain.handle(IPC.FILES_COLLECTIONS_GET, wrap("files:collectionsGet", () => store.get("collections") ?? []));
  ipcMain.handle(IPC.FILES_ARRANGE_RULES_GET, wrap("files:arrangeRulesGet", () => store.get("arrangeRules") ?? []));
  ipcMain.handle(IPC.FILES_ARRANGE_RULES_SAVE, wrap("files:arrangeRulesSave", (rules) => {
    store.set("arrangeRules", rules);
    return true;
  }));
  ipcMain.handle(IPC.FILES_ARRANGE_PREVIEW, wrap("files:arrangePreview", (rules) => filesService.previewArrange(rules)));
  ipcMain.handle(IPC.FILES_ARRANGE_APPLY, wrap("files:arrangeApply", (moves) => filesService.applyArrange(moves)));
  ipcMain.handle(IPC.FILES_ARRANGE_UNDO, wrap("files:arrangeUndo", (batchId) => filesService.undoArrange(String(batchId))));
  ipcMain.handle(IPC.FILES_ARRANGE_HISTORY, wrap("files:arrangeHistory", () => store.get("arrangeHistory") ?? []));
  ipcMain.handle(IPC.DOWNLOADS_LIST, wrap("downloads:list", () => downloadsService.list()));
  ipcMain.handle(IPC.DOWNLOADS_SETTINGS_GET, wrap("downloads:settingsGet", () => downloadsService.getSettings()));
  ipcMain.handle(IPC.DOWNLOADS_SETTINGS_SAVE, wrap("downloads:settingsSave", (s) => downloadsService.saveSettings(s)));
  ipcMain.handle(IPC.DOWNLOADS_ADD, wrap("downloads:add", (input) => downloadsService.add(input)));
  ipcMain.handle(IPC.DOWNLOADS_ACTION, wrap("downloads:action", (id, action, del) => downloadsService.action(String(id), action, Boolean(del))));
  ipcMain.handle(IPC.APPS_INSTALLED, wrap("apps:installed", () => appsService.getInstalled()));
  ipcMain.handle(IPC.APPS_UPDATES, wrap("apps:updates", () => appsService.getUpdates()));
  ipcMain.handle(IPC.APPS_UNINSTALL, async (_e, id, name) => {
    const r = await appsService.uninstall(String(id), String(name));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.APPS_DEBLOAT_LIST, wrap("apps:debloatList", () => appsService.getDebloatList()));
  ipcMain.handle(IPC.APPS_DEBLOAT_REMOVE, wrap("apps:debloatRemove", (pkgs) => appsService.removeDebloat(pkgs)));
  ipcMain.handle(IPC.NET_CONNECTIONS, wrap("net:connections", () => networkService.getConnections()));
  ipcMain.handle(IPC.NET_FIREWALL_LIST, wrap("net:firewallList", () => networkService.getFirewallRules()));
  ipcMain.handle(IPC.NET_FIREWALL_TOGGLE, async (_e, name, enabled) => {
    const r = await networkService.toggleFirewallRule(String(name), Boolean(enabled));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.NET_FIREWALL_ADD, async (_e, rule) => {
    const r = await networkService.addFirewallRule(rule);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.NET_USAGE, wrap("net:usage", () => networkService.getUsage()));
  ipcMain.handle(IPC.NET_DATA_LIMIT_GET, wrap("net:dataLimitGet", () => networkService.getDataLimit()));
  ipcMain.handle(IPC.NET_DATA_LIMIT_SAVE, wrap("net:dataLimitSave", (cfg) => networkService.saveDataLimit(cfg)));
  ipcMain.handle(IPC.NET_DATA_LIMIT_RESET, wrap("net:dataLimitReset", () => networkService.resetDataLimit()));
  ipcMain.handle(IPC.NET_SPEED_TEST, wrap("net:speedTest", () => networkService.runSpeedTest()));
  ipcMain.handle(IPC.NET_UPTIME, wrap("net:uptime", () => networkService.getUptime()));
  ipcMain.handle(IPC.NET_PING_ONCE, wrap("net:pingOnce", (host) => networkService.pingOnce(host ? String(host) : void 0)));
  ipcMain.handle(IPC.NET_TELEMETRY_LIST, wrap("net:telemetryList", () => networkService.getTelemetryList()));
  ipcMain.handle(IPC.SEC_STARTUP_AUDIT, wrap("sec:startupAudit", () => securityService.getStartupAudit()));
  ipcMain.handle(IPC.SEC_PERMISSIONS, wrap("sec:permissions", () => securityService.getPermissions()));
  ipcMain.handle(IPC.SEC_USB_LIST, wrap("sec:usbList", () => securityService.getUsbDevices()));
  ipcMain.handle(IPC.SEC_USB_EJECT, async (_e, devicePath) => {
    const r = await securityService.ejectUsb(String(devicePath));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.SEC_VAULTS_LIST, wrap("sec:vaultsList", () => securityService.getVaults()));
  ipcMain.handle(IPC.SEC_VAULT_CREATE, wrap("sec:vaultCreate", (name, folder, pw) => securityService.createVault(String(name), String(folder), String(pw))));
  ipcMain.handle(IPC.SEC_VAULT_LOCK, wrap("sec:vaultLock", (id, pw) => securityService.toggleVaultLock(String(id), String(pw))));
  ipcMain.handle(IPC.SEC_INTEGRITY_CHECK, wrap("sec:integrityCheck", (fp, algo, exp) => securityService.checkIntegrity(String(fp), algo || "SHA-256", exp ? String(exp) : void 0)));
  ipcMain.handle(IPC.SEC_INTEGRITY_HISTORY, wrap("sec:integrityHistory", () => securityService.getIntegrityHistory()));
  ipcMain.handle(IPC.AUTO_RULES_GET, wrap("auto:rulesGet", () => automationService.getRules()));
  ipcMain.handle(IPC.AUTO_RULES_SAVE, wrap("auto:rulesSave", (r) => automationService.saveRules(r)));
  ipcMain.handle(IPC.AUTO_MAINTENANCE_GET, wrap("auto:maintenanceGet", () => automationService.getMaintenance()));
  ipcMain.handle(IPC.AUTO_MAINTENANCE_SAVE, wrap("auto:maintenanceSave", (cfg) => automationService.saveMaintenance(cfg)));
  ipcMain.handle(IPC.AUTO_MAINTENANCE_RUN, wrap("auto:maintenanceRun", () => automationService.runMaintenanceNow()));
  ipcMain.handle(IPC.AUTO_PROFILES_GET, wrap("auto:profilesGet", () => automationService.getProfiles()));
  ipcMain.handle(IPC.AUTO_PROFILE_ACTIVATE, async (_e, id) => {
    const r = await automationService.activateProfile(String(id));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.AUTO_ALERTS_GET, wrap("auto:alertsGet", () => automationService.getAlertThresholds()));
  ipcMain.handle(IPC.AUTO_ALERTS_SAVE, wrap("auto:alertsSave", (r) => automationService.saveAlertThresholds(r)));
  ipcMain.handle(IPC.AUTO_ALERTS_LIST, wrap("auto:alertsList", () => automationService.getAlerts()));
  ipcMain.handle(IPC.REPORTS_ACTIONS_LIST, wrap("reports:actionsList", () => reportsService.getActionLog()));
  ipcMain.handle(IPC.REPORTS_ACTIONS_ADD, wrap("reports:actionsAdd", (entry) => reportsService.appendActionLog(entry)));
  ipcMain.handle(IPC.REPORTS_ACTIONS_UNDO, wrap("reports:actionsUndo", (id) => reportsService.undoAction(String(id))));
  ipcMain.handle(IPC.REPORTS_EXPORT, wrap("reports:export", (fmt) => reportsService.exportReport(fmt || "json")));
  ipcMain.handle(IPC.WIDGETS_SNAPSHOT, wrap("widgets:snapshot", () => widgetsService.getSnapshot()));
  ipcMain.handle(IPC.WIDGETS_LAYOUT_GET, wrap("widgets:layoutGet", () => widgetsService.getLayout()));
  ipcMain.handle(IPC.WIDGETS_LAYOUT_SAVE, wrap("widgets:layoutSave", (l) => widgetsService.saveLayout(l)));
  ipcMain.handle(IPC.SETTINGS_GET, wrap("settings:get", () => getAllSettings()));
  ipcMain.handle(IPC.SETTINGS_SET, wrap("settings:set", (key, value) => {
    setSetting(String(key), value);
    opts.onSettingsChanged(String(key), value);
    return true;
  }));
  ipcMain.handle(IPC.SETTINGS_RESET, wrap("settings:reset", () => {
    resetSettings();
    return true;
  }));
}

// electron/main/ipc/smokeTest.ts
import fs5 from "node:fs/promises";
import path8 from "node:path";
import { app as app7 } from "electron";
async function runSmokeTest() {
  const checks = [];
  async function probe(name, fn) {
    const start = Date.now();
    try {
      const res = await fn();
      const summary = Array.isArray(res) ? `${res.length} items` : res && typeof res === "object" ? Object.keys(res).slice(0, 6).join(", ") : String(res);
      checks.push({ name, ok: true, ms: Date.now() - start, summary });
    } catch (e) {
      checks.push({
        name,
        ok: false,
        ms: Date.now() - start,
        error: e instanceof Error ? e.message : String(e)
      });
    }
  }
  await probe("metrics.sampleNow", () => metricsService.sampleNow());
  await probe("system.getOverview", () => systemService.getOverview());
  await probe("system.getBios", () => systemService.getBios());
  await probe("system.getMemorySlots", () => systemService.getMemorySlots());
  await probe("system.getBatteryInfo", () => systemService.getBatteryInfo());
  await probe("system.getDisplays", () => systemService.getDisplays());
  await probe("system.getWin11Checks", () => systemService.getWin11Checks());
  await probe("perf.getProcesses", () => processService.getProcesses());
  await probe("perf.getHardwareSpecs", () => processService.getHardwareSpecs());
  await probe("perf.getStartup", () => processService.getStartup());
  await probe("perf.getServices", () => processService.getServices());
  await probe("storage.getDrives", () => storageService.getDrives());
  await probe("storage.getForecast", () => storageService.getForecast());
  await probe("storage.scanJunk", () => storageService.scanJunk());
  await probe("storage.listRecycleBin", () => storageService.listRecycleBin());
  await probe("files.getQuickAccess", async () => filesService.getQuickAccess());
  await probe("files.getRecentFiles", () => filesService.getRecentFiles(5));
  await probe("files.list(home)", () => filesService.list(app7.getPath("home")));
  await probe("thermal.getSnapshot", () => thermalService.getSnapshot());
  await probe("network.getConnections", () => networkService.getConnections());
  await probe("network.getUsage", () => networkService.getUsage());
  await probe("security.getUsbDevices", () => securityService.getUsbDevices());
  await probe("apps.getInstalled", () => appsService.getInstalled());
  await probe("automation.getProfiles", () => automationService.getProfiles());
  await probe("widgets.getSnapshot", () => widgetsService.getSnapshot());
  const failed = checks.filter((c) => !c.ok).length;
  const report = {
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    platform: process.platform,
    arch: process.arch,
    total: checks.length,
    passed: checks.length - failed,
    failed,
    checks
  };
  const outPath = path8.join(process.cwd(), "smoke-report.json");
  await fs5.writeFile(outPath, JSON.stringify(report, null, 2), "utf8").catch(() => {
  });
  console.log(`DiskPilot smoke test complete: ${report.passed}/${report.total} passed -> ${outPath}`);
  return failed === 0 ? 0 : 1;
}

// electron/main/index.ts
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path9.dirname(__filename2);
var mainWindow = null;
var tray = null;
var isQuitting = false;
var isSmokeMode = process.argv.includes("--smoke");
function applySettingSideEffect(key, value) {
  if (key === "theme") {
    const mode = value === "dark" || value === "light" ? value : "system";
    nativeTheme.themeSource = mode;
  } else if (key === "launchAtStartup") {
    app8.setLoginItemSettings({ openAtLogin: Boolean(value) });
  } else if (key === "metricsIntervalMs") {
    metricsService.setIntervalMs(Number(value) || 1e3);
  }
}
function createTray() {
  if (tray) return;
  try {
    const iconPath = path9.join(__dirname2, "..", "build", "icon.png");
    const icon = nativeImage.createFromPath(iconPath);
    tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon.resize({ width: 16, height: 16 }));
    tray.setToolTip("DiskPilot");
    tray.setContextMenu(
      Menu.buildFromTemplate([
        {
          label: "Open DiskPilot",
          click: () => {
            mainWindow?.show();
            mainWindow?.focus();
          }
        },
        { type: "separator" },
        {
          label: "Quit DiskPilot",
          click: () => {
            isQuitting = true;
            app8.quit();
          }
        }
      ])
    );
    tray.on("double-click", () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
  } catch (e) {
    logger.warn("tray", `Tray setup skipped: ${e instanceof Error ? e.message : String(e)}`);
  }
}
function createMainWindow() {
  const win = new BrowserWindow2({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: "DiskPilot",
    backgroundColor: "#111214",
    webPreferences: {
      preload: path9.join(__dirname2, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path9.join(__dirname2, "..", "dist", "index.html"));
  }
  win.once("ready-to-show", () => {
    win.show();
  });
  win.on("close", (ev) => {
    const settings = getAllSettings();
    if (!isQuitting && settings.keepInTray) {
      ev.preventDefault();
      win.hide();
      createTray();
    }
  });
  win.on("closed", () => {
    mainWindow = null;
  });
  return win;
}
app8.whenReady().then(async () => {
  initLogger(app8.getPath("userData"));
  logger.info("main", `DiskPilot starting (${process.platform}/${process.arch})`);
  if (isSmokeMode) {
    const code = await runSmokeTest();
    app8.exit(code);
    return;
  }
  const initialSettings = getAllSettings();
  applySettingSideEffect("theme", initialSettings.theme);
  if (initialSettings.keepInTray) createTray();
  registerIpcHandlers({
    getMainWindow: () => mainWindow,
    onSettingsChanged: applySettingSideEffect
  });
  mainWindow = createMainWindow();
  metricsService.start(
    (snapshot) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(IPC.METRICS_UPDATE, snapshot);
      }
    },
    Number(initialSettings.metricsIntervalMs) || 1e3,
    (snapshot) => automationService.evaluateMetrics(snapshot)
  );
  app8.on("activate", () => {
    if (BrowserWindow2.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
    } else {
      mainWindow?.show();
    }
  });
});
app8.on("before-quit", () => {
  isQuitting = true;
  metricsService.stop();
});
app8.on("window-all-closed", () => {
  if (process.platform !== "darwin" && isQuitting) {
    app8.quit();
  }
});
//# sourceMappingURL=main.mjs.map
