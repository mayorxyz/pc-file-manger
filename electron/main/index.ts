import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, Menu, Tray, nativeImage, nativeTheme } from 'electron';
import { IPC } from '../shared/ipcChannels';
import { registerIpcHandlers } from './ipc/registerHandlers';
import { runSmokeTest } from './ipc/smokeTest';
import { getAllSettings } from './services/storeService';
import { metricsService } from './services/metricsService';
import { automationService } from './services/automationService';
import { initLogger, logger } from './utils/logger';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const isSmokeMode = process.argv.includes('--smoke');

function applySettingSideEffect(key: string, value: unknown): void {
  if (key === 'theme') {
    const mode = value === 'dark' || value === 'light' ? value : 'system';
    nativeTheme.themeSource = mode;
  } else if (key === 'launchAtStartup') {
    app.setLoginItemSettings({ openAtLogin: Boolean(value) });
  } else if (key === 'metricsIntervalMs') {
    metricsService.setIntervalMs(Number(value) || 1000);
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

function createMainWindow(): BrowserWindow {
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
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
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
  logger.info('main', `DiskPilot starting (${process.platform}/${process.arch})`);

  if (isSmokeMode) {
    const code = await runSmokeTest();
    app.exit(code);
    return;
  }

  const initialSettings = getAllSettings();
  applySettingSideEffect('theme', initialSettings.theme);
  if (initialSettings.keepInTray) createTray();

  registerIpcHandlers({
    getMainWindow: () => mainWindow,
    onSettingsChanged: applySettingSideEffect,
  });

  mainWindow = createMainWindow();

  metricsService.start(
    (snapshot) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(IPC.METRICS_UPDATE, snapshot);
      }
    },
    Number(initialSettings.metricsIntervalMs) || 1000,
    (snapshot) => automationService.evaluateMetrics(snapshot),
  );

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
    } else {
      mainWindow?.show();
    }
  });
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
