import os from 'node:os';
import si from 'systeminformation';
import { store } from './storeService';
import { runPowerShell, runPowerShellJson } from '../utils/execSafe';
import { logger } from '../utils/logger';

function formatUptime(sec: number): string {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export const systemService = {
  async getOverview() {
    const [osInfo, system, cpu, mem, graphics, battery, time, temp, diskLayout, fsSizes, bios, memLayout] =
      await Promise.all([
        si.osInfo().catch(() => null),
        si.system().catch(() => null),
        si.cpu().catch(() => null),
        si.mem().catch(() => null),
        si.graphics().catch(() => null),
        si.battery().catch(() => null),
        si.time().catch(() => ({ uptime: os.uptime() })),
        si.cpuTemperature().catch(() => null),
        si.diskLayout().catch(() => []),
        si.fsSize().catch(() => []),
        si.bios().catch(() => null),
        si.memLayout().catch(() => []),
      ]);

    const memTotalGB = mem ? Math.round(mem.total / 1024 ** 3) : Math.round(os.totalmem() / 1024 ** 3);
    const primaryGpu = graphics?.controllers?.[0];
    const primaryDisplay = graphics?.displays?.[0];
    const primaryDisk = diskLayout[0];
    const populatedSlots = memLayout.filter((s) => (s.size ?? 0) > 0).length;
    const batteryHealth =
      battery?.hasBattery && battery.maxCapacity && battery.designedCapacity
        ? Math.min(100, Math.round((battery.maxCapacity / battery.designedCapacity) * 100))
        : null;

    const fullModel = [system?.manufacturer, system?.model].filter(Boolean).join(' ') || os.type();
    const cpuFull = cpu ? `${cpu.manufacturer} ${cpu.brand}`.trim() : os.cpus()[0]?.model || 'Unknown CPU';
    const gpuFull = primaryGpu?.model || 'Integrated graphics';
    const biosVer = bios?.version || 'Unavailable';
    const totalStorageGB = fsSizes.reduce((s, f) => s + (f.size || 0), 0) / 1024 ** 3;
    const storageLabel = primaryDisk
      ? `${Math.round((primaryDisk.size || 0) / 1024 ** 3)} GB ${primaryDisk.name || primaryDisk.type || 'Disk'}`
      : totalStorageGB > 0
        ? `${Math.round(totalStorageGB)} GB`
        : 'Unavailable';

    const cacheLabel = cpu?.cache
      ? `L1 ${Math.round((cpu.cache.l1d || 0) / 1024)} KB · L2 ${Math.round((cpu.cache.l2 || 0) / 1024)} KB · L3 ${Math.round((cpu.cache.l3 || 0) / 1024 ** 2)} MB`
      : 'Unavailable';

    const overview = {
      deviceName: osInfo?.hostname || os.hostname(),
      model: fullModel,
      shortModel: system?.model || os.type(),
      os: [osInfo?.distro, osInfo?.release].filter(Boolean).join(' ') || os.version(),
      osShort: osInfo?.distro
        ? osInfo.distro.replace(/^Microsoft\s+/i, '').trim()
        : osInfo?.platform || process.platform,
      build: osInfo?.build || os.release(),
      uptime: formatUptime(time?.uptime ?? os.uptime()),
      cpu: cpuFull,
      cpuShort: cpu?.brand || cpuFull,
      cpuCoresLabel: cpu ? `${cpu.physicalCores} cores / ${cpu.cores} threads` : `${os.cpus().length} threads`,
      cpuBaseBoost: cpu
        ? `${cpu.speed || 0} GHz${cpu.speedMax ? ` / ${cpu.speedMax} GHz` : ''}`
        : 'Unavailable',
      cpuCache: cacheLabel,
      cpuSocket: cpu?.socket || 'Unavailable',
      cpuTdp: '—',
      cpuVirt: cpu?.virtualization ? 'Enabled' : 'Unknown',
      memory: `${memTotalGB} GB`,
      memoryShort: memLayout[0]?.type ? `${memTotalGB} GB ${memLayout[0].type}` : `${memTotalGB} GB`,
      memoryInstalledGB: memTotalGB,
      memoryMaxGB: memTotalGB,
      memorySlotsSummary: memLayout.length > 0 ? `${populatedSlots} of ${memLayout.length} slots used` : 'Unavailable',
      gpu: gpuFull,
      gpuShort: gpuFull,
      gpuDriver: primaryGpu?.driverVersion || 'Unavailable',
      gpuDriverDateLabel: primaryGpu?.driverDate || 'Unavailable',
      gpuDriverYear: primaryGpu?.driverDate ? primaryGpu.driverDate.slice(0, 4) : '—',
      primaryPanel: primaryDisplay
        ? `${primaryDisplay.resolutionX ?? 0}×${primaryDisplay.resolutionY ?? 0}`
        : 'Unavailable',
      storage: storageLabel,
      biosVersion: biosVer,
      biosShort: biosVer,
      biosVendor: bios?.vendor || 'Unavailable',
      biosReleaseDate: bios?.releaseDate || 'Unavailable',
      smbiosVersion: bios?.revision || 'Unavailable',
      bootMode: osInfo?.uefi === true ? 'UEFI' : osInfo?.uefi === false ? 'Legacy BIOS' : 'Unknown',
      secureBoot: 'Check Windows 11 tab',
      tpmVersion: 'Check Windows 11 tab',
      vtX: cpu?.virtualization ? 'Enabled' : 'Unknown',
      batteryHealth: batteryHealth ?? 0,
      batteryCycles: battery?.cycleCount ?? 0,
      ssdWear: 0,
      ssdTbwWritten: 0,
      tempsC: temp?.main && temp.main > 0 ? Math.round(temp.main) : 0,
      tempsStatus: temp?.main && temp.main > 80 ? 'Hot' : temp?.main && temp.main > 0 ? 'Normal' : 'N/A',
      serial: system?.serial || 'Unavailable',
      diskCount: diskLayout.length,
      volumeCount: fsSizes.length,
    };

    // Track hardware baseline changes persistently
    const snapshot: Record<string, string> = {
      cpu: overview.cpu,
      memory: overview.memory,
      gpu: overview.gpu,
      disks: String(diskLayout.length),
      os: overview.build,
    };
    const prev = store.get('hardwareBaseline');
    if (prev) {
      const log = store.get('hardwareLog') ?? [];
      for (const [k, v] of Object.entries(snapshot)) {
        if (prev[k] && prev[k] !== v) {
          log.unshift({
            id: `hw-${Date.now()}-${k}`,
            date: new Date().toISOString().slice(0, 10),
            component: k.toUpperCase(),
            change: 'Changed',
            detail: `${prev[k]} → ${v}`,
          });
        }
      }
      store.set('hardwareLog', log.slice(0, 200));
    }
    store.set('hardwareBaseline', snapshot);

    return overview;
  },

  async getBios() {
    const bios = await si.bios().catch(() => null);
    const settings = [
      { key: 'Vendor', value: bios?.vendor || 'Unavailable' },
      { key: 'Version', value: bios?.version || 'Unavailable' },
      { key: 'Release date', value: bios?.releaseDate || 'Unavailable' },
      { key: 'Revision', value: bios?.revision || 'Unavailable' },
    ];
    return { settings, vendorKeys: [] };
  },

  async getMemorySlots() {
    const layout = await si.memLayout().catch(() => []);
    return layout.map((slot, i) => ({
      id: `slot-${i + 1}`,
      slot: slot.bank || `Slot ${i + 1}`,
      sizeGB: slot.size ? Math.round(slot.size / 1024 ** 3) : 0,
      type: slot.type || 'Unknown',
      speedMTs: slot.clockSpeed || 0,
      manufacturer: slot.manufacturer || 'Unknown',
      partNumber: slot.partNum || 'Unknown',
      formFactor: slot.formFactor || 'Unknown',
      populated: slot.size > 0,
    }));
  },

  async getBatteryInfo() {
    const b = await si.battery().catch(() => null);
    if (!b || !b.hasBattery) {
      return {
        hasBattery: false,
        percent: 0,
        currentPercent: 0,
        isCharging: false,
        chargingStatus: 'AC power (no battery)',
        designCapacityMWh: 0,
        fullChargeMWh: 0,
        cycleCount: 0,
        cyclesUsed: 0,
        cyclesMax: 0,
        healthPct: 0,
        healthPercent: 0,
        chemistry: 'AC Power / No battery',
        chargeThreshold: 'N/A',
        currentVoltage: '—',
        projectedReplacement: 'N/A',
        wearData: [],
        drainRows: [],
        dailyCycle: [],
        history: [],
      };
    }
    const design = b.designedCapacity || 0;
    const full = b.maxCapacity || 0;
    const health = design > 0 ? Math.min(100, Math.round((full / design) * 100)) : 0;
    const pct = Math.round(b.percent || 0);
    const chargingStatus = b.isCharging
      ? 'Charging'
      : b.acConnected
        ? 'Plugged in'
        : 'On battery';
    return {
      hasBattery: true,
      percent: pct,
      currentPercent: pct,
      isCharging: Boolean(b.isCharging),
      chargingStatus,
      designCapacityMWh: design,
      fullChargeMWh: full,
      cycleCount: b.cycleCount || 0,
      cyclesUsed: b.cycleCount || 0,
      cyclesMax: 1000,
      healthPct: health,
      healthPercent: health,
      chemistry: b.type || 'Li-ion',
      chargeThreshold: '100%',
      currentVoltage: typeof b.voltage === 'number' && b.voltage > 0 ? `${b.voltage.toFixed(2)} V` : '—',
      projectedReplacement: health >= 80 ? 'Healthy' : health >= 60 ? 'Monitor wear' : 'Consider replacing',
      wearData: [],
      drainRows: [],
      dailyCycle: [],
      history: [],
    };
  },

  async getDisplays() {
    const g = await si.graphics().catch(() => null);
    const displays = g?.displays ?? [];
    return displays.map((d, i) => ({
      id: `disp-${i}`,
      name: d.model || `Display ${i + 1}`,
      w: d.resolutionX || 0,
      h: d.resolutionY || 0,
      refreshHz: d.currentRefreshRate || 60,
      external: !d.builtin,
      primary: Boolean(d.main),
      connection: d.connection || 'Unknown',
    }));
  },

  async getHardwareLog() {
    return store.get('hardwareLog') ?? [];
  },

  async getUpgradeItems() {
    const [memLayout, diskLayout] = await Promise.all([
      si.memLayout().catch(() => []),
      si.diskLayout().catch(() => []),
    ]);
    const emptySlots = memLayout.filter((s) => !s.size || s.size === 0).length;
    const items: { id: string; component: string; status: string; detail: string }[] = [];
    if (emptySlots > 0) {
      items.push({
        id: 'upg-ram',
        component: 'Memory',
        status: 'Available slot',
        detail: `${emptySlots} empty RAM slot(s) detected.`,
      });
    }
    if (diskLayout.some((d) => d.type === 'HD')) {
      items.push({
        id: 'upg-ssd',
        component: 'Storage',
        status: 'Upgrade recommended',
        detail: 'Mechanical HDD detected; switching to NVMe/SATA SSD improves responsiveness.',
      });
    }
    return items;
  },

  async getWin11Checks() {
    const [cpu, mem, fsSizes, osInfo] = await Promise.all([
      si.cpu().catch(() => null),
      si.mem().catch(() => null),
      si.fsSize().catch(() => []),
      si.osInfo().catch(() => null),
    ]);
    const ramGB = mem ? mem.total / 1024 ** 3 : 0;
    const sysDisk = fsSizes[0];
    const sysDiskGB = sysDisk ? sysDisk.size / 1024 ** 3 : 0;

    let secureBoot: boolean | null = null;
    let tpmReady: boolean | null = null;
    if (process.platform === 'win32') {
      const sb = await runPowerShell('Confirm-SecureBootUEFI', 5000);
      if (sb.ok) secureBoot = sb.stdout.trim().toLowerCase() === 'true';
      const tpm = await runPowerShellJson<{ TpmReady?: boolean }>(
        'Get-Tpm | Select-Object TpmReady | ConvertTo-Json',
        {},
        6000,
      );
      if (tpm.ok && typeof tpm.data.TpmReady === 'boolean') tpmReady = tpm.data.TpmReady;
    }

    return [
      { id: 'w11-cpu', label: 'Processor cores', required: '2+ cores, 64-bit', actual: cpu ? `${cpu.physicalCores} cores` : 'Unknown', pass: (cpu?.physicalCores ?? 0) >= 2 },
      { id: 'w11-ram', label: 'Memory (RAM)', required: '4 GB minimum', actual: `${Math.round(ramGB)} GB`, pass: ramGB >= 3.8 },
      { id: 'w11-disk', label: 'System storage', required: '64 GB minimum', actual: `${Math.round(sysDiskGB)} GB`, pass: sysDiskGB >= 64 },
      { id: 'w11-sb', label: 'Secure Boot', required: 'Enabled', actual: secureBoot === null ? 'Unavailable (needs Windows/Admin)' : secureBoot ? 'Enabled' : 'Disabled', pass: secureBoot === true },
      { id: 'w11-tpm', label: 'TPM 2.0', required: 'Ready', actual: tpmReady === null ? 'Unavailable (needs Windows/Admin)' : tpmReady ? 'Ready' : 'Not ready', pass: tpmReady === true },
      { id: 'w11-arch', label: 'Architecture', required: 'x64 / ARM64', actual: osInfo?.arch || process.arch, pass: ['x64', 'arm64'].includes(process.arch) },
    ];
  },

  async rebootToFirmware(): Promise<{ ok: boolean; scheduled: boolean; error?: string; needsAdmin?: boolean }> {
    if (process.platform !== 'win32') {
      return { ok: false, scheduled: false, error: 'Firmware reboot is only supported on Windows.' };
    }
    const res = await runPowerShell('shutdown.exe /r /fw /t 5', 8000);
    if (!res.ok) {
      logger.warn('system', `Firmware reboot failed: ${res.stderr}`);
      return { ok: false, scheduled: false, error: res.stderr, needsAdmin: res.needsAdmin };
    }
    return { ok: true, scheduled: true };
  },
};
