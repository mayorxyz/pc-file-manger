import { store } from './storeService';
import { storageService } from './storageService';
import { filesService } from './filesService';
import { processService } from './processService';
import { thermalService } from './thermalService';
import { systemService } from './systemService';
import { networkService } from './networkService';
import { securityService } from './securityService';
import { automationService } from './automationService';
import { downloadsService } from './downloadsService';

export const widgetsService = {
  async getSnapshot(): Promise<Record<string, unknown>> {
    const [drives, breakdown, forecast, largestFolders, procs, thermal, battery, recentFiles, recycleItems, netUsage, vaults, usb, profiles] =
      await Promise.all([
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
        automationService.getProfiles().catch(() => []),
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
      profiles,
    };
  },
  getLayout: () => store.get('widgetLayout'),
  saveLayout: (layout: { placed: unknown[]; global: unknown }) => {
    store.set('widgetLayout', layout);
    return true;
  },
};
