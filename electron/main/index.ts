import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, Menu, Tray, nativeImage, nativeTheme } from 'electron';
import { IPC } from '../shared/ipcChannels';
import { getRegistryStatus, registerIpcHandlers } from './ipc/registerHandlers';
import { runSmokeTest } from './ipc/smokeTest';
import { getAllSettings } from './services/storeService';
import { metricsService } from './services/metricsService';
import { automationService } from './services/automationService';
import { getLogFilePath, initLogger, logger } from './utils/logger';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const isSmokeMode = process.argv.includes('--smoke');

process.on('uncaughtException', (err) => {
  logger.error('main:uncaughtException', err.stack || err.message || String(err));
});

process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.stack || reason.message : String(reason);
  logger.error('main:unhandledRejection', msg);
});

function applySettingSideEffect(key: string, value: unknown): void {
  try {
    if (key === 'theme') {
      const mode = value === 'dark' || value === 'light' ? value : 'system';
      nativeTheme.themeSource = mode;
    } else if (key === 'launchAtStartup') {
      app.setLoginItemSettings({ openAtLogin: Boolean(value) });
    } else if (key === 'metricsIntervalMs') {
      metricsService.setIntervalMs(Number(value) || 1000);
    }
  } catch (e) {
    logger.warn('settings', `Side effect failed for "${key}": ${e instanceof Error ? e.message : String(e)}`);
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
      if (mainWindow && !mainWindow.isDestroyed()) {
        try {
          mainWindow.webContents.send(IPC.METRICS_UPDATE, snapshot);
        } catch (e) {
          logger.warn('metrics', `Failed to push snapshot: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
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
    if (!isQuitting && settings.keepInTray) {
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
    if (initialSettings.keepInTray) createTray();

    registerIpcHandlers({
      getMainWindow: () => mainWindow,
      onSettingsChanged: applySettingSideEffect,
      preloadPath,
      distIndexPath,
    });

    const reg = getRegistryStatus();
    logger.info(
      'ipc',
      `Registered ${reg.registeredChannels.length} IPC handlers (${reg.failedRegistrations.length} failed)`,
    );

    mainWindow = createMainWindow();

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
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
