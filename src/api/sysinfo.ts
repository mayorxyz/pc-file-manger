import type {
  BatteryInfo,
  BiosSettingItem,
  BiosVendorKey,
  DisplayDevice,
  DriveInfo,
  HardwareLogEvent,
  MemorySlotInfo,
  SystemOverview,
  UpgradeItem,
  Win11CheckItem,
} from '../types';
import { invokeOr, invokeStrict } from '../lib/desktop';

const EMPTY_OVERVIEW: SystemOverview = {
  deviceName: '—',
  model: 'Desktop app required',
  shortModel: '—',
  os: '—',
  osShort: '—',
  build: '—',
  uptime: '—',
  cpu: '—',
  cpuShort: '—',
  cpuCoresLabel: '—',
  cpuBaseBoost: '—',
  cpuCache: '—',
  cpuSocket: '—',
  cpuTdp: '—',
  cpuVirt: '—',
  memory: '—',
  memoryShort: '—',
  memoryInstalledGB: 0,
  memoryMaxGB: 0,
  memorySlotsSummary: '—',
  gpu: '—',
  gpuShort: '—',
  gpuDriver: '—',
  gpuDriverDateLabel: '—',
  gpuDriverYear: '—',
  primaryPanel: '—',
  storage: '—',
  biosVersion: '—',
  biosShort: '—',
  biosVendor: '—',
  biosReleaseDate: '—',
  smbiosVersion: '—',
  bootMode: '—',
  secureBoot: '—',
  tpmVersion: '—',
  vtX: '—',
  batteryHealth: 0,
  batteryCycles: 0,
  ssdWear: 0,
  ssdTbwWritten: 0,
  tempsC: 0,
  tempsStatus: 'Unavailable',
};

const EMPTY_BATTERY: BatteryInfo = {
  currentPercent: 0,
  chargingStatus: 'Plugged in',
  healthPercent: 0,
  fullChargeMWh: 0,
  designCapacityMWh: 0,
  cyclesUsed: 0,
  cyclesMax: 0,
  chemistry: '—',
  chargeThreshold: '—',
  currentVoltage: '—',
  projectedReplacement: '—',
  wearData: [],
  drainRows: [],
  dailyCycle: [],
};

const BIOS_VENDOR_KEYS: BiosVendorKey[] = [
  { brand: 'ASUS', key: 'F2 / Del' },
  { brand: 'Dell', key: 'F2' },
  { brand: 'HP', key: 'F10' },
  { brand: 'Lenovo', key: 'F1 / F2' },
  { brand: 'MSI / Gigabyte', key: 'Del' },
  { brand: 'Acer', key: 'F2' },
];

export const sysinfoApi = {
  getOverview: (): Promise<SystemOverview> =>
    invokeOr((api) => api.system.getOverview() as Promise<{ ok: boolean; data?: SystemOverview }>, EMPTY_OVERVIEW),
  getBiosSettings: (): Promise<BiosSettingItem[]> =>
    invokeOr((api) => api.system.getBios() as Promise<{ ok: boolean; data?: BiosSettingItem[] }>, []),
  getBiosVendorKeys: (): Promise<BiosVendorKey[]> => Promise.resolve(BIOS_VENDOR_KEYS),
  getMemorySlots: (): Promise<MemorySlotInfo[]> =>
    invokeOr((api) => api.system.getMemorySlots() as Promise<{ ok: boolean; data?: MemorySlotInfo[] }>, []),
  getBatteryInfo: (): Promise<BatteryInfo> =>
    invokeOr((api) => api.system.getBatteryInfo() as Promise<{ ok: boolean; data?: BatteryInfo }>, EMPTY_BATTERY),
  getDisplays: (): Promise<DisplayDevice[]> =>
    invokeOr((api) => api.system.getDisplays() as Promise<{ ok: boolean; data?: DisplayDevice[] }>, []),
  getUpgradeItems: (): Promise<UpgradeItem[]> =>
    invokeOr((api) => api.system.getUpgradeItems() as Promise<{ ok: boolean; data?: UpgradeItem[] }>, []),
  getWin11Checks: (): Promise<Win11CheckItem[]> =>
    invokeOr((api) => api.system.getWin11Checks() as Promise<{ ok: boolean; data?: Win11CheckItem[] }>, []),
  getHardwareLog: (): Promise<HardwareLogEvent[]> =>
    invokeOr((api) => api.system.getHardwareLog() as Promise<{ ok: boolean; data?: HardwareLogEvent[] }>, []),
  getDrivesHealth: (): Promise<DriveInfo[]> =>
    invokeOr((api) => api.storage.getDrives() as Promise<{ ok: boolean; data?: DriveInfo[] }>, []),
  rebootToFirmware: () => invokeStrict((api) => api.system.rebootToFirmware()),
};
