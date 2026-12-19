import { create } from 'zustand';
import type { DevPageState, ElevationMode } from '../types';

interface UiState {
  sidebarCollapsed: boolean;
  expandedGroups: Record<string, boolean>;
  commandPaletteOpen: boolean;
  devPanelOpen: boolean;
  devPageState: DevPageState;
  elevation: ElevationMode;
  simulateErrors: boolean;
  simulateSlowNetwork: boolean;
  historyStack: string[];
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  toggleGroup: (id: string) => void;
  setGroupExpanded: (id: string, v: boolean) => void;
  setCommandPaletteOpen: (v: boolean) => void;
  setDevPanelOpen: (v: boolean) => void;
  setDevPageState: (s: DevPageState) => void;
  setElevation: (e: ElevationMode) => void;
  setSimulateErrors: (v: boolean) => void;
  setSimulateSlowNetwork: (v: boolean) => void;
}

const loadExpanded = (): Record<string, boolean> => {
  try {
    const raw = localStorage.getItem('dp_expanded_groups');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { storage: true };
};

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  expandedGroups: loadExpanded(),
  commandPaletteOpen: false,
  devPanelOpen: false,
  devPageState: 'normal',
  elevation: 'standard',
  simulateErrors: false,
  simulateSlowNetwork: false,
  historyStack: [],
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  toggleGroup: (id) =>
    set((s) => {
      const next = { ...s.expandedGroups, [id]: !s.expandedGroups[id] };
      try {
        localStorage.setItem('dp_expanded_groups', JSON.stringify(next));
      } catch {
        // ignore
      }
      return { expandedGroups: next };
    }),
  setGroupExpanded: (id, v) =>
    set((s) => {
      if (s.expandedGroups[id] === v) return s;
      const next = { ...s.expandedGroups, [id]: v };
      try {
        localStorage.setItem('dp_expanded_groups', JSON.stringify(next));
      } catch {
        // ignore
      }
      return { expandedGroups: next };
    }),
  setCommandPaletteOpen: (v) => set({ commandPaletteOpen: v }),
  setDevPanelOpen: (v) => set({ devPanelOpen: v }),
  setDevPageState: (devPageState) => set({ devPageState }),
  setElevation: (elevation) => set({ elevation }),
  setSimulateErrors: (simulateErrors) => set({ simulateErrors }),
  setSimulateSlowNetwork: (simulateSlowNetwork) => set({ simulateSlowNetwork }),
}));
