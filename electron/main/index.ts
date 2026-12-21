import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, Menu, screen, Tray, nativeImage, nativeTheme } from 'electron';
import { IPC } from '../shared/ipcChannels';
import type { WidgetWindowConfig } from '../shared/apiContract';
import { getRegistryStatus, registerIpcHandlers } from './ipc/registerHandlers';
import { runSmokeTest } from './ipc/smokeTest';
import { getAllSettings } from './services/storeService';
import { widgetsService } from './services/widgetsService';
import { metricsService } from './services/metricsService';
import { automationService } from './services/automationService';
import { getLogFilePath, initLogger, logger } from './utils/logger';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const widgetWindows = new Map<string, BrowserWindow>();

const WIDGET_DIMS: Record<WidgetWindowConfig['size'], { width: number; height: number }> = {
  Small: { width: 208, height: 120 },
  Medium: { width: 296, height: 152 },
  Large: { width: 368, height: 210 },
};

const isSmokeMode = process.argv.includes('--smoke');

process.on('uncaughtException', (err) => {
  logger.error('main:uncaughtException', err.stack || err.message || String(err));
});

process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.stack || reason.message : String(reason);
  logger.error('main:unhandledRejection', msg);
});

function shouldKeepInTray(settings: Record<string, unknown>): boolean {
  if (typeof settings.minimizeToTray === 'boolean') return settings.minimizeToTray;
  return Boolean(settings.keepInTray);
}

function applySettingSideEffect(key: string, value: unknown): void {
  try {
    if (key === 'theme') {
      const mode = value === 'dark' || value === 'light' ? value : 'system';
      nativeTheme.themeSource = mode;
    } else if (key === 'launchAtStartup' || key === 'startWithWindows') {
      app.setLoginItemSettings({ openAtLogin: Boolean(value) });
    } else if (key === 'keepInTray' || key === 'minimizeToTray') {
      if (value) createTray();
    } else if (key === 'metricsIntervalMs') {
      metricsService.setIntervalMs(Number(value) || 1000);
    }
  } catch (e) {
    logger.warn('settings', `Side effect failed for "${key}": ${e instanceof Error ? e.message : String(e)}`);
  }
}

function broadcastToWindows(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.webContents.send(channel, payload);
    } catch (e) {
      logger.warn('ipc', `Failed to send "${channel}" to mainWindow: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  for (const [id, win] of widgetWindows.entries()) {
    if (win.isDestroyed()) {
      widgetWindows.delete(id);
      continue;
    }
    try {
      win.webContents.send(channel, payload);
    } catch (e) {
      logger.warn('widgets', `Failed to send "${channel}" to widget ${id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

function openWidgetWindow(cfg: WidgetWindowConfig): WidgetWindowConfig {
  const existing = widgetWindows.get(cfg.id);
  const dims = WIDGET_DIMS[cfg.size] ?? WIDGET_DIMS.Medium;
  const winW = dims.width + 16;
  const winH = dims.height + 16;

  if (existing && !existing.isDestroyed()) {
    existing.setSize(winW, winH);
    existing.setAlwaysOnTop(Boolean(cfg.alwaysOnTop), 'floating');
    if (typeof cfg.opacity === 'number') {
      existing.setOpacity(Math.max(0.25, Math.min(1, cfg.opacity / 100)));
    }
    if (typeof cfg.clickThrough === 'boolean') {
      existing.setIgnoreMouseEvents(cfg.clickThrough, { forward: true });
    }
    existing.showInactive();
    return cfg;
  }

  const preloadPath = path.join(__dirname, 'preload.js');
  const distIndexPath = path.join(__dirname, '..', 'dist', 'index.html');
  const area = screen.getPrimaryDisplay().workArea;
  const offsetIndex = widgetWindows.size % 6;
  const defaultX = area.x + area.width - winW - 24;
  const defaultY = area.y + 24 + offsetIndex * 40;
  const posX = typeof cfg.x === 'number' && Number.isFinite(cfg.x) && cfg.x >= area.x && cfg.x < area.x + area.width - 40
    ? Math.round(cfg.x)
    : Math.round(defaultX);
  const posY = typeof cfg.y === 'number' && Number.isFinite(cfg.y) && cfg.y >= area.y && cfg.y < area.y + area.height - 40
    ? Math.round(cfg.y)
    : Math.round(defaultY);

  const win = new BrowserWindow({
    width: winW,
    height: winH,
    x: posX,
    y: posY,
    frame: false,
    transparent: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    alwaysOnTop: Boolean(cfg.alwaysOnTop),
    show: false,
    title: `DiskPilot Widget - ${cfg.widgetId}`,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (typeof cfg.opacity === 'number') {
    win.setOpacity(Math.max(0.25, Math.min(1, cfg.opacity / 100)));
  }
  if (cfg.clickThrough) {
    win.setIgnoreMouseEvents(true, { forward: true });
  }

  const hashPath = `/widget/${encodeURIComponent(cfg.widgetId)}?size=${encodeURIComponent(cfg.size)}&placedId=${encodeURIComponent(cfg.id)}`;
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void win.loadURL(`${devUrl.replace(/\/$/, '')}/#${hashPath}`);
  } else {
    void win.loadFile(distIndexPath, { hash: hashPath }).catch((err) => {
      logger.error('widgets:loadFile', err instanceof Error ? err.message : String(err));
    });
  }

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) win.showInactive();
  });

  win.webContents.on('did-finish-load', () => {
    void metricsService.sampleNow().then((snapshot) => {
      if (!win.isDestroyed()) {
        try {
          win.webContents.send(IPC.METRICS_UPDATE, snapshot);
        } catch {
          // ignore
        }
      }
    });
  });

  win.on('closed', () => {
    widgetWindows.delete(cfg.id);
  });

  widgetWindows.set(cfg.id, win);
  logger.info('widgets', `Opened widget window id=${cfg.id} widget=${cfg.widgetId} size=${cfg.size}`);
  return { ...cfg, x: posX, y: posY };
}

function closeWidgetWindow(id: string): boolean {
  const win = widgetWindows.get(id);
  if (!win) return false;
  widgetWindows.delete(id);
  if (!win.isDestroyed()) win.close();
  logger.info('widgets', `Closed widget window id=${id}`);
  return true;
}

function updateWidgetWindow(id: string, changes: Partial<WidgetWindowConfig>): boolean {
  const win = widgetWindows.get(id);
  if (!win || win.isDestroyed()) return false;
  if (changes.size && WIDGET_DIMS[changes.size]) {
    const dims = WIDGET_DIMS[changes.size];
    win.setSize(dims.width + 16, dims.height + 16);
  }
  if (typeof changes.x === 'number' && typeof changes.y === 'number') {
    win.setPosition(Math.round(changes.x), Math.round(changes.y));
  }
  if (typeof changes.alwaysOnTop === 'boolean') {
    win.setAlwaysOnTop(changes.alwaysOnTop, 'floating');
  }
  if (typeof changes.opacity === 'number') {
    win.setOpacity(Math.max(0.25, Math.min(1, changes.opacity / 100)));
  }
  if (typeof changes.clickThrough === 'boolean') {
    win.setIgnoreMouseEvents(changes.clickThrough, { forward: true });
  }
  return true;
}

function listOpenWidgetWindows(): string[] {
  return [...widgetWindows.keys()].filter((id) => {
    const w = widgetWindows.get(id);
    return Boolean(w && !w.isDestroyed());
  });
}

function closeAllWidgetWindows(): void {
  for (const [id, win] of widgetWindows.entries()) {
    widgetWindows.delete(id);
    if (!win.isDestroyed()) win.destroy();
  }
}

function restorePinnedWidgets(): void {
  try {
    const layout = widgetsService.getLayout() as { placed?: WidgetWindowConfig[] } | null;
    if (!layout || !Array.isArray(layout.placed)) return;
    for (const cfg of layout.placed) {
      if (cfg && cfg.id && cfg.widgetId) {
        openWidgetWindow(cfg);
      }
    }
  } catch (e) {
    logger.warn('widgets', `Restore pinned widgets failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function resolveBuildAsset(filename: string): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'build', filename);
  }
  return path.join(__dirname, '..', 'build', filename);
}

function createTray(): void {
  if (tray) return;
  try {
    const iconPath = resolveBuildAsset('tray.png');
    const icon = nativeImage.createFromPath(iconPath);
    tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
    tray.setToolTip('DiskPilot');
    tray.setContextMenu(
      Menu.buildFromTemplate([
        {
          label: 'Open DiskPilot',
          click: () => {
            mainWindow?.show();
            mainWindow?.focus();
          },
        },
        {
          label: 'Toggle DevTools',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.toggleDevTools();
            }
          },
        },
        { type: 'separator' },
        {
          label: 'Quit DiskPilot',
          click: () => {
            isQuitting = true;
            app.quit();
          },
        },
      ]),
    );
    tray.on('double-click', () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
  } catch (e) {
    logger.warn('tray', `Tray setup skipped: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function startMetricsPush(): void {
  const initialSettings = getAllSettings();
  metricsService.start(
    (snapshot) => {
      broadcastToWindows(IPC.METRICS_UPDATE, snapshot);
    },
    Number(initialSettings.metricsIntervalMs) || 1000,
    (snapshot) => automationService.evaluateMetrics(snapshot),
  );
}

function createMainWindow(): BrowserWindow {
  const preloadPath = path.join(__dirname, 'preload.js');
  const distIndexPath = path.join(__dirname, '..', 'dist', 'index.html');

  logger.info(
    'window',
    `Paths: __dirname=${__dirname} | preload=${preloadPath} (exists=${fs.existsSync(preloadPath)}) | distIndex=${distIndexPath} (exists=${fs.existsSync(distIndexPath)}) | isPackaged=${app.isPackaged}`,
  );

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'DiskPilot',
    icon: resolveBuildAsset('icon.png'),
    backgroundColor: '#111214',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // WebContents diagnostic listeners -> main.log
  win.webContents.on('preload-error', (_event, failedPreloadPath, error) => {
    logger.error(
      'renderer:preload-error',
      `${failedPreloadPath}: ${error?.stack || error?.message || String(error)}`,
    );
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    logger.error(
      'renderer:did-fail-load',
      `code=${errorCode} desc="${errorDescription}" url="${validatedURL}"`,
    );
  });

  win.webContents.on('render-process-gone', (_event, details) => {
    logger.error(
      'renderer:gone',
      `reason=${details.reason} exitCode=${details.exitCode}`,
    );
  });

  win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level >= 2) {
      const levelName = level >= 3 ? 'error' : 'warn';
      logger[levelName]('renderer:console', `${message} (${sourceId}:${line})`);
    }
  });

  win.webContents.on('did-finish-load', () => {
    logger.info('window', `did-finish-load: ${win.webContents.getURL()}`);
    // Ensure metrics push is running and immediately send a fresh sample after the renderer finishes loading
    startMetricsPush();
    void metricsService.sampleNow().then((snapshot) => {
      if (!win.isDestroyed()) {
        try {
          win.webContents.send(IPC.METRICS_UPDATE, snapshot);
        } catch (e) {
          logger.warn('metrics', `Initial push failed: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    });
  });

  // Allow DevTools in packaged builds via Ctrl+Shift+I (or F12)
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const isToggleDevTools =
      input.key === 'F12' ||
      ((input.control || input.meta) && input.shift && input.key.toLowerCase() === 'i');
    if (isToggleDevTools) {
      event.preventDefault();
      if (win.webContents.isDevToolsOpened()) {
        win.webContents.closeDevTools();
      } else {
        win.webContents.openDevTools({ mode: 'detach' });
      }
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    logger.info('window', `Loading dev URL: ${devUrl}`);
    void win.loadURL(devUrl);
  } else {
    logger.info('window', `Loading file: ${distIndexPath}`);
    void win.loadFile(distIndexPath).catch((err) => {
      logger.error('window:loadFile', err instanceof Error ? err.stack || err.message : String(err));
    });
  }

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('close', (ev) => {
    const settings = getAllSettings();
    if (!isQuitting && shouldKeepInTray(settings)) {
      ev.preventDefault();
      win.hide();
      createTray();
    }
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  return win;
}

app.whenReady().then(async () => {
  initLogger(app.getPath('userData'));
  logger.info(
    'main',
    `DiskPilot v${app.getVersion()} starting (${process.platform}/${process.arch}, packaged=${app.isPackaged}, log=${getLogFilePath() ?? 'none'})`,
  );

  try {
    if (isSmokeMode) {
      const code = await runSmokeTest();
      app.exit(code);
      return;
    }

    const preloadPath = path.join(__dirname, 'preload.js');
    const distIndexPath = path.join(__dirname, '..', 'dist', 'index.html');

    const initialSettings = getAllSettings();
    applySettingSideEffect('theme', initialSettings.theme);
    if (shouldKeepInTray(initialSettings)) createTray();

    registerIpcHandlers({
      getMainWindow: () => mainWindow,
      onSettingsChanged: applySettingSideEffect,
      preloadPath,
      distIndexPath,
      openWidgetWindow,
      closeWidgetWindow,
      updateWidgetWindow,
      listOpenWidgetWindows,
    });

    const reg = getRegistryStatus();
    logger.info(
      'ipc',
      `Registered ${reg.registeredChannels.length} IPC handlers (${reg.failedRegistrations.length} failed)`,
    );

    mainWindow = createMainWindow();
    restorePinnedWidgets();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow();
      } else {
        mainWindow?.show();
      }
    });
  } catch (err) {
    logger.error('main:startup', err instanceof Error ? err.stack || err.message : String(err));
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  metricsService.stop();
  closeAllWidgetWindows();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
