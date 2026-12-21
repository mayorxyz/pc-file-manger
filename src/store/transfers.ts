import { create } from 'zustand';
import { getDesktopApi } from '../lib/desktop';
import { useVfsStore } from './vfs';
import { toast } from './toasts';
import type { TransferProgressEvent } from '../../electron/shared/apiContract';

export interface RealTransferJob {
  id: string;
  name: string;
  mode: 'copy' | 'move';
  sources: string[];
  destinationDir: string;
  verify: boolean;
  copiedBytes: number;
  totalBytes: number;
  speedMBs: number;
  etaSec: number;
  filesDone: number;
  filesTotal: number;
  currentFile: string;
  status: 'Running' | 'Paused' | 'Completed' | 'Cancelled' | 'Error';
  error?: string;
  samples: number[];
  startedAt: number;
}

interface StartTransferInput {
  mode: 'copy' | 'move';
  sources: string[];
  destinationDir: string;
  verify?: boolean;
  label?: string;
}

interface TransferStoreState {
  jobs: Record<string, RealTransferJob>;
  jobOrder: string[];
  popupOpen: boolean;
  minimized: boolean;
  pickerOpen: boolean;
  pickerDefaultMode: 'copy' | 'move';
  activeJobId: string | null;
  initSubscription: () => void;
  startTransfer: (input: StartTransferInput) => Promise<string | null>;
  pauseTransfer: (id: string) => Promise<void>;
  resumeTransfer: (id: string) => Promise<void>;
  cancelTransfer: (id: string) => Promise<void>;
  dismissJob: (id: string) => void;
  setPopupOpen: (open: boolean) => void;
  setMinimized: (min: boolean) => void;
  setActiveJobId: (id: string | null) => void;
  openPicker: (defaultMode?: 'copy' | 'move') => void;
  closePicker: () => void;
  isRealJob: (id: string) => boolean;
}

let subscribed = false;

function baseName(p: string): string {
  const parts = p.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? p;
}

function parentName(p: string): string {
  const parts = p.split(/[\\/]/).filter(Boolean);
  if (parts.length <= 1) return p;
  return parts[parts.length - 2] ?? p;
}

function mapStatus(status: TransferProgressEvent['status']): 'Running' | 'Paused' | 'Completed' | 'Cancelled' | 'Failed' {
  return status === 'Error' ? 'Failed' : status;
}

function computeEta(copiedBytes: number, totalBytes: number, speedMBs: number): number {
  if (speedMBs <= 0 || totalBytes <= copiedBytes) return 0;
  return Math.max(1, Math.ceil((totalBytes - copiedBytes) / (speedMBs * 1024 * 1024)));
}

export const useTransferStore = create<TransferStoreState>((set, get) => ({
  jobs: {},
  jobOrder: [],
  popupOpen: false,
  minimized: false,
  pickerOpen: false,
  pickerDefaultMode: 'copy',
  activeJobId: null,

  initSubscription: () => {
    if (subscribed) return;
    const api = getDesktopApi();
    if (!api) return;
    subscribed = true;

    api.files.onTransferProgress((ev) => {
      const state = get();
      const existing = state.jobs[ev.jobId];
      if (!existing) return;

      const prevStatus = existing.status;
      const totalBytes = Math.max(ev.totalBytes || 0, existing.totalBytes);
      const copiedBytes = Math.min(Math.max(ev.copiedBytes || 0, 0), Math.max(totalBytes, ev.copiedBytes || 0));
      const etaSec = ev.status === 'Running' ? computeEta(copiedBytes, totalBytes, ev.speedMBs) : 0;
      const nextSamples =
        ev.status === 'Running'
          ? [...existing.samples.slice(-59), ev.speedMBs]
          : existing.samples;

      const updated: RealTransferJob = {
        ...existing,
        copiedBytes,
        totalBytes,
        speedMBs: ev.speedMBs,
        etaSec,
        status: ev.status,
        currentFile: ev.currentFile ?? existing.currentFile,
        filesDone: ev.filesDone ?? existing.filesDone,
        filesTotal: ev.filesTotal ?? existing.filesTotal,
        error: ev.error,
        samples: nextSamples,
      };

      set((s) => ({
        jobs: { ...s.jobs, [ev.jobId]: updated },
      }));

      // Mirror live progress into VFS store so /files/transfers and Transfers widget stay synced
      useVfsStore.getState().updateTransfer(ev.jobId, {
        copiedBytes: updated.copiedBytes,
        totalBytes: Math.max(updated.totalBytes, 1),
        speedMBs: updated.speedMBs,
        etaSec: updated.etaSec,
        filesDone: updated.filesDone,
        filesTotal: Math.max(updated.filesTotal, 1),
        currentFile: updated.currentFile,
        status: mapStatus(updated.status),
        errorMessage: updated.error,
      });

      if (prevStatus !== updated.status) {
        if (updated.status === 'Completed') {
          toast.success(
            updated.mode === 'copy' ? 'Copy complete' : 'Move complete',
            `${updated.name} → ${baseName(updated.destinationDir)}`,
          );
        } else if (updated.status === 'Error') {
          toast.danger('Transfer failed', updated.error || updated.name);
        } else if (updated.status === 'Cancelled') {
          toast.show('Transfer cancelled', updated.name);
        }
      }
    });
  },

  startTransfer: async ({ mode, sources, destinationDir, verify = false, label }) => {
    const api = getDesktopApi();
    if (!api) {
      toast.danger('Desktop app required', 'Real file transfers run inside the DiskPilot desktop app.');
      return null;
    }
    const cleanSources = sources.map((s) => s.trim()).filter(Boolean);
    if (cleanSources.length === 0 || !destinationDir.trim()) {
      toast.danger('Missing paths', 'Choose at least one source item and a destination folder.');
      return null;
    }

    get().initSubscription();

    const res =
      mode === 'copy'
        ? await api.files.startCopy(cleanSources, destinationDir, verify)
        : await api.files.startMove(cleanSources, destinationDir, verify);

    if (!res.ok || !res.data?.jobId) {
      toast.danger('Could not start transfer', res.error || 'Unknown error');
      return null;
    }

    const jobId = res.data.jobId;
    const jobName =
      label ||
      (cleanSources.length === 1
        ? `${mode === 'copy' ? 'Copy' : 'Move'} ${baseName(cleanSources[0])}`
        : `${mode === 'copy' ? 'Copy' : 'Move'} ${cleanSources.length} items`);

    const job: RealTransferJob = {
      id: jobId,
      name: jobName,
      mode,
      sources: cleanSources,
      destinationDir,
      verify,
      copiedBytes: 0,
      totalBytes: 0,
      speedMBs: 0,
      etaSec: 0,
      filesDone: 0,
      filesTotal: cleanSources.length,
      currentFile: baseName(cleanSources[0]),
      status: 'Running',
      samples: [],
      startedAt: Date.now(),
    };

    set((s) => ({
      jobs: { ...s.jobs, [jobId]: job },
      jobOrder: [jobId, ...s.jobOrder.filter((id) => id !== jobId)],
      activeJobId: jobId,
      popupOpen: true,
      minimized: false,
    }));

    // Insert exact same ID into VFS transfers queue so /files/transfers reflects it immediately
    useVfsStore.setState((s) => ({
      transfers: [
        {
          id: jobId,
          name: jobName,
          operation: mode,
          source: parentName(cleanSources[0]),
          destination: destinationDir,
          totalBytes: 1,
          copiedBytes: 0,
          filesTotal: cleanSources.length,
          filesDone: 0,
          currentFile: baseName(cleanSources[0]),
          speedMBs: 0,
          etaSec: 0,
          status: 'Running',
          verifyAfterCopy: verify,
        },
        ...s.transfers.filter((t) => t.id !== jobId),
      ],
    }));

    return jobId;
  },

  pauseTransfer: async (id) => {
    const api = getDesktopApi();
    if (!api) return;
    await api.files.pauseTransfer(id).catch(() => undefined);
    set((s) => {
      const job = s.jobs[id];
      if (!job) return s;
      return { jobs: { ...s.jobs, [id]: { ...job, status: 'Paused', speedMBs: 0 } } };
    });
    useVfsStore.getState().updateTransfer(id, { status: 'Paused', speedMBs: 0 });
  },

  resumeTransfer: async (id) => {
    const api = getDesktopApi();
    if (!api) return;
    await api.files.resumeTransfer(id).catch(() => undefined);
    set((s) => {
      const job = s.jobs[id];
      if (!job) return s;
      return { jobs: { ...s.jobs, [id]: { ...job, status: 'Running' } } };
    });
    useVfsStore.getState().updateTransfer(id, { status: 'Running' });
  },

  cancelTransfer: async (id) => {
    const api = getDesktopApi();
    if (!api) return;
    await api.files.cancelTransfer(id).catch(() => undefined);
    set((s) => {
      const job = s.jobs[id];
      if (!job) return s;
      return { jobs: { ...s.jobs, [id]: { ...job, status: 'Cancelled', speedMBs: 0 } } };
    });
    useVfsStore.getState().updateTransfer(id, { status: 'Cancelled', speedMBs: 0 });
  },

  dismissJob: (id) => {
    set((s) => {
      const nextOrder = s.jobOrder.filter((x) => x !== id);
      const nextJobs = { ...s.jobs };
      delete nextJobs[id];
      const nextActive = s.activeJobId === id ? (nextOrder[0] ?? null) : s.activeJobId;
      return {
        jobs: nextJobs,
        jobOrder: nextOrder,
        activeJobId: nextActive,
        popupOpen: nextOrder.length > 0 ? s.popupOpen : false,
      };
    });
  },

  setPopupOpen: (popupOpen) => set({ popupOpen }),
  setMinimized: (minimized) => set({ minimized }),
  setActiveJobId: (activeJobId) => set({ activeJobId }),
  openPicker: (defaultMode = 'copy') => set({ pickerOpen: true, pickerDefaultMode: defaultMode }),
  closePicker: () => set({ pickerOpen: false }),
  isRealJob: (id) => Boolean(get().jobs[id]),
}));
