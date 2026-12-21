import { create } from 'zustand';
import { downloadsApi } from '../api/downloads';
import { getDesktopApi } from '../lib/desktop';
import { toast } from './toasts';
import type {
  DownloadConnectionCount,
  DownloadItem,
  DownloadSettings,
} from '../types';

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

let unsubDownloads: (() => void) | null = null;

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

    const api = getDesktopApi();
    if (api && !unsubDownloads) {
      unsubDownloads = api.downloads.onUpdate((nextItems) => {
        set({ items: nextItems as DownloadItem[] });
      });
    }
  },

  tick: () => {
    // Live progress arrives over Electron IPC (api.downloads.onUpdate); no simulation.
  },

  addDownload: ({ url, destination, connections = 8, startNow = true }) => {
    if (!isValidDownloadUrl(url)) return null;
    const api = getDesktopApi();
    if (!api) {
      toast.danger('Desktop app required', 'Downloads run inside the Windows desktop app.');
      return null;
    }
    const targetFolder = destination?.trim() || get().settings?.defaultDestination || '';
    downloadsApi
      .add({ url: url.trim(), destination: targetFolder, connections, startNow })
      .then((item) => {
        if (item) {
          set((s) => ({ items: [item, ...s.items.filter((d) => d.id !== item.id)] }));
          toast.success('Download added', item.fileName);
        }
      })
      .catch((err) => {
        toast.danger('Download failed', err instanceof Error ? err.message : 'Unable to start download.');
      });
    return null;
  },

  togglePause: (id) => {
    const item = get().items.find((d) => d.id === id);
    if (!item) return;
    const action = item.status === 'Paused' ? 'resume' : 'pause';
    downloadsApi.action(id, action).catch((err) => {
      toast.danger('Action failed', err instanceof Error ? err.message : 'Unable to update download.');
    });
  },

  retryDownload: (id) => {
    downloadsApi.action(id, 'retry').catch((err) => {
      toast.danger('Retry failed', err instanceof Error ? err.message : 'Unable to retry download.');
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
    downloadsApi
      .action(id, 'remove', deleteFile)
      .then(() => {
        set((s) => ({ items: s.items.filter((d) => d.id !== id) }));
        toast.show('Download removed', deleteFile ? 'Moved file to Recycle Bin.' : 'Removed from list.');
      })
      .catch((err) => {
        toast.danger('Remove failed', err instanceof Error ? err.message : 'Unable to remove download.');
      });
  },

  updateSettings: (partial) => {
    set((s) => {
      if (!s.settings) return s;
      const next = { ...s.settings, ...partial };
      downloadsApi.saveSettings(next).catch(() => undefined);
      return { settings: next };
    });
  },

  updateSortRuleFolder: (ruleId, folder) => {
    set((s) => {
      if (!s.settings) return s;
      const next = {
        ...s.settings,
        sortRules: s.settings.sortRules.map((r) =>
          r.id === ruleId ? { ...r, folder } : r,
        ),
      };
      downloadsApi.saveSettings(next).catch(() => undefined);
      return { settings: next };
    });
  },
}));
