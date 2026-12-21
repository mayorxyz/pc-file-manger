import type { DebloatApp, InstalledApp } from '../types';
import { invokeOr, invokeStrict } from '../lib/desktop';

export const appsApi = {
  getInstalled: (): Promise<InstalledApp[]> =>
    invokeOr((api) => api.apps.getInstalled() as Promise<{ ok: boolean; data?: InstalledApp[] }>, []),
  getApp: async (id: string): Promise<InstalledApp | null> => {
    const list = await appsApi.getInstalled();
    return list.find((a) => a.id === id) ?? null;
  },
  getUpdates: () => invokeOr((api) => api.apps.getUpdates(), []),
  uninstall: (id: string, name: string) => invokeStrict((api) => api.apps.uninstall(id, name)),
  getDebloat: (): Promise<DebloatApp[]> =>
    invokeOr((api) => api.apps.getDebloatList() as Promise<{ ok: boolean; data?: DebloatApp[] }>, []),
  removeDebloat: (packageNames: string[]) => invokeStrict((api) => api.apps.removeDebloat(packageNames)),
};
