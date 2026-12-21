import si from 'systeminformation';

const cpuHistory: number[] = [];
const gpuHistory: number[] = [];
const MAX_HISTORY = 60;

export const thermalService = {
  async getSnapshot() {
    const [temp, graphics, procs] = await Promise.all([
      si.cpuTemperature().catch(() => null),
      si.graphics().catch(() => null),
      si.processes().catch(() => null),
    ]);

    const cpuTempC = temp && typeof temp.main === 'number' && temp.main > 0 ? Math.round(temp.main) : null;
    const gpuCtrl = graphics?.controllers?.[0];
    const gpuTempC = typeof gpuCtrl?.temperatureGpu === 'number' && gpuCtrl.temperatureGpu > 0
      ? Math.round(gpuCtrl.temperatureGpu)
      : null;

    if (cpuTempC !== null) {
      cpuHistory.push(cpuTempC);
      if (cpuHistory.length > MAX_HISTORY) cpuHistory.shift();
    }
    if (gpuTempC !== null) {
      gpuHistory.push(gpuTempC);
      if (gpuHistory.length > MAX_HISTORY) gpuHistory.shift();
    }

    const topApps = (procs?.list ?? [])
      .sort((a, b) => b.cpu - a.cpu)
      .slice(0, 6)
      .map((p) => ({
        pid: p.pid,
        name: p.name,
        cpuPct: Number((p.cpu || 0).toFixed(1)),
        estimatedImpact: p.cpu > 25 ? 'High' : p.cpu > 10 ? 'Moderate' : 'Low',
      }));

    return {
      supported: cpuTempC !== null || gpuTempC !== null,
      timestamp: new Date().toISOString(),
      sensors: [
        ...(cpuTempC !== null
          ? [{ id: 'cpu-pkg', key: 'cpu', label: 'CPU Package', name: 'CPU Package', currentC: cpuTempC, tempC: cpuTempC, maxC: temp?.max ?? 100, history60s: [...cpuHistory] }]
          : []),
        ...(gpuTempC !== null
          ? [{ id: 'gpu-core', key: 'gpu', label: gpuCtrl?.model || 'GPU Core', name: gpuCtrl?.model || 'GPU Core', currentC: gpuTempC, tempC: gpuTempC, maxC: 95, history60s: [...gpuHistory] }]
          : []),
      ],
      fans: [],
      topApps,
      note: cpuTempC === null && gpuTempC === null
        ? 'No thermal sensors exposed by OS/hardware without an external sensor driver.'
        : undefined,
    };
  },
};
