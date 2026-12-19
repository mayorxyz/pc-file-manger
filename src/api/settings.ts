import { mockDelay } from './_delay';

export const settingsApi = {
  getProtectedPaths: () =>
    mockDelay([
      'C:\\Windows',
      'C:\\Windows\\System32',
      'C:\\Program Files\\Windows Defender',
      'C:\\Users\\alex\\.ssh',
      'C:\\Boot',
    ]),
  getAdminFeatures: () =>
    mockDelay([
      'Clean Windows Update cache (SoftwareDistribution)',
      'Toggle third-party system services and startup tasks',
      'Modify Windows Firewall outbound rules',
      'Read raw SMART attributes from NVMe/SATA controllers',
      'Reboot directly into UEFI / BIOS firmware setup',
    ]),
};
