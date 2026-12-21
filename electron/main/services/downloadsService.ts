import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { app, shell } from 'electron';
import { store } from './storeService';

interface RealDownload {
  id: string;
  url: string;
  fileName: string;
  destination: string;
  status: 'Downloading' | 'Paused' | 'Queued' | 'Completed' | 'Failed';
  totalBytes: number;
  downloadedBytes: number;
  speedMBs: number;
  connections: number;
  error?: string;
  createdAt: string;
}

const activeRequests = new Map<string, http.ClientRequest>();
let onUpdateCb: ((items: RealDownload[]) => void) | null = null;

function listDownloads(): RealDownload[] {
  return (store.get('downloads') as RealDownload[] | undefined) ?? [];
}

function saveDownloads(items: RealDownload[]) {
  store.set('downloads', items);
  onUpdateCb?.(items);
}

function startDownload(id: string) {
  const items = listDownloads();
  const dl = items.find((d) => d.id === id);
  if (!dl) return;

  let parsed: URL;
  try {
    parsed = new URL(dl.url);
  } catch {
    dl.status = 'Failed';
    dl.error = 'Invalid URL';
    saveDownloads(items);
    return;
  }

  const targetFile = path.join(dl.destination, dl.fileName);
  fs.mkdirSync(dl.destination, { recursive: true });
  const mod = parsed.protocol === 'https:' ? https : http;
  const startOffset = dl.downloadedBytes;
  const headers: Record<string, string> = startOffset > 0 ? { Range: `bytes=${startOffset}-` } : {};

  dl.status = 'Downloading';
  dl.error = undefined;
  saveDownloads(items);

  const req = mod.get(parsed, { headers }, (res) => {
    if (res.statusCode && res.statusCode >= 400) {
      dl.status = 'Failed';
      dl.error = `HTTP ${res.statusCode}`;
      saveDownloads(listDownloads().map((x) => (x.id === id ? dl : x)));
      return;
    }

    const totalHeader = Number(res.headers['content-length'] || 0);
    if (totalHeader > 0 && dl.totalBytes === 0) dl.totalBytes = startOffset + totalHeader;
    const out = fs.createWriteStream(targetFile, { flags: res.statusCode === 206 ? 'a' : 'w' });
    const startedAt = Date.now();
    let lastEmit = 0;

    res.on('data', (chunk: Buffer) => {
      dl.downloadedBytes += chunk.length;
      const now = Date.now();
      if (now - lastEmit > 400) {
        lastEmit = now;
        const elapsed = Math.max(0.1, (now - startedAt) / 1000);
        dl.speedMBs = Number(((dl.downloadedBytes - startOffset) / 1024 ** 2 / elapsed).toFixed(2));
        saveDownloads(listDownloads().map((x) => (x.id === id ? { ...dl } : x)));
      }
    });

    res.pipe(out);
    out.on('finish', () => {
      activeRequests.delete(id);
      if (dl.status === 'Downloading') {
        dl.status = 'Completed';
        dl.speedMBs = 0;
        dl.totalBytes = Math.max(dl.totalBytes, dl.downloadedBytes);
        saveDownloads(listDownloads().map((x) => (x.id === id ? { ...dl } : x)));
      }
    });
    out.on('error', (err) => {
      activeRequests.delete(id);
      dl.status = 'Failed';
      dl.error = err.message;
      saveDownloads(listDownloads().map((x) => (x.id === id ? { ...dl } : x)));
    });
  });

  req.on('error', (err) => {
    activeRequests.delete(id);
    if (dl.status !== 'Paused') {
      dl.status = 'Failed';
      dl.error = err.message;
      saveDownloads(listDownloads().map((x) => (x.id === id ? { ...dl } : x)));
    }
  });
  activeRequests.set(id, req);
}

export const downloadsService = {
  setListener(cb: (items: RealDownload[]) => void) {
    onUpdateCb = cb;
  },
  list: listDownloads,
  getSettings: () => store.get('downloadSettings'),
  saveSettings: (s: Record<string, unknown>) => {
    store.set('downloadSettings', s);
    return true;
  },
  add(input: { url: string; destination: string; connections: number; startNow: boolean }) {
    const parsed = new URL(input.url);
    const fileName = path.basename(parsed.pathname) || `download-${Date.now()}`;
    const dest = input.destination || app.getPath('downloads');
    const item: RealDownload = {
      id: `dl-${Date.now()}`,
      url: input.url,
      fileName,
      destination: dest,
      status: input.startNow ? 'Downloading' : 'Queued',
      totalBytes: 0,
      downloadedBytes: 0,
      speedMBs: 0,
      connections: input.connections || 1,
      createdAt: new Date().toISOString(),
    };
    const items = [item, ...listDownloads()];
    saveDownloads(items);
    if (input.startNow) startDownload(item.id);
    return item;
  },
  async action(
    id: string,
    action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove' | 'open' | 'reveal',
    alsoDeleteFile = false,
  ) {
    const items = listDownloads();
    const dl = items.find((d) => d.id === id);
    if (!dl) return false;
    const targetFile = path.join(dl.destination, dl.fileName);

    if (action === 'pause' || action === 'cancel') {
      dl.status = 'Paused';
      dl.speedMBs = 0;
      activeRequests.get(id)?.destroy();
      activeRequests.delete(id);
      saveDownloads(items);
      return true;
    }
    if (action === 'resume' || action === 'retry') {
      startDownload(id);
      return true;
    }
    if (action === 'open') {
      await shell.openPath(targetFile);
      return true;
    }
    if (action === 'reveal') {
      shell.showItemInFolder(targetFile);
      return true;
    }
    if (action === 'remove') {
      activeRequests.get(id)?.destroy();
      activeRequests.delete(id);
      if (alsoDeleteFile) await fsp.unlink(targetFile).catch(() => {});
      saveDownloads(items.filter((x) => x.id !== id));
      return true;
    }
    return false;
  },
};
