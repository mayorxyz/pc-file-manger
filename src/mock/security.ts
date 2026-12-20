import type { PermissionEntry, SecurityConfig, UsbDevice, VaultFolder } from '../types';
import { MB } from '../lib/format';

export const mockPermissions: PermissionEntry[] = [
  { id: 'pm-1', app: 'Microsoft Teams', camera: 'Today, 08:50', microphone: 'Today, 08:50', location: null },
  { id: 'pm-2', app: 'Brave Browser', camera: '2026-12-14', microphone: '2026-12-14', location: 'Yesterday' },
  { id: 'pm-3', app: 'Weather Widget', camera: null, microphone: null, location: 'Today, 09:01' },
  { id: 'pm-4', app: 'OBS Studio', camera: '2026-12-08', microphone: '2026-12-08', location: null },
];

export const mockUsbDevices: UsbDevice[] = [
  { id: 'usb-1', name: 'SanDisk Ultra Flair', vendor: 'SanDisk', letter: 'E:', capacityGB: 64, status: 'Connected', lastSeen: 'Connected now', serial: '4C530001241012118204' },
  { id: 'usb-2', name: 'Logitech Receiver', vendor: 'Logitech', status: 'Connected', lastSeen: 'Connected now', serial: 'HID-LOGI-0842' },
  { id: 'usb-3', name: 'Kingston DataTraveler', vendor: 'Kingston', capacityGB: 32, status: 'History', lastSeen: '2026-12-09', serial: '001CC0EC34A1' },
];

export const mockVaults: VaultFolder[] = [
  { id: 'vl-1', name: 'Identity & Legal', path: 'C:\\Users\\alex\\Vaults\\Legal', sizeBytes: 342 * MB, fileCount: 28, locked: true, lastAccessed: '2026-12-10' },
  { id: 'vl-2', name: 'API Recovery Keys', path: 'C:\\Users\\alex\\Vaults\\Keys', sizeBytes: 4.2 * MB, fileCount: 11, locked: true, lastAccessed: '2026-12-16' },
];

export const mockSecurityConfig: SecurityConfig = {
  vaultRootPath: 'C:\\Users\\alex\\Vaults',
  usbScanDrive: 'E:',
  autorunBlockedDefault: true,
};
