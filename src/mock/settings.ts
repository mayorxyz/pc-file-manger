import type { SettingsAboutInfo } from '../types';

export const mockProtectedPaths: string[] = [
  'C:\\Windows',
  'C:\\Windows\\System32',
  'C:\\Program Files\\Windows Defender',
  'C:\\Users\\alex\\.ssh',
  'C:\\Boot',
];

export const mockAdminFeatures: string[] = [
  'Clean Windows Update cache (SoftwareDistribution)',
  'Toggle third-party system services and startup tasks',
  'Modify Windows Firewall outbound rules',
  'Read raw SMART attributes from NVMe/SATA controllers',
  'Reboot directly into UEFI / BIOS firmware setup',
];

export const mockDefaultExclusions: string[] = [
  'C:\\Windows',
  'C:\\Program Files\\Windows Defender',
  'C:\\Users\\alex\\.ssh',
];

export const mockAboutInfo: SettingsAboutInfo = {
  productName: 'DiskPilot Desktop Utility',
  description: 'A calm, local-first workstation cockpit for storage, live performance, network hygiene, and file organization.',
  buildChannel: 'Preview',
  buildNote: 'Interactive UI prototype',
  desktopTarget: 'Tauri 2',
  desktopTargetNote: 'Rust + WebView2 backend ready',
  dataSource: 'Mock',
  dataSourceNote: 'src/mock/ via src/api/',
};
