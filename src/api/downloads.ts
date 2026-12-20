import { mockDownloads, mockDownloadSettings } from '../mock/downloads';
import type { DownloadItem, DownloadSettings } from '../types';
import { mockDelay } from './_delay';

export const downloadsApi = {
  getDownloads: (): Promise<DownloadItem[]> =>
    mockDelay(
      mockDownloads.map((d) => ({
        ...d,
        partPercents: [...d.partPercents],
        speedHistory: [...d.speedHistory],
      })),
    ),
  getSettings: (): Promise<DownloadSettings> =>
    mockDelay({
      ...mockDownloadSettings,
      sortRules: mockDownloadSettings.sortRules.map((r) => ({
        ...r,
        extensions: [...r.extensions],
      })),
    }),
};
