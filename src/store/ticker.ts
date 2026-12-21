import { create } from 'zustand';
import { clamp } from '../lib/format';
import { getDesktopApi, recordIpcError } from '../lib/desktop';
import type { LiveMetricsSnapshot } from '../../electron/shared/apiContract';

interface LiveMetricsState {
  cpu: number;
  cpuSpeedGHz: number;
  ramPercent: number;
  ramUsedGB: number;
  ramTotalGB: number;
  diskActive: number;
  diskReadMBs: number;
  diskWriteMBs: number;
  netDownMbps: number;
  netUpMbps: number;
  gpu: number;
  gpuTempC: number;
  batteryPercent: number;
  batteryDrainW: number;
  cpuHistory: number[];
  ramHistory: number[];
  diskHistory: number[];
  netHistory: number[];
  gpuHistory: number[];
  batteryHistory: number[];
  coreLoads: number[];
  hasData: boolean;
  applySnapshot: (snap: LiveMetricsSnapshot) => void;
  tick: () => void;
}

const HISTORY_LEN = 40;
let unsubscribe: (() => void) | null = null;

function pushSample(arr: number[], value: number): number[] {
  const next = [...arr, value];
  return next.length > HISTORY_LEN ? next.slice(next.length - HISTORY_LEN) : next;
}

export const useTickerStore = create<LiveMetricsState>((set) => ({
  cpu: 0,
  cpuSpeedGHz: 0,
  ramPercent: 0,
  ramUsedGB: 0,
  ramTotalGB: 0,
  diskActive: 0,
  diskReadMBs: 0,
  diskWriteMBs: 0,
  netDownMbps: 0,
  netUpMbps: 0,
  gpu: 0,
  gpuTempC: 0,
  batteryPercent: 0,
  batteryDrainW: 0,
  cpuHistory: [],
  ramHistory: [],
  diskHistory: [],
  netHistory: [],
  gpuHistory: [],
  batteryHistory: [],
  coreLoads: [],
  hasData: false,
  applySnapshot: (snap) =>
    set((s) => ({
      cpu: snap.cpu,
      cpuSpeedGHz: snap.cpuSpeedGHz,
      ramPercent: snap.ramPercent,
      ramUsedGB: snap.ramUsedGB,
      ramTotalGB: snap.ramTotalGB,
      diskActive: snap.diskActive,
      diskReadMBs: snap.diskReadMBs,
      diskWriteMBs: snap.diskWriteMBs,
      netDownMbps: snap.netDownMbps,
      netUpMbps: snap.netUpMbps,
      gpu: snap.gpu,
      gpuTempC: snap.gpuTempC ?? 0,
      batteryPercent: snap.batteryPercent ?? 0,
      batteryDrainW: snap.batteryDrainW ?? 0,
      coreLoads: snap.coreLoads,
      cpuHistory: pushSample(s.cpuHistory, snap.cpu),
      ramHistory: pushSample(s.ramHistory, snap.ramPercent),
      diskHistory: pushSample(s.diskHistory, snap.diskActive),
      netHistory: pushSample(s.netHistory, Math.round(clamp(snap.netDownMbps, 0, 100))),
      gpuHistory: pushSample(s.gpuHistory, snap.gpu),
      batteryHistory: pushSample(s.batteryHistory, snap.batteryPercent ?? 0),
      hasData: true,
    })),
  tick: () => {
    const api = getDesktopApi();
    if (!api) return;
    api.metrics
      .getLatest()
      .then((res) => {
        if (res.ok && res.data) {
          useTickerStore.getState().applySnapshot(res.data);
        } else if (!res.ok) {
          recordIpcError(`metrics.getLatest: ${res.error || 'failed'}`);
        }
      })
      .catch((err) => {
        recordIpcError(`metrics.getLatest: ${err instanceof Error ? err.message : String(err)}`);
      });
  },
}));

export function startLiveTicker() {
  if (unsubscribe) return;
  const api = getDesktopApi();
  if (!api) return;

  api.metrics
    .getLatest()
    .then((res) => {
      if (res.ok && res.data) {
        useTickerStore.getState().applySnapshot(res.data);
      } else if (!res.ok) {
        recordIpcError(`metrics.getLatest: ${res.error || 'failed'}`);
      }
    })
    .catch((err) => {
      recordIpcError(`metrics.getLatest: ${err instanceof Error ? err.message : String(err)}`);
    });

  unsubscribe = api.metrics.onUpdate((snapshot) => {
    useTickerStore.getState().applySnapshot(snapshot);
  });
}

export function stopLiveTicker() {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
}
