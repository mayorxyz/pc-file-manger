import { create } from 'zustand';
import type { ActionLogEntry } from '../types';
import { getDesktopApi } from '../lib/desktop';

interface ActionLogStore {
  entries: ActionLogEntry[];
  undoHandlers: Record<string, () => void>;
  hydrate: () => Promise<void>;
  addEntry: (
    entry: Omit<ActionLogEntry, 'id' | 'batchId' | 'timestamp'>,
    onUndo?: () => void,
  ) => string;
  undoEntry: (id: string) => boolean;
}

let seq = 1;

function nowLabel(): string {
  const now = new Date();
  return `Today, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const useActionLogStore = create<ActionLogStore>((set, get) => ({
  entries: [],
  undoHandlers: {},
  hydrate: async () => {
    const api = getDesktopApi();
    if (!api) return;
    const res = await api.reports.getActionLog().catch(() => null);
    if (res?.ok && Array.isArray(res.data)) {
      set({ entries: res.data as ActionLogEntry[] });
    }
  },
  addEntry: (entry, onUndo) => {
    const id = `act-${Date.now()}-${seq++}`;
    const full: ActionLogEntry = {
      ...entry,
      id,
      batchId: `B-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      timestamp: nowLabel(),
    };
    set((s) => ({
      entries: [full, ...s.entries].slice(0, 100),
      undoHandlers: onUndo ? { ...s.undoHandlers, [id]: onUndo } : s.undoHandlers,
    }));
    const api = getDesktopApi();
    if (api) {
      api.reports.appendActionLog(full).catch(() => undefined);
    }
    return id;
  },
  undoEntry: (id) => {
    const handler = get().undoHandlers[id];
    const target = get().entries.find((e) => e.id === id);
    if (!target || !target.undoable || target.status !== 'Completed') return false;
    if (handler) {
      handler();
    } else {
      const api = getDesktopApi();
      if (api) {
        api.reports.undoAction(id).catch(() => undefined);
      }
    }
    set((s) => {
      const nextHandlers = { ...s.undoHandlers };
      delete nextHandlers[id];
      return {
        entries: s.entries.map((e) =>
          e.id === id ? { ...e, status: 'Undone', undoable: false } : e,
        ),
        undoHandlers: nextHandlers,
      };
    });
    return true;
  },
}));
