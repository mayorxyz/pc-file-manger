import type { LeftoverAppGroup, LeftoverItem } from '../types';
import { invokeOr, invokeStrict } from '../lib/desktop';

export const leftoversApi = {
  scan: (): Promise<{ groups: LeftoverAppGroup[]; items: LeftoverItem[] }> =>
    invokeOr(
      (api) =>
        api.storage.scanLeftovers() as Promise<{
          ok: boolean;
          data?: { groups: LeftoverAppGroup[]; items: LeftoverItem[] };
        }>,
      { groups: [], items: [] },
    ),
  getGroups: async (): Promise<LeftoverAppGroup[]> => (await leftoversApi.scan()).groups,
  getItems: async (): Promise<LeftoverItem[]> => (await leftoversApi.scan()).items,
  clean: (itemIds: string[], backupRegistry = true) =>
    invokeStrict((api) => api.storage.cleanLeftovers(itemIds, backupRegistry)),
};
