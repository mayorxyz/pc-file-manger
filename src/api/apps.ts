import { mockDebloatApps, mockInstalledApps } from '../mock/domains';
import { mockDelay } from './_delay';

export const appsApi = {
  getInstalled: () => mockDelay(mockInstalledApps),
  getApp: (id: string) => mockDelay(mockInstalledApps.find((a) => a.id === id) ?? mockInstalledApps[0]),
  getDebloat: () => mockDelay(mockDebloatApps),
};
