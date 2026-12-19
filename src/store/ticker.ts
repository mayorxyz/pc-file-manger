import { create } from 'zustand';
import { clamp } from '../lib/format';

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
  tick: () => void;
}

const seedHistory = (base: number, spread: number, len = 40) =>
  Array.from({ length: len }, (_, i) =>
    Math.round(clamp(base + Math.sin(i * 0.4) * spread * 0.6 + (Math.random() - 0.5) * spread, 2, 98)),
  );

let timerId: number | null = null;

export const useTickerStore = create<LiveMetricsState>((set) => ({
  cpu: 28,
  cpuSpeedGHz: 3.42,
  ramPercent: 61,
  ramUsedGB: 9.8,
  ramTotalGB: 16,
  diskActive: 14,
  diskReadMBs: 42.6,
  diskWriteMBs: 18.2,
  netDownMbps: 14.8,
  netUpMbps: 2.4,
  gpu: 11,
  gpuTempC: 48,
  batteryPercent: 78,
  batteryDrainW: 11.4,
  cpuHistory: seedHistory(28, 16),
  ramHistory: seedHistory(61, 5),
  diskHistory: seedHistory(16, 18),
  netHistory: seedHistory(18, 22),
  gpuHistory: seedHistory(12, 10),
  batteryHistory: seedHistory(79, 2),
  coreLoads: [32, 24, 41, 18, 29, 35, 22, 19, 14, 27, 30, 16],
  tick: () =>
    set((s) => {
      const cpu = Math.round(clamp(s.cpu + (Math.random() - 0.49) * 10, 6, 94));
      const cpuSpeedGHz = Number(clamp(2.4 + (cpu / 100) * 1.9 + (Math.random() - 0.5) * 0.15, 1.8, 4.6).toFixed(2));
      const ramPercent = Math.round(clamp(s.ramPercent + (Math.random() - 0.5) * 2.2, 42, 90));
      const ramUsedGB = Number(((ramPercent / 100) * s.ramTotalGB).toFixed(1));
      const diskActive = Math.round(clamp(s.diskActive + (Math.random() - 0.5) * 14, 1, 96));
      const diskReadMBs = Number(clamp(s.diskReadMBs + (Math.random() - 0.5) * 32, 0.4, 620).toFixed(1));
      const diskWriteMBs = Number(clamp(s.diskWriteMBs + (Math.random() - 0.5) * 20, 0.1, 310).toFixed(1));
      const netDownMbps = Number(clamp(s.netDownMbps + (Math.random() - 0.48) * 14, 0.2, 140).toFixed(1));
      const netUpMbps = Number(clamp(s.netUpMbps + (Math.random() - 0.5) * 4, 0.1, 45).toFixed(1));
      const gpu = Math.round(clamp(s.gpu + (Math.random() - 0.5) * 9, 2, 88));
      const gpuTempC = Math.round(clamp(42 + gpu * 0.35 + (Math.random() - 0.5) * 2, 38, 84));
      const batteryDrainW = Number(clamp(s.batteryDrainW + (Math.random() - 0.5) * 1.4, 6.2, 28.5).toFixed(1));
      const coreLoads = s.coreLoads.map((c) => Math.round(clamp(cpu + (Math.random() - 0.5) * 26, 2, 99)));
      return {
        cpu,
        cpuSpeedGHz,
        ramPercent,
        ramUsedGB,
        diskActive,
        diskReadMBs,
        diskWriteMBs,
        netDownMbps,
        netUpMbps,
        gpu,
        gpuTempC,
        batteryDrainW,
        coreLoads,
        cpuHistory: [...s.cpuHistory.slice(1), cpu],
        ramHistory: [...s.ramHistory.slice(1), ramPercent],
        diskHistory: [...s.diskHistory.slice(1), diskActive],
        netHistory: [...s.netHistory.slice(1), Math.round(clamp((netDownMbps / 140) * 100, 1, 100))],
        gpuHistory: [...s.gpuHistory.slice(1), gpu],
        batteryHistory: [...s.batteryHistory.slice(1), s.batteryPercent],
      };
    }),
}));

export function startLiveTicker() {
  if (timerId !== null) return;
  timerId = window.setInterval(() => {
    useTickerStore.getState().tick();
  }, 1000);
}

export function stopLiveTicker() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}
