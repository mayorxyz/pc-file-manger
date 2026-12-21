import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { app, ipcMain, shell, type BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import type { ApiResult, DiagnosticsReport, HandlerPingResult, WidgetWindowConfig } from '../../shared/apiContract';
import { isProcessElevated, requestElevatedRelaunch } from '../utils/admin';
import { getLastError, getLogDir, getLogFilePath, logger } from '../utils/logger';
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
  preloadPath?: string;
  distIndexPath?: string;
  openWidgetWindow?: (cfg: WidgetWindowConfig) => WidgetWindowConfig;
  closeWidgetWindow?: (id: string) => boolean;
  updateWidgetWindow?: (id: string, changes: Partial<WidgetWindowConfig>) => boolean;
  listOpenWidgetWindows?: () => string[];
}

const registeredChannels: string[] = [];
const failedRegistrations: { channel: string; error: string }[] = [];
let preloadLoadedState = false;
let preloadLoadedAtState: string | null = null;
let preloadListenerAttached = false;

export function markPreloadLoaded(loadedAt?: string): void {
  preloadLoadedState = true;
  preloadLoadedAtState = loadedAt ?? new Date().toISOString();
}

export function getRegistryStatus() {
  return {
    registeredChannels: [...registeredChannels],
    failedRegistrations: [...failedRegistrations],
    preloadLoaded: preloadLoadedState,
    preloadLoadedAt: preloadLoadedAtState,
  };
}

function safeHandle(
  channel: string,
  listener: (event: Electron.IpcMainInvokeEvent, ...args: any[]) => unknown,
): void {
  try {
    ipcMain.removeHandler(channel);
  } catch {
    // ignore if not previously registered
  }
  try {
    ipcMain.handle(channel, listener);
    if (!registeredChannels.includes(channel)) {
      registeredChannels.push(channel);
    }
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    failedRegistrations.push({ channel, error });
    logger.error('ipc:register', `Failed to register "${channel}": ${error}`);
  }
}

async function pingService(channel: string, fn: () => Promise<unknown> | unknown): Promise<HandlerPingResult> {
  const start = Date.now();
  try {
    const res = await fn();
    const summary = Array.isArray(res)
      ? `${res.length} items`
      : res && typeof res === 'object'
        ? Object.keys(res as Record<string, unknown>).slice(0, 5).join(', ')
        : String(res);
    return { channel, ok: true, ms: Date.now() - start, summary };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    logger.error(`diag:${channel}`, error);
    return { channel, ok: false, ms: Date.now() - start, error };
  }
}

async function runHandlerPings(): Promise<HandlerPingResult[]> {
  const checks: [string, () => Promise<unknown> | unknown][] = [
    [IPC.APP_SMOKE_PING, () => ({ ok: true, timestamp: new Date().toISOString() })],
    [IPC.METRICS_GET_LATEST, () => metricsService.getLatest()],
    [IPC.SYSTEM_OVERVIEW, () => systemService.getOverview()],
    [IPC.SYSTEM_BIOS, () => systemService.getBios()],
    [IPC.SYSTEM_MEMORY_SLOTS, () => systemService.getMemorySlots()],
    [IPC.SYSTEM_BATTERY, () => systemService.getBatteryInfo()],
    [IPC.SYSTEM_DISPLAYS, () => systemService.getDisplays()],
    [IPC.SYSTEM_WIN11_CHECKS, () => systemService.getWin11Checks()],
    [IPC.THERMAL_SNAPSHOT, () => thermalService.getSnapshot()],
    [IPC.PERF_PROCESSES, () => processService.getProcesses()],
    [IPC.PERF_HARDWARE_SPECS, () => processService.getHardwareSpecs()],
    [IPC.PERF_STARTUP, () => processService.getStartup()],
    [IPC.PERF_SERVICES, () => processService.getServices()],
    [IPC.STORAGE_DRIVES, () => storageService.getDrives()],
    [IPC.STORAGE_FORECAST, () => storageService.getForecast(90)],
    [IPC.STORAGE_JUNK_SCAN, () => storageService.scanJunk()],
    [IPC.STORAGE_RECYCLE_LIST, () => storageService.listRecycleBin()],
    [IPC.FILES_QUICK_ACCESS, () => filesService.getQuickAccess()],
    [IPC.FILES_RECENT, () => filesService.getRecentFiles(5)],
    [IPC.FILES_LIST, () => filesService.list(app.getPath('home'))],
    [IPC.NET_CONNECTIONS, () => networkService.getConnections()],
    [IPC.NET_USAGE, () => networkService.getUsage()],
    [IPC.SEC_USB_LIST, () => securityService.getUsbDevices()],
    [IPC.APPS_INSTALLED, () => appsService.getInstalled()],
    [IPC.AUTO_PROFILES_GET, () => automationService.getProfiles()],
    [IPC.WIDGETS_SNAPSHOT, () => widgetsService.getSnapshot()],
    [IPC.SETTINGS_GET, () => getAllSettings()],
  ];
  return Promise.all(checks.map(([channel, fn]) => pingService(channel, fn)));
}

export function registerIpcHandlers(opts: HandlerRegistryOptions): void {
  registeredChannels.length = 0;
  failedRegistrations.length = 0;

  if (!preloadListenerAttached) {
    preloadListenerAttached = true;
    ipcMain.on(IPC.PRELOAD_READY, (_event, payload: { loadedAt?: string; platform?: string } | undefined) => {
      markPreloadLoaded(payload?.loadedAt);
      logger.info('preload', `Preload ready beacon received (platform=${payload?.platform ?? 'unknown'})`);
    });
  }

  const emit = (channel: string, payload: unknown) => {
    const win = opts.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  };

  downloadsService.setListener((items) => emit(IPC.DOWNLOADS_UPDATE, items));

  // App / Meta
  safeHandle(IPC.APP_INFO, wrap('app:info', async () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    userDataPath: app.getPath('userData'),
    isElevated: await isProcessElevated(),
  })));
  safeHandle(IPC.APP_LOG_LIST, wrap('app:logs', () => logger.list()));
  safeHandle(IPC.APP_IS_ELEVATED, wrap('app:isElevated', () => isProcessElevated()));
  safeHandle(IPC.APP_REQUEST_ELEVATION, async () => {
    const res = await requestElevatedRelaunch();
    return res.ok ? { ok: true, data: true } : { ok: false, error: res.error };
  });
  safeHandle(IPC.APP_SMOKE_PING, wrap('app:smokePing', () => ({ ok: true as const, timestamp: new Date().toISOString() })));
  safeHandle(IPC.APP_DIAGNOSTICS, wrap('app:diagnostics', async (): Promise<DiagnosticsReport> => {
    const preloadPath = opts.preloadPath ?? path.join(__dirname, 'preload.js');
    const distIndexPath = opts.distIndexPath ?? path.join(__dirname, '..', 'dist', 'index.html');
    const handlers = await runHandlerPings();
    return {
      appName: app.getName(),
      appVersion: app.getVersion(),
      isPackaged: app.isPackaged,
      platform: process.platform,
      arch: process.arch,
      electronVersion: process.versions.electron || 'unknown',
      nodeVersion: process.versions.node || 'unknown',
      preloadPath,
      preloadExists: fs.existsSync(preloadPath),
      preloadLoaded: preloadLoadedState,
      preloadLoadedAt: preloadLoadedAtState,
      distIndexPath,
      distIndexExists: fs.existsSync(distIndexPath),
      logFilePath: getLogFilePath(),
      logDir: getLogDir(),
      userDataPath: app.getPath('userData'),
      registeredCount: registeredChannels.length,
      failedRegistrations: [...failedRegistrations],
      lastError: getLastError(),
      handlers,
    };
  }));
  safeHandle(IPC.APP_OPEN_LOG_FOLDER, wrap('app:openLogFolder', async () => {
    const dir = getLogDir() ?? path.join(app.getPath('userData'), 'logs');
    fs.mkdirSync(dir, { recursive: true });
    const err = await shell.openPath(dir);
    if (err) throw new Error(err);
    return true;
  }));
  safeHandle(IPC.APP_TOGGLE_DEVTOOLS, wrap('app:toggleDevTools', () => {
    const win = opts.getMainWindow();
    if (!win || win.isDestroyed()) throw new Error('Main window unavailable');
    if (win.webContents.isDevToolsOpened()) {
      win.webContents.closeDevTools();
    } else {
      win.webContents.openDevTools({ mode: 'detach' });
    }
    return true;
  }));

  // Metrics
  safeHandle(IPC.METRICS_GET_LATEST, wrap('metrics:getLatest', () => metricsService.getLatest()));
  safeHandle(IPC.METRICS_SET_INTERVAL, wrap('metrics:setInterval', (ms) => {
    const applied = metricsService.setIntervalMs(Number(ms) || 1000);
    setSetting('metricsIntervalMs', applied);
    return applied;
  }));

  // System
  safeHandle(IPC.SYSTEM_OVERVIEW, wrap('system:overview', () => systemService.getOverview()));
  safeHandle(IPC.SYSTEM_BIOS, wrap('system:bios', () => systemService.getBios()));
  safeHandle(IPC.SYSTEM_MEMORY_SLOTS, wrap('system:memorySlots', () => systemService.getMemorySlots()));
  safeHandle(IPC.SYSTEM_BATTERY, wrap('system:battery', () => systemService.getBatteryInfo()));
  safeHandle(IPC.SYSTEM_DISPLAYS, wrap('system:displays', () => systemService.getDisplays()));
  safeHandle(IPC.SYSTEM_HARDWARE_LOG, wrap('system:hardwareLog', () => systemService.getHardwareLog()));
  safeHandle(IPC.SYSTEM_UPGRADE_ITEMS, wrap('system:upgradeItems', () => systemService.getUpgradeItems()));
  safeHandle(IPC.SYSTEM_WIN11_CHECKS, wrap('system:win11Checks', () => systemService.getWin11Checks()));
  safeHandle(IPC.SYSTEM_REBOOT_FIRMWARE, async () => {
    const r = await systemService.rebootToFirmware();
    return r.ok ? { ok: true, data: { scheduled: true } } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });

  // Thermal
  safeHandle(IPC.THERMAL_SNAPSHOT, wrap('thermal:snapshot', () => thermalService.getSnapshot()));

  // Performance / Processes
  safeHandle(IPC.PERF_PROCESSES, wrap('perf:processes', () => processService.getProcesses()));
  safeHandle(IPC.PERF_PROCESS_KILL, async (_e, pid: number) => {
    const r = await processService.killProcess(Number(pid));
    return r.ok ? { ok: true, data: { killed: true } } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.PERF_HARDWARE_SPECS, wrap('perf:hardwareSpecs', () => processService.getHardwareSpecs()));
  safeHandle(IPC.PERF_APP_HISTORY, wrap('perf:appHistory', () => processService.getAppHistory()));
  safeHandle(IPC.PERF_SCREEN_TIME, wrap('perf:screenTime', () => processService.getScreenTime()));
  safeHandle(IPC.PERF_STARTUP, wrap('perf:startup', () => processService.getStartup()));
  safeHandle(IPC.PERF_STARTUP_TOGGLE, async (_e, id: string, enabled: boolean) => {
    const r = await processService.toggleStartup(String(id), Boolean(enabled));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.PERF_USERS, wrap('perf:users', () => processService.getUsers()));
  safeHandle(IPC.PERF_USER_DISCONNECT, async (_e, sid: number) => {
    const r = await processService.disconnectUser(Number(sid));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.PERF_SERVICES, wrap('perf:services', () => processService.getServices()));
  safeHandle(IPC.PERF_SERVICE_ACTION, async (_e, name: string, action: 'start' | 'stop' | 'restart') => {
    const r = await processService.serviceAction(String(name), action);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.PERF_SERVICE_STARTUP, async (_e, name: string, startupType: 'Automatic' | 'Manual' | 'Disabled') => {
    const r = await processService.setServiceStartup(String(name), startupType);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });

  // Storage
  safeHandle(IPC.STORAGE_DRIVES, wrap('storage:drives', () => storageService.getDrives()));
  safeHandle(IPC.STORAGE_ANALYZE_START, wrap('storage:analyzeStart', (rootPath) => {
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
  safeHandle(IPC.STORAGE_ANALYZE_CANCEL, wrap('storage:analyzeCancel', (scanId) => {
    const w = activeWorkers.get(String(scanId));
    w?.postMessage('cancel');
    return true;
  }));
  safeHandle(IPC.STORAGE_ANALYZE_RESULT, wrap('storage:analyzeResult', () => storageService.getLastAnalyzeResult()));
  safeHandle(IPC.STORAGE_BREAKDOWN, wrap('storage:breakdown', () => storageService.getBreakdown()));
  safeHandle(IPC.STORAGE_LARGEST_FOLDERS, wrap('storage:largestFolders', () => storageService.getLargestFolders()));
  safeHandle(IPC.STORAGE_HISTORY_30D, wrap('storage:history30d', () => storageService.getHistory30Days()));
  safeHandle(IPC.STORAGE_FORECAST, wrap('storage:forecast', (horizonDays) => storageService.getForecast(Number(horizonDays) || 90)));
  safeHandle(IPC.STORAGE_JUNK_SCAN, wrap('storage:junkScan', () => storageService.scanJunk()));
  safeHandle(IPC.STORAGE_JUNK_CLEAN, wrap('storage:junkClean', (ids, permanent) => storageService.cleanJunk(ids as string[], Boolean(permanent))));
  safeHandle(IPC.STORAGE_DUP_SCAN_START, wrap('storage:dupScanStart', (rootPath, minBytes) => {
    const scanId = `dup-${Date.now()}`;
    spawnTrackedWorker(scanId, 'duplicateWorker', {
      scanId,
      rootPath: String(rootPath || app.getPath('home')),
      minBytes: Number(minBytes) || 1024,
      exclusions: store.get('exclusions') ?? [],
    }, (msg) => emit(IPC.STORAGE_DUP_PROGRESS, msg));
    return { scanId };
  }));
  safeHandle(IPC.STORAGE_DUP_SCAN_CANCEL, wrap('storage:dupScanCancel', (scanId) => {
    const w = activeWorkers.get(String(scanId));
    w?.postMessage('cancel');
    return true;
  }));
  safeHandle(IPC.STORAGE_DEV_CACHES, wrap('storage:devCaches', (rootPath) => storageService.getDevCaches(rootPath ? String(rootPath) : undefined)));
  safeHandle(IPC.STORAGE_RECYCLE_LIST, wrap('storage:recycleList', () => storageService.listRecycleBin()));
  safeHandle(IPC.STORAGE_RECYCLE_EMPTY, wrap('storage:recycleEmpty', () => storageService.emptyRecycleBin()));
  safeHandle(IPC.STORAGE_LEFTOVERS_SCAN, wrap('storage:leftoversScan', () => storageService.scanLeftovers()));
  safeHandle(IPC.STORAGE_LEFTOVERS_CLEAN, wrap('storage:leftoversClean', (ids, backup) => storageService.cleanLeftovers(ids as string[], backup !== false)));

  // Files
  safeHandle(IPC.FILES_QUICK_ACCESS, wrap('files:quickAccess', () => filesService.getQuickAccess()));
  safeHandle(IPC.FILES_RECENT, wrap('files:recent', (limit) => filesService.getRecentFiles(Number(limit) || 20)));
  safeHandle(IPC.FILES_LIST, wrap('files:list', (dir, includeHidden) => filesService.list(String(dir || ''), Boolean(includeHidden))));
  safeHandle(IPC.FILES_MKDIR, wrap('files:mkdir', (parent, name) => filesService.mkdir(String(parent), String(name))));
  safeHandle(IPC.FILES_RENAME, wrap('files:rename', (target, newName) => filesService.rename(String(target), String(newName))));
  safeHandle(IPC.FILES_COPY_START, wrap('files:copyStart', (sources, destDir, verify) => {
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
  safeHandle(IPC.FILES_MOVE_START, wrap('files:moveStart', (sources, destDir, verify) => {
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
  safeHandle(IPC.FILES_TRANSFER_CANCEL, wrap('files:transferCancel', (jobId) => {
    activeWorkers.get(String(jobId))?.postMessage('cancel');
    return true;
  }));
  safeHandle(IPC.FILES_TRANSFER_PAUSE, wrap('files:transferPause', (jobId) => {
    activeWorkers.get(String(jobId))?.postMessage('pause');
    return true;
  }));
  safeHandle(IPC.FILES_TRANSFER_RESUME, wrap('files:transferResume', (jobId) => {
    activeWorkers.get(String(jobId))?.postMessage('resume');
    return true;
  }));
  safeHandle(IPC.FILES_TRASH, wrap('files:trash', (paths) => filesService.trash(paths as string[])));
  safeHandle(IPC.FILES_DELETE_PERMANENT, wrap('files:deletePermanent', (paths) => filesService.deletePermanent(paths as string[])));
  safeHandle(IPC.FILES_OPEN, wrap('files:open', (p) => filesService.openPath(String(p))));
  safeHandle(IPC.FILES_REVEAL, wrap('files:reveal', (p) => filesService.revealInExplorer(String(p))));
  safeHandle(IPC.FILES_PICK_FOLDER, wrap('files:pickFolder', (t) => filesService.pickFolder(t ? String(t) : undefined)));
  safeHandle(IPC.FILES_PICK_FILE, wrap('files:pickFile', (t) => filesService.pickFile(t ? String(t) : undefined)));
  safeHandle(IPC.FILES_PICK_FILES, wrap('files:pickFiles', (t) => filesService.pickFiles(t ? String(t) : undefined)));
  safeHandle(IPC.FILES_HASH, wrap('files:hash', (p, algo) => filesService.computeHash(String(p), (algo as 'SHA-256') || 'SHA-256')));
  safeHandle(IPC.FILES_ARCHIVE_TEST, wrap('files:archiveTest', (p) => filesService.testArchive(String(p))));
  safeHandle(IPC.FILES_SEARCH_START, wrap('files:searchStart', (rootPath, query, options) => {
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
  safeHandle(IPC.FILES_SEARCH_CANCEL, wrap('files:searchCancel', (scanId) => {
    activeWorkers.get(String(scanId))?.postMessage('cancel');
    return true;
  }));
  safeHandle(IPC.FILES_SAVED_SEARCHES_GET, wrap('files:savedSearchesGet', () => store.get('savedSearches') ?? []));
  safeHandle(IPC.FILES_SAVED_SEARCHES_SAVE, wrap('files:savedSearchesSave', (items) => { store.set('savedSearches', items as unknown[]); return true; }));
  safeHandle(IPC.FILES_TAGS_GET, wrap('files:tagsGet', () => store.get('tags') ?? []));
  safeHandle(IPC.FILES_COLLECTIONS_GET, wrap('files:collectionsGet', () => store.get('collections') ?? []));
  safeHandle(IPC.FILES_ARRANGE_RULES_GET, wrap('files:arrangeRulesGet', () => store.get('arrangeRules') ?? []));
  safeHandle(IPC.FILES_ARRANGE_RULES_SAVE, wrap('files:arrangeRulesSave', (rules) => { store.set('arrangeRules', rules as never); return true; }));
  safeHandle(IPC.FILES_ARRANGE_PREVIEW, wrap('files:arrangePreview', (rules) => filesService.previewArrange(rules as never)));
  safeHandle(IPC.FILES_ARRANGE_APPLY, wrap('files:arrangeApply', (moves) => filesService.applyArrange(moves as never)));
  safeHandle(IPC.FILES_ARRANGE_UNDO, wrap('files:arrangeUndo', (batchId) => filesService.undoArrange(String(batchId))));
  safeHandle(IPC.FILES_ARRANGE_HISTORY, wrap('files:arrangeHistory', () => store.get('arrangeHistory') ?? []));

  // Downloads
  safeHandle(IPC.DOWNLOADS_LIST, wrap('downloads:list', () => downloadsService.list()));
  safeHandle(IPC.DOWNLOADS_SETTINGS_GET, wrap('downloads:settingsGet', () => downloadsService.getSettings()));
  safeHandle(IPC.DOWNLOADS_SETTINGS_SAVE, wrap('downloads:settingsSave', (s) => downloadsService.saveSettings(s as Record<string, unknown>)));
  safeHandle(IPC.DOWNLOADS_ADD, wrap('downloads:add', (input) => downloadsService.add(input as never)));
  safeHandle(IPC.DOWNLOADS_ACTION, wrap('downloads:action', (id, action, del) => downloadsService.action(String(id), action as never, Boolean(del))));

  // Apps
  safeHandle(IPC.APPS_INSTALLED, wrap('apps:installed', () => appsService.getInstalled()));
  safeHandle(IPC.APPS_UPDATES, wrap('apps:updates', () => appsService.getUpdates()));
  safeHandle(IPC.APPS_UNINSTALL, async (_e, id: string, name: string) => {
    const r = await appsService.uninstall(String(id), String(name));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.APPS_DEBLOAT_LIST, wrap('apps:debloatList', () => appsService.getDebloatList()));
  safeHandle(IPC.APPS_DEBLOAT_REMOVE, wrap('apps:debloatRemove', (pkgs) => appsService.removeDebloat(pkgs as string[])));

  // Network
  safeHandle(IPC.NET_CONNECTIONS, wrap('net:connections', () => networkService.getConnections()));
  safeHandle(IPC.NET_FIREWALL_LIST, wrap('net:firewallList', () => networkService.getFirewallRules()));
  safeHandle(IPC.NET_FIREWALL_TOGGLE, async (_e, name: string, enabled: boolean) => {
    const r = await networkService.toggleFirewallRule(String(name), Boolean(enabled));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.NET_FIREWALL_ADD, async (_e, rule: never) => {
    const r = await networkService.addFirewallRule(rule);
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.NET_USAGE, wrap('net:usage', () => networkService.getUsage()));
  safeHandle(IPC.NET_DATA_LIMIT_GET, wrap('net:dataLimitGet', () => networkService.getDataLimit()));
  safeHandle(IPC.NET_DATA_LIMIT_SAVE, wrap('net:dataLimitSave', (cfg) => networkService.saveDataLimit(cfg as never)));
  safeHandle(IPC.NET_DATA_LIMIT_RESET, wrap('net:dataLimitReset', () => networkService.resetDataLimit()));
  safeHandle(IPC.NET_SPEED_TEST, wrap('net:speedTest', () => networkService.runSpeedTest()));
  safeHandle(IPC.NET_UPTIME, wrap('net:uptime', () => networkService.getUptime()));
  safeHandle(IPC.NET_PING_ONCE, wrap('net:pingOnce', (host) => networkService.pingOnce(host ? String(host) : undefined)));
  safeHandle(IPC.NET_TELEMETRY_LIST, wrap('net:telemetryList', () => networkService.getTelemetryList()));

  // Security
  safeHandle(IPC.SEC_STARTUP_AUDIT, wrap('sec:startupAudit', () => securityService.getStartupAudit()));
  safeHandle(IPC.SEC_PERMISSIONS, wrap('sec:permissions', () => securityService.getPermissions()));
  safeHandle(IPC.SEC_USB_LIST, wrap('sec:usbList', () => securityService.getUsbDevices()));
  safeHandle(IPC.SEC_USB_EJECT, async (_e, devicePath: string) => {
    const r = await securityService.ejectUsb(String(devicePath));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.SEC_VAULTS_LIST, wrap('sec:vaultsList', () => securityService.getVaults()));
  safeHandle(IPC.SEC_VAULT_CREATE, wrap('sec:vaultCreate', (name, folder, pw) => securityService.createVault(String(name), String(folder), String(pw))));
  safeHandle(IPC.SEC_VAULT_LOCK, wrap('sec:vaultLock', (id, pw) => securityService.toggleVaultLock(String(id), String(pw))));
  safeHandle(IPC.SEC_INTEGRITY_CHECK, wrap('sec:integrityCheck', (fp, algo, exp) => securityService.checkIntegrity(String(fp), (algo as 'SHA-256') || 'SHA-256', exp ? String(exp) : undefined)));
  safeHandle(IPC.SEC_INTEGRITY_HISTORY, wrap('sec:integrityHistory', () => securityService.getIntegrityHistory()));

  // Automation
  safeHandle(IPC.AUTO_RULES_GET, wrap('auto:rulesGet', () => automationService.getRules()));
  safeHandle(IPC.AUTO_RULES_SAVE, wrap('auto:rulesSave', (r) => automationService.saveRules(r as unknown[])));
  safeHandle(IPC.AUTO_MAINTENANCE_GET, wrap('auto:maintenanceGet', () => automationService.getMaintenance()));
  safeHandle(IPC.AUTO_MAINTENANCE_SAVE, wrap('auto:maintenanceSave', (cfg) => automationService.saveMaintenance(cfg as never)));
  safeHandle(IPC.AUTO_MAINTENANCE_RUN, wrap('auto:maintenanceRun', () => automationService.runMaintenanceNow()));
  safeHandle(IPC.AUTO_PROFILES_GET, wrap('auto:profilesGet', () => automationService.getProfiles()));
  safeHandle(IPC.AUTO_PROFILE_ACTIVATE, async (_e, id: string) => {
    const r = await automationService.activateProfile(String(id));
    return r.ok ? { ok: true, data: true } : { ok: false, error: r.error, needsAdmin: r.needsAdmin };
  });
  safeHandle(IPC.AUTO_ALERTS_GET, wrap('auto:alertsGet', () => automationService.getAlertThresholds()));
  safeHandle(IPC.AUTO_ALERTS_SAVE, wrap('auto:alertsSave', (r) => automationService.saveAlertThresholds(r as unknown[])));
  safeHandle(IPC.AUTO_ALERTS_LIST, wrap('auto:alertsList', () => automationService.getAlerts()));

  // Reports
  safeHandle(IPC.REPORTS_ACTIONS_LIST, wrap('reports:actionsList', () => reportsService.getActionLog()));
  safeHandle(IPC.REPORTS_ACTIONS_ADD, wrap('reports:actionsAdd', (entry) => reportsService.appendActionLog(entry as Record<string, unknown>)));
  safeHandle(IPC.REPORTS_ACTIONS_UNDO, wrap('reports:actionsUndo', (id) => reportsService.undoAction(String(id))));
  safeHandle(IPC.REPORTS_EXPORT, wrap('reports:export', (fmt) => reportsService.exportReport((fmt as 'json') || 'json')));

  // Widgets
  safeHandle(IPC.WIDGETS_SNAPSHOT, wrap('widgets:snapshot', () => widgetsService.getSnapshot()));
  safeHandle(IPC.WIDGETS_LAYOUT_GET, wrap('widgets:layoutGet', () => widgetsService.getLayout()));
  safeHandle(IPC.WIDGETS_LAYOUT_SAVE, wrap('widgets:layoutSave', (l) => widgetsService.saveLayout(l as { placed: unknown[]; global: unknown })));
  safeHandle(IPC.WIDGETS_OPEN_WINDOW, wrap('widgets:openWindow', (cfg) => {
    if (!opts.openWidgetWindow) throw new Error('Widget windows unavailable');
    return opts.openWidgetWindow(cfg as WidgetWindowConfig);
  }));
  safeHandle(IPC.WIDGETS_CLOSE_WINDOW, wrap('widgets:closeWindow', (id) => {
    if (!opts.closeWidgetWindow) return false;
    return opts.closeWidgetWindow(String(id));
  }));
  safeHandle(IPC.WIDGETS_UPDATE_WINDOW, wrap('widgets:updateWindow', (id, changes) => {
    if (!opts.updateWidgetWindow) return false;
    return opts.updateWidgetWindow(String(id), (changes ?? {}) as Partial<WidgetWindowConfig>);
  }));
  safeHandle(IPC.WIDGETS_LIST_OPEN_WINDOWS, wrap('widgets:listOpenWindows', () => {
    return opts.listOpenWidgetWindows ? opts.listOpenWidgetWindows() : [];
  }));

  // Settings
  safeHandle(IPC.SETTINGS_GET, wrap('settings:get', () => getAllSettings()));
  safeHandle(IPC.SETTINGS_SET, wrap('settings:set', (key, value) => {
    setSetting(String(key), value);
    opts.onSettingsChanged(String(key), value);
    return true;
  }));
  safeHandle(IPC.SETTINGS_RESET, wrap('settings:reset', () => {
    resetSettings();
    return true;
  }));
}
