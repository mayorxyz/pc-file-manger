import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from 'electron';
import { getRegistryStatus, registerIpcHandlers } from './registerHandlers';
import { systemService } from '../services/systemService';
import { metricsService } from '../services/metricsService';
import { processService } from '../services/processService';
import { storageService } from '../services/storageService';
import { filesService } from '../services/filesService';
import { thermalService } from '../services/thermalService';
import { networkService } from '../services/networkService';
import { securityService } from '../services/securityService';
import { appsService } from '../services/appsService';
import { automationService } from '../services/automationService';
import { widgetsService } from '../services/widgetsService';
import { getAllSettings } from '../services/storeService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SmokeCheck {
  name: string;
  ok: boolean;
  ms: number;
  summary?: string;
  error?: string;
}

/**
 * Headless smoke test invoked via `npm run smoke` (passes `--smoke` flag).
 * Checks packaging assets, IPC handler registration, and every live main-process service.
 */
export async function runSmokeTest(): Promise<number> {
  const checks: SmokeCheck[] = [];

  async function probe(name: string, fn: () => Promise<unknown> | unknown) {
    const start = Date.now();
    try {
      const res = await fn();
      const summary = Array.isArray(res)
        ? `${res.length} items`
        : res && typeof res === 'object'
          ? Object.keys(res).slice(0, 6).join(', ')
          : String(res);
      checks.push({ name, ok: true, ms: Date.now() - start, summary });
    } catch (e) {
      checks.push({
        name,
        ok: false,
        ms: Date.now() - start,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  const preloadPath = path.join(__dirname, 'preload.js');
  const distIndexPath = path.join(__dirname, '..', 'dist', 'index.html');

  await probe('bundle.preload.js', () => {
    if (!fsSync.existsSync(preloadPath)) {
      throw new Error(`Missing preload script at ${preloadPath}`);
    }
    const code = fsSync.readFileSync(preloadPath, 'utf8');
    if (!code.includes('exposeInMainWorld') || !code.includes('require("electron")')) {
      throw new Error('preload.js does not look like a valid CommonJS Electron preload bundle');
    }
    return { path: preloadPath, bytes: code.length };
  });

  await probe('bundle.dist/index.html', () => {
    if (!fsSync.existsSync(distIndexPath)) {
      throw new Error(`Missing renderer entry at ${distIndexPath}`);
    }
    const html = fsSync.readFileSync(distIndexPath, 'utf8');
    if (html.includes('src="/assets/')) {
      throw new Error('index.html uses root-relative /assets/ path instead of ./assets/');
    }
    return { path: distIndexPath, bytes: html.length };
  });

  await probe('ipc.registerHandlers', () => {
    registerIpcHandlers({
      getMainWindow: () => null,
      onSettingsChanged: () => undefined,
      preloadPath,
      distIndexPath,
    });
    const status = getRegistryStatus();
    if (status.failedRegistrations.length > 0) {
      throw new Error(
        `Failed registrations: ${status.failedRegistrations.map((f) => `${f.channel} (${f.error})`).join('; ')}`,
      );
    }
    return { registeredCount: status.registeredChannels.length };
  });

  await probe('metrics.sampleNow', () => metricsService.sampleNow());
  await probe('system.getOverview', () => systemService.getOverview());
  await probe('system.getBios', () => systemService.getBios());
  await probe('system.getMemorySlots', () => systemService.getMemorySlots());
  await probe('system.getBatteryInfo', () => systemService.getBatteryInfo());
  await probe('system.getDisplays', () => systemService.getDisplays());
  await probe('system.getWin11Checks', () => systemService.getWin11Checks());
  await probe('perf.getProcesses', () => processService.getProcesses());
  await probe('perf.getHardwareSpecs', () => processService.getHardwareSpecs());
  await probe('perf.getStartup', () => processService.getStartup());
  await probe('perf.getServices', () => processService.getServices());
  await probe('storage.getDrives', () => storageService.getDrives());
  await probe('storage.getForecast', () => storageService.getForecast());
  await probe('storage.scanJunk', () => storageService.scanJunk());
  await probe('storage.listRecycleBin', () => storageService.listRecycleBin());
  await probe('files.getQuickAccess', async () => filesService.getQuickAccess());
  await probe('files.getRecentFiles', () => filesService.getRecentFiles(5));
  await probe('files.list(home)', () => filesService.list(app.getPath('home')));
  await probe('thermal.getSnapshot', () => thermalService.getSnapshot());
  await probe('network.getConnections', () => networkService.getConnections());
  await probe('network.getUsage', () => networkService.getUsage());
  await probe('security.getUsbDevices', () => securityService.getUsbDevices());
  await probe('apps.getInstalled', () => appsService.getInstalled());
  await probe('automation.getProfiles', () => automationService.getProfiles());
  await probe('widgets.getSnapshot', () => widgetsService.getSnapshot());
  await probe('settings.getAll', () => getAllSettings());

  const failed = checks.filter((c) => !c.ok).length;
  const report = {
    generatedAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    isPackaged: app.isPackaged,
    total: checks.length,
    passed: checks.length - failed,
    failed,
    checks,
  };

  const outPath = path.join(process.cwd(), 'smoke-report.json');
  await fs.writeFile(outPath, JSON.stringify(report, null, 2), 'utf8').catch(() => {});
  for (const c of checks) {
    console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name} (${c.ms}ms)${c.error ? ` — ${c.error}` : c.summary ? ` — ${c.summary}` : ''}`);
  }
  console.log(`DiskPilot smoke test complete: ${report.passed}/${report.total} passed -> ${outPath}`);
  return failed === 0 ? 0 : 1;
}
