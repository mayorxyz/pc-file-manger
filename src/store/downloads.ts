import { create } from 'zustand';
import { downloadsApi } from '../api/downloads';
import { MB } from '../lib/format';
import { useActionLogStore } from './actionLog';
import { toast } from './toasts';
import type {
  DownloadConnectionCount,
  DownloadItem,
  DownloadSettings,
} from '../types';

function nowLabel(): string {
  const now = new Date();
  return `Today, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function isValidDownloadUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'ftp:';
  } catch {
    return false;
  }
}

function parseUrlInfo(raw: string): { fileName: string; sourceSite: string } {
  const u = new URL(raw.trim());
  const segments = u.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] || 'download.bin';
  return {
    fileName: decodeURIComponent(last),
    sourceSite: u.hostname,
  };
}

function resolveAutoSortFolder(fileName: string, settings: DownloadSettings): string | null {
  if (!settings.autoSortEnabled) return null;
  const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() ?? '' : '';
  const match = settings.sortRules.find((r) => r.extensions.includes(ext));
  if (match) return match.folder;
  const fallback = settings.sortRules.find((r) => r.category.toLowerCase() === 'other');
  return fallback?.folder ?? null;
}

function deterministicSizeBytes(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const sizeMB = 60 + (h % 2400);
  return sizeMB * MB;
}

function deterministicSupportsMultiPart(host: string): boolean {
  return !host.includes('single') && !host.includes('archive.net');
}

function isWithinSchedule(start: string, end: string): boolean {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
  };
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const s = toMin(start);
  const e = toMin(end);
  if (s <= e) return cur >= s && cur <= e;
  return cur >= s || cur <= e;
}

interface DownloadStore {
  items: DownloadItem[];
  settings: DownloadSettings | null;
  loading: boolean;
  loaded: boolean;
  init: () => Promise<void>;
  tick: () => void;
  addDownload: (params: {
    url: string;
    destination?: string;
    connections?: DownloadConnectionCount;
    startNow?: boolean;
  }) => DownloadItem | null;
  togglePause: (id: string) => void;
  retryDownload: (id: string) => void;
  moveQueue: (id: string, direction: -1 | 1) => void;
  removeDownload: (id: string, deleteFile: boolean) => void;
  updateSettings: (partial: Partial<DownloadSettings>) => void;
  updateSortRuleFolder: (ruleId: string, folder: string) => void;
}

export const useDownloadStore = create<DownloadStore>((set, get) => ({
  items: [],
  settings: null,
  loading: false,
  loaded: false,

  init: async () => {
    if (get().loaded || get().loading) return;
    set({ loading: true });
    const [items, settings] = await Promise.all([
      downloadsApi.getDownloads(),
      downloadsApi.getSettings(),
    ]);
    set({ items, settings, loading: false, loaded: true });
  },

  tick: () => {
    const { items, settings } = get();
    if (!settings) return;

    const scheduleAllows = !settings.scheduleEnabled || isWithinSchedule(settings.scheduleStart, settings.scheduleEnd);
    let nextItems = items.map((d) => ({ ...d, partPercents: [...d.partPercents], speedHistory: [...d.speedHistory] }));

    // Count active downloads and promote queued items if slots are free and schedule allows
    if (scheduleAllows) {
      let activeCount = nextItems.filter((d) => d.status === 'Downloading').length;
      if (activeCount < settings.maxSimultaneous) {
        for (const item of nextItems) {
          if (activeCount >= settings.maxSimultaneous) break;
          if (item.status === 'Queued') {
            item.status = 'Downloading';
            activeCount += 1;
          }
        }
      }
    }

    const activeIndices = nextItems
      .map((d, i) => (d.status === 'Downloading' ? i : -1))
      .filter((i) => i >= 0);

    if (activeIndices.length === 0) {
      // Keep graphs ticking smoothly at 0 for non-active items
      let changed = false;
      for (const item of nextItems) {
        if (item.speedMBs !== 0) {
          item.speedMBs = 0;
          item.etaSec = 0;
          changed = true;
        }
      }
      if (changed) set({ items: nextItems });
      return;
    }

    const basePool = settings.speedLimitEnabled
      ? Math.max(1, Math.min(settings.speedLimitMBs, settings.topSpeedMBs))
      : settings.topSpeedMBs * (0.64 + Math.random() * 0.22);

    const weights = activeIndices.map((idx) => {
      const d = nextItems[idx];
      return d.supportsMultiPart ? Math.sqrt(d.connections) : 1;
    });
    const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;

    const completedNow: DownloadItem[] = [];
    let poolUsed = 0;

    activeIndices.forEach((itemIdx, pos) => {
      const item = nextItems[itemIdx];
      const rawShare = (basePool * weights[pos]) / totalWeight;
      const jittered = Math.max(1, rawShare * (0.9 + Math.random() * 0.18));
      const remainingPool = settings.speedLimitEnabled
        ? Math.max(0.5, settings.speedLimitMBs - poolUsed)
        : jittered;
      const speed = Math.round(Math.min(jittered, remainingPool) * 10) / 10;
      poolUsed += speed;

      const addedBytes = speed * MB;
      item.downloadedBytes = Math.min(item.totalBytes, item.downloadedBytes + addedBytes);
      item.speedMBs = speed;
      item.peakSpeedMBs = Math.max(item.peakSpeedMBs, Math.round(speed));
      item.speedHistory = [...item.speedHistory.slice(-59), speed];

      const activeSamples = item.speedHistory.filter((s) => s > 0);
      item.avgSpeedMBs = activeSamples.length
        ? Math.round(activeSamples.reduce((sum, s) => sum + s, 0) / activeSamples.length)
        : 0;

      const overallPct = Math.min(100, (item.downloadedBytes / Math.max(1, item.totalBytes)) * 100);

      // Update per-connection parts so the user sees pieces progressing independently
      const partCount = Math.max(1, item.partPercents.length);
      item.partPercents = item.partPercents.map((p, pIdx) => {
        if (overallPct >= 100) return 100;
        const drift = (speed * 100 * MB) / Math.max(1, item.totalBytes);
        const factor = partCount === 1 ? 1 : 0.72 + ((pIdx * 17 + Math.round(overallPct)) % 5) * 0.16;
        return Math.min(100, Math.round((p + drift * factor) * 10) / 10);
      });

      const remainingBytes = Math.max(0, item.totalBytes - item.downloadedBytes);
      item.etaSec = speed > 0 ? Math.ceil(remainingBytes / (speed * MB)) : 0;

      if (item.downloadedBytes >= item.totalBytes) {
        item.status = 'Completed';
        item.downloadedBytes = item.totalBytes;
        item.partPercents = item.partPercents.map(() => 100);
        item.speedMBs = 0;
        item.etaSec = 0;
        item.completedToday = true;
        item.integrityStatus = 'Not checked';
        const sortedFolder = resolveAutoSortFolder(item.fileName, settings);
        if (sortedFolder) item.destination = sortedFolder;
        completedNow.push(item);
      }
    });

    set({ items: nextItems });

    if (completedNow.length > 0) {
      completedNow.forEach((d) => {
        toast.success('Download complete', `${d.fileName} saved to ${d.destination}.`);
        useActionLogStore.getState().addEntry({
          operation: 'Download',
          source: d.fileName,
          destination: d.destination,
          sizeBytes: d.totalBytes,
          status: 'Completed',
          undoable: false,
        });
      });

      const anyRemaining = nextItems.some((d) => d.status === 'Downloading' || d.status === 'Queued');
      if (!anyRemaining && settings.afterFinish !== 'none') {
        const msg =
          settings.afterFinish === 'open_folder'
            ? 'All downloads finished. Opening Downloads folder (simulated).'
            : settings.afterFinish === 'sleep'
              ? 'All downloads finished. PC would go to sleep now (simulated).'
              : 'All downloads finished. PC would shut down now (simulated).';
        toast.show('Queue finished', msg);
      }
    }
  },

  addDownload: ({ url, destination, connections = 8, startNow = true }) => {
    if (!isValidDownloadUrl(url)) return null;
    const settings = get().settings;
    const { fileName, sourceSite } = parseUrlInfo(url);
    const supportsMultiPart = deterministicSupportsMultiPart(sourceSite);
    const effectiveConnections: DownloadConnectionCount = supportsMultiPart ? connections : 1;
    const targetFolder =
      destination?.trim() ||
      (settings ? resolveAutoSortFolder(fileName, settings) : null) ||
      settings?.defaultDestination ||
      'C:\\Users\\Mayor\\Downloads';

    const activeCount = get().items.filter((d) => d.status === 'Downloading').length;
    const maxSim = settings?.maxSimultaneous ?? 2;
    const status = startNow && activeCount < maxSim ? 'Downloading' : 'Queued';

    const newItem: DownloadItem = {
      id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      fileName,
      url: url.trim(),
      sourceSite,
      destination: targetFolder,
      totalBytes: deterministicSizeBytes(url),
      downloadedBytes: 0,
      status,
      connections: effectiveConnections,
      supportsMultiPart,
      partPercents: Array.from({ length: effectiveConnections }, () => 0),
      speedMBs: 0,
      avgSpeedMBs: 0,
      peakSpeedMBs: 0,
      speedHistory: [],
      etaSec: 0,
      integrityStatus: 'Pending',
      completedToday: false,
      addedAt: nowLabel(),
    };

    set((s) => ({ items: [newItem, ...s.items] }));

    toast.success(
      status === 'Downloading' ? 'Download started' : 'Added to queue',
      `${newItem.fileName}${!supportsMultiPart ? ' (single connection only)' : ''}`,
    );
    useActionLogStore.getState().addEntry({
      operation: 'Download',
      source: `${newItem.fileName} (${newItem.sourceSite})`,
      destination: status === 'Downloading' ? 'Started' : 'Queued',
      sizeBytes: newItem.totalBytes,
      status: 'Completed',
      undoable: false,
    });
    return newItem;
  },

  togglePause: (id) => {
    const item = get().items.find((d) => d.id === id);
    if (!item) return;
    if (item.status === 'Downloading' || item.status === 'Queued' || item.status === 'Scheduled') {
      set((s) => ({
        items: s.items.map((d) =>
          d.id === id ? { ...d, status: 'Paused', speedMBs: 0, etaSec: 0 } : d,
        ),
      }));
      toast.show('Download paused', item.fileName);
      useActionLogStore.getState().addEntry({
        operation: 'Download',
        source: `Paused ${item.fileName}`,
        destination: item.destination,
        sizeBytes: item.downloadedBytes,
        status: 'Completed',
        undoable: false,
      });
    } else if (item.status === 'Paused') {
      const maxSim = get().settings?.maxSimultaneous ?? 2;
      const activeCount = get().items.filter((d) => d.status === 'Downloading').length;
      const nextStatus = activeCount < maxSim ? 'Downloading' : 'Queued';
      set((s) => ({
        items: s.items.map((d) =>
          d.id === id ? { ...d, status: nextStatus, errorMessage: undefined } : d,
        ),
      }));
      toast.success(nextStatus === 'Downloading' ? 'Download resumed' : 'Moved to queue', item.fileName);
      useActionLogStore.getState().addEntry({
        operation: 'Download',
        source: `Resumed ${item.fileName}`,
        destination: nextStatus,
        sizeBytes: item.downloadedBytes,
        status: 'Completed',
        undoable: false,
      });
    }
  },

  retryDownload: (id) => {
    const item = get().items.find((d) => d.id === id);
    if (!item) return;
    const maxSim = get().settings?.maxSimultaneous ?? 2;
    const activeCount = get().items.filter((d) => d.status === 'Downloading').length;
    const nextStatus = activeCount < maxSim ? 'Downloading' : 'Queued';
    set((s) => ({
      items: s.items.map((d) =>
        d.id === id ? { ...d, status: nextStatus, errorMessage: undefined } : d,
      ),
    }));
    toast.success('Retrying download', `Resuming ${item.fileName} from where it stopped.`);
    useActionLogStore.getState().addEntry({
      operation: 'Download',
      source: `Retried ${item.fileName}`,
      destination: nextStatus,
      sizeBytes: item.downloadedBytes,
      status: 'Completed',
      undoable: false,
    });
  },

  moveQueue: (id, direction) => {
    set((s) => {
      const idx = s.items.findIndex((d) => d.id === id);
      const nextIdx = idx + direction;
      if (idx < 0 || nextIdx < 0 || nextIdx >= s.items.length) return s;
      const next = [...s.items];
      const [moved] = next.splice(idx, 1);
      next.splice(nextIdx, 0, moved);
      return { items: next };
    });
  },

  removeDownload: (id, deleteFile) => {
    const item = get().items.find((d) => d.id === id);
    if (!item) return;
    set((s) => ({ items: s.items.filter((d) => d.id !== id) }));
    const note = deleteFile
      ? 'Removed from list and moved file to Recycle Bin.'
      : item.status === 'Completed'
        ? 'Removed from list. File was kept on disk.'
        : 'Removed from queue.';
    toast.show('Download removed', note);
    useActionLogStore.getState().addEntry({
      operation: 'Download',
      source: `Removed ${item.fileName}`,
      destination: deleteFile ? 'Recycle Bin' : 'List only',
      sizeBytes: deleteFile ? item.totalBytes : 0,
      status: 'Completed',
      undoable: false,
    });
  },

  updateSettings: (partial) => {
    set((s) => (s.settings ? { settings: { ...s.settings, ...partial } } : s));
  },

  updateSortRuleFolder: (ruleId, folder) => {
    set((s) => {
      if (!s.settings) return s;
      return {
        settings: {
          ...s.settings,
          sortRules: s.settings.sortRules.map((r) =>
            r.id === ruleId ? { ...r, folder } : r,
          ),
        },
      };
    });
  },
}));
