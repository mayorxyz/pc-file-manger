import type { ThermalSnapshot } from '../types';

function makeSeries(base: number, spread: number, phase: number, length = 60): number[] {
  return Array.from({ length }, (_, i) => {
    const wave = Math.sin((i + phase) * 0.24) * spread * 0.65 + Math.cos((i + phase) * 0.11) * spread * 0.35;
    return Math.round((base + wave) * 10) / 10;
  });
}

export const mockThermalSnapshot: ThermalSnapshot = {
  cpuLimitDefaultC: 85,
  ssdLimitDefaultC: 60,
  sensors: [
    { key: 'cpu', label: 'CPU', currentC: 62, normalMaxC: 68, highC: 82, defaultLimitC: 85, history60s: makeSeries(61, 4.5, 2) },
    { key: 'gpu', label: 'GPU', currentC: 54, normalMaxC: 65, highC: 80, defaultLimitC: 85, history60s: makeSeries(53, 3.2, 11) },
    { key: 'ssd', label: 'SSD', currentC: 41, normalMaxC: 50, highC: 60, defaultLimitC: 60, history60s: makeSeries(41, 1.4, 5) },
    { key: 'battery', label: 'Battery', currentC: 33, normalMaxC: 38, highC: 45, defaultLimitC: 45 },
  ],
  fans: [
    { id: 'fan-cpu', name: 'CPU fan', rpm: 2480, maxRpm: 4800 },
    { id: 'fan-gpu', name: 'GPU fan', rpm: 1920, maxRpm: 4600 },
    { id: 'fan-case', name: 'Exhaust fan', rpm: 950, maxRpm: 2600 },
  ],
  heatApps: [
    { id: 'ha-1', name: 'Docker Desktop', cpuPercent: 28, gpuPercent: 4, heatSharePercent: 34 },
    { id: 'ha-2', name: 'Brave Browser', cpuPercent: 18, gpuPercent: 12, heatSharePercent: 26 },
    { id: 'ha-3', name: 'Visual Studio Code', cpuPercent: 14, gpuPercent: 3, heatSharePercent: 18 },
    { id: 'ha-4', name: 'Windows Search Indexer', cpuPercent: 9, gpuPercent: 0, heatSharePercent: 12 },
    { id: 'ha-5', name: 'Desktop Window Manager', cpuPercent: 4, gpuPercent: 11, heatSharePercent: 10 },
  ],
  hourlyHistory: Array.from({ length: 24 }, (_, idx) => {
    const hour = `${String(idx).padStart(2, '0')}:00`;
    const active = idx >= 8 && idx <= 22;
    const peak = idx >= 13 && idx <= 17;
    const cpuC = peak ? 69 + (idx % 4) : active ? 56 + (idx % 5) : 41 + (idx % 3);
    const gpuC = peak ? 58 + (idx % 3) : active ? 48 + (idx % 4) : 37 + (idx % 2);
    const ssdC = peak ? 44 + (idx % 2) : active ? 39 + (idx % 3) : 33 + (idx % 2);
    const batteryC = active ? 32 + (idx % 3) : 28 + (idx % 2);
    const fanRpm = peak ? 3150 + (idx % 3) * 140 : active ? 2200 + (idx % 4) * 110 : 920 + (idx % 3) * 80;
    return { hour, cpuC, gpuC, ssdC, batteryC, fanRpm };
  }),
};
