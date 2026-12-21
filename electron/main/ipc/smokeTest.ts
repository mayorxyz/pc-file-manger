import fs from 'node:fs/promises';
import path from 'node:path';
import { app } from 'electron';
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

interface SmokeCheck {
  name: string;
  ok: boolean;
  ms: number;
  summary?: string;
  error?: string;
}

/**
 * Headless smoke test invoked via `npm run smoke` (passes `--smoke` flag).
 * Exercises every live main-process service and writes smoke-report.json.
 */
export async function runSmokeTest(): Promise<number> {
  const checks: SmokeCheck[] = [];

  async function probe(name: string, fn: () => Promise<unknown>) {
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

  const failed = checks.filter((c) => !c.ok).length;
  const report = {
    generatedAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    total: checks.length,
    passed: checks.length - failed,
    failed,
    checks,
  };

  const outPath = path.join(process.cwd(), 'smoke-report.json');
  await fs.writeFile(outPath, JSON.stringify(report, null, 2), 'utf8').catch(() => {});
  console.log(`DiskPilot smoke test complete: ${report.passed}/${report.total} passed -> ${outPath}`);
  return failed === 0 ? 0 : 1;
}
