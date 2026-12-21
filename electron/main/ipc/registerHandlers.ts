import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { app, ipcMain, type BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import type { ApiResult } from '../../shared/apiContract';
import { isProcessElevated, requestElevatedRelaunch } from '../utils/admin';
import { logger } from '../utils/logger';
import { getAllSettings, resetSettings, setSetting, store } from '../services/storeService';
import { metricsService } from '../services/metricsService';
import { systemService } from '../services/systemService';
import { thermalService } from '../services/thermalService';
import { processService } from '../services/processService';
import { storageService } from '../services/storageService';
import { filesService } from '../services/filesService';
import { downloadsService } from '../services/downloadsService';
import { appsService } from '../services/appsService';
import { networkService } from '../services/networkService';
import { securityService } from '../services/securityService';
import { automationService } from '../services/automationService';
import { reportsService } from '../services/reportsService';
import { widgetsService } from '../services/widgetsService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const activeWorkers = new Map<string, Worker>();

function wrap<T>(scope: string, fn: (...args: unknown[]) => Promise<T> | T) {
  return async (_event: Electron.IpcMainInvokeEvent, ...args: unknown[]): Promise<ApiResult<T>> => {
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

function workerPath(name: string): string {
  return path.join(__dirname, 'workers', `${name}.mjs`);
}

function spawnTrackedWorker(
  id: string,
  file: string,
  workerData: unknown,
  onMessage: (msg: unknown) => void,
) {
  const existing = activeWorkers.get(id);
  if (existing) {
    existing.postMessage('cancel');
    void existing.terminate();
  }
  const w = new Worker(workerPath(file), { workerData });
  activeWorkers.set(id, w);
  w.on('message', (msg) => {
    onMessage(msg);
    const m = msg as { done?: boolean; stage?: string; status?: string };
    if (m.done || m.stage === 'done' || m.stage === 'cancelled' || m.stage === 'error' || m.status === 'Completed' || m.status === 'Cancelled' || m.status === 'Error') {
      activeWorkers.delete(id);
    }
  });
  w.on('error', (err) => {
    logger.error('worker', `${file} error: ${err.message}`);
    activeWorkers.delete(id);
  });
  w.on('exit', () => {
    activeWorkers.delete(id);
  });
}

export interface HandlerRegistryOptions {
  getMainWindow: () => BrowserWindow | null;
  onSettingsChanged: (key: string, value: unknown) => void;
}

export function registerIpcHandlers(opts: HandlerRegistryOptions): void {
  const emit = (channel: string, payload: unknown) => {
    const win = opts.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  };

  downloadsService.setListener((items) => emit(IPC.DOWNLOADS_UPDATE, items));

  // App / Meta
  ipcMain.handle(IPC.APP_INFO, wrap('app:info', async () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    userDataPath: app.getPath('userData'),
    isElevated: await isProcessElevated(),
  })));
  ipcMain.handle(IPC.APP_LOG_LIST, wrap('app:logs', () => logger.list()));
  ipcMain.handle(IPC.APP_IS_ELEVATED, wrap('app:isElevated', () => isProcessElevated()));
  ipcMain.handle(IPC.APP_REQUEST_ELEVATION, async () => {
    const res = await requestElevatedRelaunch();
    return res.ok ? { ok: true, data: true } : { ok: false, error: res.error };
  });
  ipcMain.handle(IPC.APP_SMOKE_PING, wrap('app:smokePing', () => ({ ok: true as const, timestamp: new Date().toISOString() })));

  // Metrics
  ipcMain.handle(IPC.METRICS_GET_LATEST, wrap('metrics:getLatest', () => metricsService.getLatest()));
  ipcMain.handle(IPC.METRICS_SET_INTERVAL, wrap('metrics:setInterval', (ms) => {
    const applied = metricsService.setIntervalMs(Number(ms) || 1000);
    setSetting('metricsIntervalMs', applied);
    return applied;
  }));

  // System
  ipcMain.handle(IPC.SYSTEM_OVERVIEW, wrap('system:overview', () => systemService.getOverview()));
  ipcMain.handle(IPC.SYSTEM_BIOS, wrap('system:bios', () => systemService.getBios()));
  ipcMain.handle(IPC.SYSTEM_MEMORY_SLOTS, wrap('system:memorySlots', () => systemService.getMemorySlots()));
  ipcMain.handle(IPC.SYSTEM_BATTERY, wrap('system:battery', () => systemService.getBatteryInfo()));
  ipcMain.handle(IPC.SYSTEM_DISPLAYS, wrap('system:displays', () => systemService.getDisplays()));
  ipcMain.handle(IPC.SYSTEM_HARDWARE_LOG, wrap('system:hardwareLog', () => systemService.getHardwareLog()));
  ipcMain.handle(IPC.SYSTEM_UPGRADE_ITEMS, wrap('system:upgradeItems', () => systemService.getUpgradeItems()));
  ipcMain.handle(IPC.SYSTEM_WIN11_CHECKS, wrap('system:win11Checks', () => systemService.getWin11Checks()));
  ipcMain.handle(IPC.SYSTEM_REBOOT_FIRMWARE, async () => {
    const r = await systemService.rebootToFirmware();
    return r.ok ? { ok: true, data: { scheduled: true } } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });

  // Thermal
  ipcMain.handle(IPC.THERMAL_SNAPSHOT, wrap('thermal:snapshot', () => thermalService.getSnapshot()));

  // Performance / Processes
  ipcMain.handle(IPC.PERF_PROCESSES, wrap('perf:processes', () => processService.getProcesses()));
  ipcMain.handle(IPC.PERF_PROCESS_KILL, async (_e, pid: number) => {
    const r = await processService.killProcess(Number(pid));
    return r.ok ? { ok: true, data: { killed: true } } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_HARDWARE_SPECS, wrap('perf:hardwareSpecs', () => processService.getHardwareSpecs()));
  ipcMain.handle(IPC.PERF_APP_HISTORY, wrap('perf:appHistory', () => processService.getAppHistory()));
  ipcMain.handle(IPC.PERF_SCREEN_TIME, wrap('perf:screenTime', () => processService.getScreenTime()));
  ipcMain.handle(IPC.PERF_STARTUP, wrap('perf:startup', () => processService.getStartup()));
  ipcMain.handle(IPC.PERF_STARTUP_TOGGLE, async (_e, id: string, enabled: boolean) => {
    const r = await processService.toggleStartup(String(id), Boolean(enabled));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_USERS, wrap('perf:users', () => processService.getUsers()));
  ipcMain.handle(IPC.PERF_USER_DISCONNECT, async (_e, sid: number) => {
    const r = await processService.disconnectUser(Number(sid));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_SERVICES, wrap('perf:services', () => processService.getServices()));
  ipcMain.handle(IPC.PERF_SERVICE_ACTION, async (_e, name: string, action: 'start' | 'stop' | 'restart') => {
    const r = await processService.serviceAction(String(name), action);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.PERF_SERVICE_STARTUP, async (_e, name: string, startupType: 'Automatic' | 'Manual' | 'Disabled') => {
    const r = await processService.setServiceStartup(String(name), startupType);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });

  // Storage
  ipcMain.handle(IPC.STORAGE_DRIVES, wrap('storage:drives', () => storageService.getDrives()));
  ipcMain.handle(IPC.STORAGE_ANALYZE_START, wrap('storage:analyzeStart', (rootPath) => {
    const scanId = `an-${Date.now()}`;
    spawnTrackedWorker(scanId, 'analyzeWorker', {
      scanId,
      rootPath: String(rootPath || app.getPath('home')),
      exclusions: store.get('exclusions') ?? [],
    }, (msg) => {
      const m = msg as { done?: boolean; tree?: unknown; breakdown?: unknown; largestFolders?: unknown; largestFiles?: unknown };
      if (m.done && m.tree) {
        store.set('lastAnalyzeResult', { tree: m.tree, breakdown: m.breakdown, largestFolders: m.largestFolders, largestFiles: m.largestFiles });
      }
      emit(IPC.STORAGE_ANALYZE_PROGRESS, msg);
    });
    return { scanId };
  }));
  ipcMain.handle(IPC.STORAGE_ANALYZE_CANCEL, wrap('storage:analyzeCancel', (scanId) => {
    const w = activeWorkers.get(String(scanId));
    w?.postMessage('cancel');
    return true;
  }));
  ipcMain.handle(IPC.STORAGE_ANALYZE_RESULT, wrap('storage:analyzeResult', () => storageService.getLastAnalyzeResult()));
  ipcMain.handle(IPC.STORAGE_BREAKDOWN, wrap('storage:breakdown', () => storageService.getBreakdown()));
  ipcMain.handle(IPC.STORAGE_LARGEST_FOLDERS, wrap('storage:largestFolders', () => storageService.getLargestFolders()));
  ipcMain.handle(IPC.STORAGE_HISTORY_30D, wrap('storage:history30d', () => storageService.getHistory30Days()));
  ipcMain.handle(IPC.STORAGE_FORECAST, wrap('storage:forecast', (horizonDays) => storageService.getForecast(Number(horizonDays) || 90)));
  ipcMain.handle(IPC.STORAGE_JUNK_SCAN, wrap('storage:junkScan', () => storageService.scanJunk()));
  ipcMain.handle(IPC.STORAGE_JUNK_CLEAN, wrap('storage:junkClean', (ids, permanent) => storageService.cleanJunk(ids as string[], Boolean(permanent))));
  ipcMain.handle(IPC.STORAGE_DUP_SCAN_START, wrap('storage:dupScanStart', (rootPath, minBytes) => {
    const scanId = `dup-${Date.now()}`;
    spawnTrackedWorker(scanId, 'duplicateWorker', {
      scanId,
      rootPath: String(rootPath || app.getPath('home')),
      minBytes: Number(minBytes) || 1024,
      exclusions: store.get('exclusions') ?? [],
    }, (msg) => emit(IPC.STORAGE_DUP_PROGRESS, msg));
    return { scanId };
  }));
  ipcMain.handle(IPC.STORAGE_DUP_SCAN_CANCEL, wrap('storage:dupScanCancel', (scanId) => {
    const w = activeWorkers.get(String(scanId));
    w?.postMessage('cancel');
    return true;
  }));
  ipcMain.handle(IPC.STORAGE_DEV_CACHES, wrap('storage:devCaches', (rootPath) => storageService.getDevCaches(rootPath ? String(rootPath) : undefined)));
  ipcMain.handle(IPC.STORAGE_RECYCLE_LIST, wrap('storage:recycleList', () => storageService.listRecycleBin()));
  ipcMain.handle(IPC.STORAGE_RECYCLE_EMPTY, wrap('storage:recycleEmpty', () => storageService.emptyRecycleBin()));
  ipcMain.handle(IPC.STORAGE_LEFTOVERS_SCAN, wrap('storage:leftoversScan', () => storageService.scanLeftovers()));
  ipcMain.handle(IPC.STORAGE_LEFTOVERS_CLEAN, wrap('storage:leftoversClean', (ids, backup) => storageService.cleanLeftovers(ids as string[], backup !== false)));

  // Files
  ipcMain.handle(IPC.FILES_QUICK_ACCESS, wrap('files:quickAccess', () => filesService.getQuickAccess()));
  ipcMain.handle(IPC.FILES_RECENT, wrap('files:recent', (limit) => filesService.getRecentFiles(Number(limit) || 20)));
  ipcMain.handle(IPC.FILES_LIST, wrap('files:list', (dir, includeHidden) => filesService.list(String(dir || ''), Boolean(includeHidden))));
  ipcMain.handle(IPC.FILES_MKDIR, wrap('files:mkdir', (parent, name) => filesService.mkdir(String(parent), String(name))));
  ipcMain.handle(IPC.FILES_RENAME, wrap('files:rename', (target, newName) => filesService.rename(String(target), String(newName))));
  ipcMain.handle(IPC.FILES_COPY_START, wrap('files:copyStart', (sources, destDir, verify) => {
    const jobId = `tr-${Date.now()}`;
    spawnTrackedWorker(jobId, 'transferWorker', {
      jobId,
      mode: 'copy',
      sources: sources as string[],
      destinationDir: String(destDir),
      verify: Boolean(verify),
    }, (msg) => emit(IPC.FILES_TRANSFER_PROGRESS, msg));
    return { jobId };
  }));
  ipcMain.handle(IPC.FILES_MOVE_START, wrap('files:moveStart', (sources, destDir, verify) => {
    const jobId = `tr-${Date.now()}`;
    spawnTrackedWorker(jobId, 'transferWorker', {
      jobId,
      mode: 'move',
      sources: sources as string[],
      destinationDir: String(destDir),
      verify: Boolean(verify),
    }, (msg) => emit(IPC.FILES_TRANSFER_PROGRESS, msg));
    return { jobId };
  }));
  ipcMain.handle(IPC.FILES_TRANSFER_CANCEL, wrap('files:transferCancel', (jobId) => {
    activeWorkers.get(String(jobId))?.postMessage('cancel');
    return true;
  }));
  ipcMain.handle(IPC.FILES_TRASH, wrap('files:trash', (paths) => filesService.trash(paths as string[])));
  ipcMain.handle(IPC.FILES_DELETE_PERMANENT, wrap('files:deletePermanent', (paths) => filesService.deletePermanent(paths as string[])));
  ipcMain.handle(IPC.FILES_OPEN, wrap('files:open', (p) => filesService.openPath(String(p))));
  ipcMain.handle(IPC.FILES_REVEAL, wrap('files:reveal', (p) => filesService.revealInExplorer(String(p))));
  ipcMain.handle(IPC.FILES_PICK_FOLDER, wrap('files:pickFolder', (t) => filesService.pickFolder(t ? String(t) : undefined)));
  ipcMain.handle(IPC.FILES_PICK_FILE, wrap('files:pickFile', (t) => filesService.pickFile(t ? String(t) : undefined)));
  ipcMain.handle(IPC.FILES_HASH, wrap('files:hash', (p, algo) => filesService.computeHash(String(p), (algo as 'SHA-256') || 'SHA-256')));
  ipcMain.handle(IPC.FILES_ARCHIVE_TEST, wrap('files:archiveTest', (p) => filesService.testArchive(String(p))));
  ipcMain.handle(IPC.FILES_SEARCH_START, wrap('files:searchStart', (rootPath, query, options) => {
    const scanId = `srch-${Date.now()}`;
    const optsObj = (options ?? {}) as { maxResults?: number; extFilter?: string };
    spawnTrackedWorker(scanId, 'searchWorker', {
      scanId,
      rootPath: String(rootPath || app.getPath('home')),
      query: String(query || ''),
      extFilter: optsObj.extFilter,
      maxResults: optsObj.maxResults ?? 2000,
      exclusions: store.get('exclusions') ?? [],
    }, (msg) => emit(IPC.FILES_SEARCH_RESULT, msg));
    return { scanId };
  }));
  ipcMain.handle(IPC.FILES_SEARCH_CANCEL, wrap('files:searchCancel', (scanId) => {
    activeWorkers.get(String(scanId))?.postMessage('cancel');
    return true;
  }));
  ipcMain.handle(IPC.FILES_SAVED_SEARCHES_GET, wrap('files:savedSearchesGet', () => store.get('savedSearches') ?? []));
  ipcMain.handle(IPC.FILES_SAVED_SEARCHES_SAVE, wrap('files:savedSearchesSave', (items) => { store.set('savedSearches', items as unknown[]); return true; }));
  ipcMain.handle(IPC.FILES_TAGS_GET, wrap('files:tagsGet', () => store.get('tags') ?? []));
  ipcMain.handle(IPC.FILES_COLLECTIONS_GET, wrap('files:collectionsGet', () => store.get('collections') ?? []));
  ipcMain.handle(IPC.FILES_ARRANGE_RULES_GET, wrap('files:arrangeRulesGet', () => store.get('arrangeRules') ?? []));
  ipcMain.handle(IPC.FILES_ARRANGE_RULES_SAVE, wrap('files:arrangeRulesSave', (rules) => { store.set('arrangeRules', rules as never); return true; }));
  ipcMain.handle(IPC.FILES_ARRANGE_PREVIEW, wrap('files:arrangePreview', (rules) => filesService.previewArrange(rules as never)));
  ipcMain.handle(IPC.FILES_ARRANGE_APPLY, wrap('files:arrangeApply', (moves) => filesService.applyArrange(moves as never)));
  ipcMain.handle(IPC.FILES_ARRANGE_UNDO, wrap('files:arrangeUndo', (batchId) => filesService.undoArrange(String(batchId))));
  ipcMain.handle(IPC.FILES_ARRANGE_HISTORY, wrap('files:arrangeHistory', () => store.get('arrangeHistory') ?? []));

  // Downloads
  ipcMain.handle(IPC.DOWNLOADS_LIST, wrap('downloads:list', () => downloadsService.list()));
  ipcMain.handle(IPC.DOWNLOADS_SETTINGS_GET, wrap('downloads:settingsGet', () => downloadsService.getSettings()));
  ipcMain.handle(IPC.DOWNLOADS_SETTINGS_SAVE, wrap('downloads:settingsSave', (s) => downloadsService.saveSettings(s as Record<string, unknown>)));
  ipcMain.handle(IPC.DOWNLOADS_ADD, wrap('downloads:add', (input) => downloadsService.add(input as never)));
  ipcMain.handle(IPC.DOWNLOADS_ACTION, wrap('downloads:action', (id, action, del) => downloadsService.action(String(id), action as never, Boolean(del))));

  // Apps
  ipcMain.handle(IPC.APPS_INSTALLED, wrap('apps:installed', () => appsService.getInstalled()));
  ipcMain.handle(IPC.APPS_UPDATES, wrap('apps:updates', () => appsService.getUpdates()));
  ipcMain.handle(IPC.APPS_UNINSTALL, async (_e, id: string, name: string) => {
    const r = await appsService.uninstall(String(id), String(name));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.APPS_DEBLOAT_LIST, wrap('apps:debloatList', () => appsService.getDebloatList()));
  ipcMain.handle(IPC.APPS_DEBLOAT_REMOVE, wrap('apps:debloatRemove', (pkgs) => appsService.removeDebloat(pkgs as string[])));

  // Network
  ipcMain.handle(IPC.NET_CONNECTIONS, wrap('net:connections', () => networkService.getConnections()));
  ipcMain.handle(IPC.NET_FIREWALL_LIST, wrap('net:firewallList', () => networkService.getFirewallRules()));
  ipcMain.handle(IPC.NET_FIREWALL_TOGGLE, async (_e, name: string, enabled: boolean) => {
    const r = await networkService.toggleFirewallRule(String(name), Boolean(enabled));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.NET_FIREWALL_ADD, async (_e, rule: never) => {
    const r = await networkService.addFirewallRule(rule);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.NET_USAGE, wrap('net:usage', () => networkService.getUsage()));
  ipcMain.handle(IPC.NET_DATA_LIMIT_GET, wrap('net:dataLimitGet', () => networkService.getDataLimit()));
  ipcMain.handle(IPC.NET_DATA_LIMIT_SAVE, wrap('net:dataLimitSave', (cfg) => networkService.saveDataLimit(cfg as never)));
  ipcMain.handle(IPC.NET_DATA_LIMIT_RESET, wrap('net:dataLimitReset', () => networkService.resetDataLimit()));
  ipcMain.handle(IPC.NET_SPEED_TEST, wrap('net:speedTest', () => networkService.runSpeedTest()));
  ipcMain.handle(IPC.NET_UPTIME, wrap('net:uptime', () => networkService.getUptime()));
  ipcMain.handle(IPC.NET_PING_ONCE, wrap('net:pingOnce', (host) => networkService.pingOnce(host ? String(host) : undefined)));
  ipcMain.handle(IPC.NET_TELEMETRY_LIST, wrap('net:telemetryList', () => networkService.getTelemetryList()));

  // Security
  ipcMain.handle(IPC.SEC_STARTUP_AUDIT, wrap('sec:startupAudit', () => securityService.getStartupAudit()));
  ipcMain.handle(IPC.SEC_PERMISSIONS, wrap('sec:permissions', () => securityService.getPermissions()));
  ipcMain.handle(IPC.SEC_USB_LIST, wrap('sec:usbList', () => securityService.getUsbDevices()));
  ipcMain.handle(IPC.SEC_USB_EJECT, async (_e, devicePath: string) => {
    const r = await securityService.ejectUsb(String(devicePath));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.SEC_VAULTS_LIST, wrap('sec:vaultsList', () => securityService.getVaults()));
  ipcMain.handle(IPC.SEC_VAULT_CREATE, wrap('sec:vaultCreate', (name, folder, pw) => securityService.createVault(String(name), String(folder), String(pw))));
  ipcMain.handle(IPC.SEC_VAULT_LOCK, wrap('sec:vaultLock', (id, pw) => securityService.toggleVaultLock(String(id), String(pw))));
  ipcMain.handle(IPC.SEC_INTEGRITY_CHECK, wrap('sec:integrityCheck', (fp, algo, exp) => securityService.checkIntegrity(String(fp), (algo as 'SHA-256') || 'SHA-256', exp ? String(exp) : undefined)));
  ipcMain.handle(IPC.SEC_INTEGRITY_HISTORY, wrap('sec:integrityHistory', () => securityService.getIntegrityHistory()));

  // Automation
  ipcMain.handle(IPC.AUTO_RULES_GET, wrap('auto:rulesGet', () => automationService.getRules()));
  ipcMain.handle(IPC.AUTO_RULES_SAVE, wrap('auto:rulesSave', (r) => automationService.saveRules(r as unknown[])));
  ipcMain.handle(IPC.AUTO_MAINTENANCE_GET, wrap('auto:maintenanceGet', () => automationService.getMaintenance()));
  ipcMain.handle(IPC.AUTO_MAINTENANCE_SAVE, wrap('auto:maintenanceSave', (cfg) => automationService.saveMaintenance(cfg as never)));
  ipcMain.handle(IPC.AUTO_MAINTENANCE_RUN, wrap('auto:maintenanceRun', () => automationService.runMaintenanceNow()));
  ipcMain.handle(IPC.AUTO_PROFILES_GET, wrap('auto:profilesGet', () => automationService.getProfiles()));
  ipcMain.handle(IPC.AUTO_PROFILE_ACTIVATE, async (_e, id: string) => {
    const r = await automationService.activateProfile(String(id));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  ipcMain.handle(IPC.AUTO_ALERTS_GET, wrap('auto:alertsGet', () => automationService.getAlertThresholds()));
  ipcMain.handle(IPC.AUTO_ALERTS_SAVE, wrap('auto:alertsSave', (r) => automationService.saveAlertThresholds(r as unknown[])));
  ipcMain.handle(IPC.AUTO_ALERTS_LIST, wrap('auto:alertsList', () => automationService.getAlerts()));

  // Reports
  ipcMain.handle(IPC.REPORTS_ACTIONS_LIST, wrap('reports:actionsList', () => reportsService.getActionLog()));
  ipcMain.handle(IPC.REPORTS_ACTIONS_ADD, wrap('reports:actionsAdd', (entry) => reportsService.appendActionLog(entry as Record<string, unknown>)));
  ipcMain.handle(IPC.REPORTS_ACTIONS_UNDO, wrap('reports:actionsUndo', (id) => reportsService.undoAction(String(id))));
  ipcMain.handle(IPC.REPORTS_EXPORT, wrap('reports:export', (fmt) => reportsService.exportReport((fmt as 'json') || 'json')));

  // Widgets
  ipcMain.handle(IPC.WIDGETS_SNAPSHOT, wrap('widgets:snapshot', () => widgetsService.getSnapshot()));
  ipcMain.handle(IPC.WIDGETS_LAYOUT_GET, wrap('widgets:layoutGet', () => widgetsService.getLayout()));
  ipcMain.handle(IPC.WIDGETS_LAYOUT_SAVE, wrap('widgets:layoutSave', (l) => widgetsService.saveLayout(l as { placed: unknown[]; global: unknown })));

  // Settings
  ipcMain.handle(IPC.SETTINGS_GET, wrap('settings:get', () => getAllSettings()));
  ipcMain.handle(IPC.SETTINGS_SET, wrap('settings:set', (key, value) => {
    setSetting(String(key), value);
    opts.onSettingsChanged(String(key), value);
    return true;
  }));
  ipcMain.handle(IPC.SETTINGS_RESET, wrap('settings:reset', () => {
    resetSettings();
    return true;
  }));
}
