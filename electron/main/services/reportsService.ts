import fsp from 'node:fs/promises';
import { BrowserWindow, dialog } from 'electron';
import { store } from './storeService';
import { systemService } from './systemService';
import { storageService } from './storageService';
import { filesService } from './filesService';

export const reportsService = {
  getActionLog: () => store.get('actionLog') ?? [],

  appendActionLog(entry: Record<string, unknown>) {
    const rec = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    const list = (store.get('actionLog') as unknown[] | undefined) ?? [];
    store.set('actionLog', [rec, ...list].slice(0, 500));
    return rec;
  },

  async undoAction(id: string) {
    const list = (store.get('actionLog') as { id: string; batchId?: string; undone?: boolean }[] | undefined) ?? [];
    const target = list.find((x) => x.id === id);
    if (!target || target.undone) return false;
    if (target.batchId) {
      await filesService.undoArrange(target.batchId);
    }
    target.undone = true;
    store.set('actionLog', list);
    return true;
  },

  async exportReport(format: 'json' | 'csv' | 'html' | 'pdf') {
    const [overview, drives] = await Promise.all([
      systemService.getOverview(),
      storageService.getDrives(),
    ]);
    const log = store.get('actionLog') ?? [];
    const res = await dialog.showSaveDialog({
      title: 'Export DiskPilot report',
      defaultPath: `diskpilot-report-${new Date().toISOString().slice(0, 10)}.${format}`,
      filters: [{ name: format.toUpperCase(), extensions: [format] }],
    });
    if (res.canceled || !res.filePath) return { savedPath: null };

    if (format === 'json') {
      await fsp.writeFile(res.filePath, JSON.stringify({ generatedAt: new Date().toISOString(), overview, drives, actionLog: log }, null, 2), 'utf8');
      return { savedPath: res.filePath };
    }
    if (format === 'csv') {
      const header = 'Drive,Mount,TotalBytes,UsedBytes,FreeBytes,Type\n';
      const rows = drives.map((d) => `"${d.letter}","${d.mount}",${d.totalBytes},${d.usedBytes},${d.freeBytes},"${d.fsType}"`).join('\n');
      await fsp.writeFile(res.filePath, header + rows, 'utf8');
      return { savedPath: res.filePath };
    }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>DiskPilot Report</title><style>body{font-family:sans-serif;padding:24px;color:#111}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:8px;text-align:left}</style></head><body><h1>DiskPilot Report</h1><p>Generated: ${new Date().toLocaleString()}</p><h2>System</h2><p>${overview.deviceName} · ${overview.os} · ${overview.cpu} · ${overview.memory}</p><h2>Drives</h2><table><tr><th>Drive</th><th>Total</th><th>Used</th><th>Free</th></tr>${drives.map((d) => `<tr><td>${d.letter}</td><td>${Math.round(d.totalBytes / 1024 ** 3)} GB</td><td>${Math.round(d.usedBytes / 1024 ** 3)} GB</td><td>${Math.round(d.freeBytes / 1024 ** 3)} GB</td></tr>`).join('')}</table></body></html>`;

    if (format === 'html') {
      await fsp.writeFile(res.filePath, html, 'utf8');
      return { savedPath: res.filePath };
    }

    // Real PDF generation via hidden BrowserWindow.printToPDF
    const win = new BrowserWindow({ show: false });
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    const pdf = await win.webContents.printToPDF({ printBackground: true });
    win.destroy();
    await fsp.writeFile(res.filePath, pdf);
    return { savedPath: res.filePath };
  },
};
