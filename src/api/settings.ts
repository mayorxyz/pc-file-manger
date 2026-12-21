import type { SettingsAboutInfo } from '../types';
import { ABOUT_INFO, ADMIN_FEATURES, DEFAULT_EXCLUSIONS, DEFAULT_PROTECTED_PATHS } from '../lib/catalog';
import { invokeOr, invokeStrict } from '../lib/desktop';

export const settingsApi = {
  getProtectedPaths: (): Promise<string[]> => Promise.resolve([...DEFAULT_PROTECTED_PATHS]),
  getAdminFeatures: (): Promise<string[]> => Promise.resolve([...ADMIN_FEATURES]),
  getDefaultExclusions: (): Promise<string[]> => Promise.resolve([...DEFAULT_EXCLUSIONS]),
  getAboutInfo: async (): Promise<SettingsAboutInfo> => {
    const info = await invokeOr((api) => api.app.getInfo(), null);
    if (!info) return ABOUT_INFO;
    return {
      ...ABOUT_INFO,
      buildNote: `v${info.version} · ${info.platform} ${info.arch}${info.isElevated ? ' · Admin' : ''}`,
    };
  },
  getAll: () => invokeOr((api) => api.settings.getAll(), {}),
  set: (key: string, value: unknown) => invokeStrict((api) => api.settings.set(key, value)),
  reset: () => invokeStrict((api) => api.settings.reset()),
};
