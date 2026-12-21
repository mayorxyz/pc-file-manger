import type { DownloadItem, DownloadSettings } from '../types';
import { EMPTY_DOWNLOAD_SETTINGS } from '../lib/catalog';
import { invokeOr, invokeStrict } from '../lib/desktop';

export const downloadsApi = {
  getDownloads: (): Promise<DownloadItem[]> =>
    invokeOr((api) => api.downloads.list() as Promise<{ ok: boolean; data?: DownloadItem[] }>, []),
  getSettings: (): Promise<DownloadSettings> =>
    invokeOr((api) => api.downloads.getSettings() as Promise<{ ok: boolean; data?: DownloadSettings }>, EMPTY_DOWNLOAD_SETTINGS),
  saveSettings: (settings: DownloadSettings) =>
    invokeStrict((api) => api.downloads.saveSettings(settings)),
  add: (input: { url: string; destination: string; connections: number; startNow: boolean }) =>
    invokeStrict((api) => api.downloads.add(input) as Promise<{ ok: boolean; data?: DownloadItem; error?: string }>),
  action: (
    id: string,
    action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove' | 'open' | 'reveal',
    alsoDeleteFile?: boolean,
  ) => invokeStrict((api) => api.downloads.action(id, action, alsoDeleteFile)),
};
