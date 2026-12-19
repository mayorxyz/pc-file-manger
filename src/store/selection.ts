import { create } from 'zustand';

interface SelectionState {
  selectedFileIds: Record<string, boolean>;
  selectedProcessPid: number | null;
  toggleFileId: (id: string) => void;
  setFileSelection: (ids: string[], selected: boolean) => void;
  clearFiles: () => void;
  setSelectedProcessPid: (pid: number | null) => void;
}

export const useSelectionStore = create<SelectionState>((set) => ({
  selectedFileIds: {},
  selectedProcessPid: null,
  toggleFileId: (id) =>
    set((s) => ({
      selectedFileIds: { ...s.selectedFileIds, [id]: !s.selectedFileIds[id] },
    })),
  setFileSelection: (ids, selected) =>
    set((s) => {
      const next = { ...s.selectedFileIds };
      ids.forEach((id) => {
        if (selected) next[id] = true;
        else delete next[id];
      });
      return { selectedFileIds: next };
    }),
  clearFiles: () => set({ selectedFileIds: {} }),
  setSelectedProcessPid: (pid) => set({ selectedProcessPid: pid }),
}));
