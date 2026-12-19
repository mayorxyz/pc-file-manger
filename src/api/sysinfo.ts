import { mockHardwareLog } from '../mock/domains';
import { mockDrives } from '../mock/storage';
import { mockDelay } from './_delay';

export const sysinfoApi = {
  getOverview: () =>
    mockDelay({
      deviceName: 'DESKTOP-ALEX-X1',
      model: 'ThinkPad X1 Carbon Gen 11',
      os: 'Windows 11 Pro 24H2 (Build 26100.2605)',
      uptime: '6h 25m',
      cpu: 'Intel Core i7-1365U (10C / 12T)',
      memory: '16 GB LPDDR5-6400',
      gpu: 'Intel Iris Xe Graphics',
      storage: '256 GB NVMe + 1 TB SATA HDD',
      batteryHealth: 86,
      ssdWear: 4,
      tempsStatus: 'Normal (41 °C)',
    }),
  getHardwareLog: () => mockDelay(mockHardwareLog),
  getDrivesHealth: () => mockDelay(mockDrives),
};
