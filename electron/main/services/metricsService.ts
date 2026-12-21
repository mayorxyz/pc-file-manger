import si from 'systeminformation';
import type { LiveMetricsSnapshot } from '../../shared/apiContract';
import { logger } from '../utils/logger';

let timer: NodeJS.Timeout | null = null;
let intervalMs = 1000;
let polling = false;
let latest: LiveMetricsSnapshot = {
  timestampMs: Date.now(),
  cpu: 0,
  cpuSpeedGHz: 0,
  coreLoads: [],
  cpuTempC: null,
  ramPercent: 0,
  ramUsedGB: 0,
  ramTotalGB: 0,
  diskActive: 0,
  diskReadMBs: 0,
  diskWriteMBs: 0,
  netDownMbps: 0,
  netUpMbps: 0,
  gpu: 0,
  gpuTempC: null,
  batteryPercent: null,
  batteryDrainW: null,
  batteryCharging: null,
};

let onSnapshotCb: ((s: LiveMetricsSnapshot) => void) | null = null;
let onThresholdsCb: ((s: LiveMetricsSnapshot) => void) | null = null;

async function sampleOnce(): Promise<LiveMetricsSnapshot> {
  if (polling) return latest;
  polling = true;
  try {
    const [load, speed, temp, mem, diskIo, netStats, graphics, battery] =
      await Promise.all([
        si.currentLoad().catch(() => null),
        si.cpuCurrentSpeed().catch(() => null),
        si.cpuTemperature().catch(() => null),
        si.mem().catch(() => null),
        si.disksIO().catch(() => null),
        si.networkStats().catch(() => []),
        si.graphics().catch(() => null),
        si.battery().catch(() => null),
      ]);

    const rxSec = Array.isArray(netStats)
      ? netStats.reduce((sum, n) => sum + (n.rx_sec || 0), 0)
      : 0;
    const txSec = Array.isArray(netStats)
      ? netStats.reduce((sum, n) => sum + (n.tx_sec || 0), 0)
      : 0;

    const rSec = diskIo && typeof diskIo.rIO_sec === 'number' ? diskIo.rIO_sec : 0;
    const wSec = diskIo && typeof diskIo.wIO_sec === 'number' ? diskIo.wIO_sec : 0;
    const primaryGpu = graphics?.controllers?.[0];
    const ramTotalGB = mem ? Number((mem.total / 1024 ** 3).toFixed(1)) : 0;
    const ramUsedGB = mem ? Number((mem.active / 1024 ** 3).toFixed(1)) : 0;
    const ramPercent = mem && mem.total > 0 ? Math.round((mem.active / mem.total) * 100) : 0;

    latest = {
      timestampMs: Date.now(),
      cpu: load ? Math.round(load.currentLoad) : 0,
      cpuSpeedGHz: speed ? Number((speed.avg || 0).toFixed(2)) : 0,
      coreLoads: load?.cpus ? load.cpus.map((c) => Math.round(c.load)) : [],
      cpuTempC: temp && typeof temp.main === 'number' && temp.main > 0 ? Math.round(temp.main) : null,
      ramPercent,
      ramUsedGB,
      ramTotalGB,
      diskActive: Math.min(100, Math.round(Math.max(0, (rSec + wSec) / 50))),
      diskReadMBs: Number((Math.max(0, rSec) / 256).toFixed(1)),
      diskWriteMBs: Number((Math.max(0, wSec) / 256).toFixed(1)),
      netDownMbps: Number(((Math.max(0, rxSec) * 8) / 1_000_000).toFixed(2)),
      netUpMbps: Number(((Math.max(0, txSec) * 8) / 1_000_000).toFixed(2)),
      gpu: typeof primaryGpu?.utilizationGpu === 'number' ? Math.round(primaryGpu.utilizationGpu) : 0,
      gpuTempC: typeof primaryGpu?.temperatureGpu === 'number' && primaryGpu.temperatureGpu > 0
        ? Math.round(primaryGpu.temperatureGpu)
        : null,
      batteryPercent: battery?.hasBattery ? Math.round(battery.percent) : null,
      batteryDrainW: battery?.hasBattery && typeof battery.voltage === 'number' ? null : null,
      batteryCharging: battery?.hasBattery ? Boolean(battery.isCharging) : null,
    };

    onSnapshotCb?.(latest);
    onThresholdsCb?.(latest);
  } catch (e) {
    logger.warn('metrics', `Sampling failed: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    polling = false;
  }
  return latest;
}

export const metricsService = {
  getLatest: async (): Promise<LiveMetricsSnapshot> => {
    if (latest.coreLoads.length === 0) return sampleOnce();
    return latest;
  },
  sampleNow: sampleOnce,
  start(
    onSnapshot: (s: LiveMetricsSnapshot) => void,
    initialIntervalMs = 1000,
    onThresholds?: (s: LiveMetricsSnapshot) => void,
  ): void {
    onSnapshotCb = onSnapshot;
    onThresholdsCb = onThresholds ?? null;
    intervalMs = Math.max(500, Math.min(10000, initialIntervalMs));
    this.stop();
    void sampleOnce();
    timer = setInterval(() => void sampleOnce(), intervalMs);
  },
  setIntervalMs(ms: number): number {
    intervalMs = Math.max(500, Math.min(10000, Math.round(ms)));
    if (timer) {
      clearInterval(timer);
      timer = setInterval(() => void sampleOnce(), intervalMs);
    }
    return intervalMs;
  },
  stop(): void {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  },
};
