import { create } from 'zustand';
import type { ActionLogEntry } from '../types';

interface ActionLogStore {
  entries: ActionLogEntry[];
  undoHandlers: Record<string, () => void>;
  addEntry: (
    entry: Omit<ActionLogEntry, 'id' | 'batchId' | 'timestamp'>,
    onUndo?: () => void,
  ) => string;
  undoEntry: (id: string) => boolean;
}

function nowLabel(): string {
  const now = new Date();
  return `Today, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const useActionLogStore = create<ActionLogStore>((set, get) => ({
  entries: [],
  undoHandlers: {},
  addEntry: (entry, onUndo) => {
    const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const full: ActionLogEntry = {
      ...entry,
      id,
      batchId: `B-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      timestamp: nowLabel(),
    };
    set((s) => ({
      entries: [full, ...s.entries].slice(0, 60),
      undoHandlers: onUndo ? { ...s.undoHandlers, [id]: onUndo } : s.undoHandlers,
    }));
    return id;
  },
  undoEntry: (id) => {
    const handler = get().undoHandlers[id];
    const target = get().entries.find((e) => e.id === id);
    if (!target || !target.undoable || target.status !== 'Completed') return false;
    if (handler) handler();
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
