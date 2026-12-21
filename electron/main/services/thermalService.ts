import si from 'systeminformation';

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
        ...(cpuTempC !== null ? [{ id: 'cpu-pkg', name: 'CPU Package', tempC: cpuTempC, maxC: temp?.max ?? 100 }] : []),
        ...(gpuTempC !== null ? [{ id: 'gpu-core', name: gpuCtrl?.model || 'GPU Core', tempC: gpuTempC, maxC: 95 }] : []),
      ],
      fans: [],
      topApps,
      note: cpuTempC === null && gpuTempC === null
        ? 'No thermal sensors exposed by OS/hardware without an external sensor driver.'
        : undefined,
    };
  },
};
