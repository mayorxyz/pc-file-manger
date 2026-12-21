import type { DiskPilotDesktopApi } from '../electron/shared/apiContract';

declare global {
  interface Window {
    api?: DiskPilotDesktopApi;
  }
}

export {};
