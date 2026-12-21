import type { DiskPilotDesktopApi } from '../electron/shared/apiContract';

export interface PreloadStatus {
  loaded: boolean;
  loadedAt: string;
  platform: string;
  error: string | null;
}

declare global {
  interface Window {
    api?: DiskPilotDesktopApi;
    __diskpilotPreload?: PreloadStatus;
  }
}

export {};
