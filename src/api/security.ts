import type {
  PermissionEntry,
  SecurityConfig,
  StartupEntry,
  UsbDevice,
  VaultFolder,
} from '../types';
import { EMPTY_SECURITY_CONFIG } from '../lib/catalog';
import { invokeOr, invokeStrict } from '../lib/desktop';

export const securityApi = {
  getStartupAudit: (): Promise<StartupEntry[]> =>
    invokeOr((api) => api.security.getStartupAudit() as Promise<{ ok: boolean; data?: StartupEntry[] }>, []),
  getPermissions: (): Promise<PermissionEntry[]> =>
    invokeOr((api) => api.security.getPermissions() as Promise<{ ok: boolean; data?: PermissionEntry[] }>, []),
  getUsbDevices: (): Promise<UsbDevice[]> =>
    invokeOr((api) => api.security.getUsbDevices() as Promise<{ ok: boolean; data?: UsbDevice[] }>, []),
  ejectUsb: (devicePath: string) => invokeStrict((api) => api.security.ejectUsb(devicePath)),
  getVaults: (): Promise<VaultFolder[]> =>
    invokeOr((api) => api.security.getVaults() as Promise<{ ok: boolean; data?: VaultFolder[] }>, []),
  createVault: (name: string, folderPath: string, password: string) =>
    invokeStrict((api) => api.security.createVault(name, folderPath, password)),
  toggleVaultLock: (id: string, password: string) =>
    invokeStrict((api) => api.security.toggleVaultLock(id, password)),
  getConfig: (): Promise<SecurityConfig> => Promise.resolve(EMPTY_SECURITY_CONFIG),
};
