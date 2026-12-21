import type {
  AnalyzedFileRow,
  DevCacheProject,
  DriveInfo,
  DriveWipeConfig,
  DuplicateGroup,
  FolderSummary,
  JunkCategory,
  RecycleItem,
  StorageCategoryBreakdown,
  StorageDayPoint,
  StorageForecastMeta,
  StorageForecastPoint,
} from '../types';
import { invokeOr, invokeStrict } from '../lib/desktop';

const EMPTY_FORECAST_META: StorageForecastMeta = {
  weeksRemaining: 0,
  projectedFullDate: '—',
  dailyGrowthGB: 0,
  scenarioExtraWeeks: 0,
  reclaimableTargetGB: 0,
  driveId: '',
};

const EMPTY_TREE: FolderSummary = {
  id: 'empty-root',
  name: 'No scan yet',
  path: '',
  sizeBytes: 0,
  itemCount: 0,
  percentOfParent: 100,
  modified: '—',
  growth30d: [],
  children: [],
};

export interface CleanupOverviewData {
  reclaimableBytes: number;
  candidateFiles: number;
  safeQuickCleanBytes: number;
  safeQuickCleanFiles: number;
  oldUnusedBytes: number;
  largeFilesCount: number;
  freeDeltaWeekGB: number;
  reclaimDeltaGB: number;
  dailyGrowthShortGB: number;
  segments: { label: string; value: number; color: string }[];
  devCacheSubtitle: string;
  recycleSubtitle: string;
}

export const storageApi = {
  getDrives: (): Promise<DriveInfo[]> =>
    invokeOr((api) => api.storage.getDrives() as Promise<{ ok: boolean; data?: DriveInfo[] }>, []),
  getDrive: async (id: string): Promise<DriveInfo | null> => {
    const drives = await storageApi.getDrives();
    return drives.find((d) => d.id === id) ?? drives[0] ?? null;
  },
  getStorage30Days: (): Promise<StorageDayPoint[]> =>
    invokeOr((api) => api.storage.getHistory30Days() as Promise<{ ok: boolean; data?: StorageDayPoint[] }>, []),
  getLargestFolders: (): Promise<FolderSummary[]> =>
    invokeOr((api) => api.storage.getLargestFolders() as Promise<{ ok: boolean; data?: FolderSummary[] }>, []),
  getFolderTree: async (): Promise<FolderSummary> => {
    const last = await invokeOr(
      (api) => api.storage.getLastAnalyzeResult() as Promise<{ ok: boolean; data?: { tree?: FolderSummary } | null }>,
      null,
    );
    return last?.tree ?? EMPTY_TREE;
  },
  getTopFiles: async (): Promise<AnalyzedFileRow[]> => {
    const last = await invokeOr(
      (api) => api.storage.getLastAnalyzeResult() as Promise<{ ok: boolean; data?: { largestFiles?: AnalyzedFileRow[] } | null }>,
      null,
    );
    return last?.largestFiles ?? [];
  },
  startAnalyze: (rootPath: string) => invokeStrict((api) => api.storage.startAnalyze(rootPath)),
  cancelAnalyze: (scanId: string) => invokeStrict((api) => api.storage.cancelAnalyze(scanId)),
  getJunkCategories: (): Promise<JunkCategory[]> =>
    invokeOr((api) => api.storage.scanJunk() as Promise<{ ok: boolean; data?: JunkCategory[] }>, []),
  getJunkCategory: async (ruleId: string): Promise<JunkCategory | null> => {
    const cats = await storageApi.getJunkCategories();
    return cats.find((j) => j.id === ruleId) ?? null;
  },
  cleanJunk: (categoryIds: string[], permanent = false) =>
    invokeStrict((api) => api.storage.cleanJunk(categoryIds, permanent)),
  getDuplicateGroups: (): Promise<DuplicateGroup[]> => Promise.resolve([]),
  getDuplicateGroup: async (_groupId: string): Promise<DuplicateGroup | null> => null,
  startDuplicateScan: (rootPath: string, minBytes?: number) =>
    invokeStrict((api) => api.storage.startDuplicateScan(rootPath, minBytes)),
  cancelDuplicateScan: (scanId: string) =>
    invokeStrict((api) => api.storage.cancelDuplicateScan(scanId)),
  getDevCaches: (rootPath?: string): Promise<DevCacheProject[]> =>
    invokeOr((api) => api.storage.getDevCaches(rootPath) as Promise<{ ok: boolean; data?: DevCacheProject[] }>, []),
  getRecycleItems: (): Promise<RecycleItem[]> =>
    invokeOr((api) => api.storage.listRecycleBin() as Promise<{ ok: boolean; data?: RecycleItem[] }>, []),
  emptyRecycleBin: () => invokeStrict((api) => api.storage.emptyRecycleBin()),
  getStorageBreakdown: (): Promise<StorageCategoryBreakdown[]> =>
    invokeOr((api) => api.storage.getBreakdown() as Promise<{ ok: boolean; data?: StorageCategoryBreakdown[] }>, []),
  getForecast: (): Promise<{ points: StorageForecastPoint[]; meta: StorageForecastMeta }> =>
    invokeOr(
      (api) =>
        api.storage.getForecast() as Promise<{
          ok: boolean;
          data?: { points: StorageForecastPoint[]; meta: StorageForecastMeta };
        }>,
      { points: [], meta: EMPTY_FORECAST_META },
    ),
  getDriveWipeConfigs: (): Promise<DriveWipeConfig[]> => Promise.resolve([]),
  getCleanupOverview: async (): Promise<CleanupOverviewData> => {
    const [junk, caches, recycle, forecast] = await Promise.all([
      storageApi.getJunkCategories(),
      storageApi.getDevCaches(),
      storageApi.getRecycleItems(),
      storageApi.getForecast(),
    ]);
    const junkBytes = junk.reduce((s, c) => s + c.sizeBytes, 0);
    const junkFiles = junk.reduce((s, c) => s + c.fileCount, 0);
    const safeJunk = junk.filter((c) => c.risk === 'Safe');
    const safeQuickCleanBytes = safeJunk.reduce((s, c) => s + c.sizeBytes, 0);
    const safeQuickCleanFiles = safeJunk.reduce((s, c) => s + c.fileCount, 0);
    const cacheBytes = caches.reduce((s, c) => s + c.sizeBytes, 0);
    const recycleBytes = recycle.reduce((s, c) => s + c.sizeBytes, 0);
    const reclaimableBytes = junkBytes + cacheBytes + recycleBytes;
    const dailyGrowth = forecast.meta.dailyGrowthGB || 0;
    return {
      reclaimableBytes,
      candidateFiles: junkFiles + recycle.length,
      safeQuickCleanBytes,
      safeQuickCleanFiles,
      oldUnusedBytes: 0,
      largeFilesCount: 0,
      freeDeltaWeekGB: Number((dailyGrowth * 7).toFixed(1)),
      reclaimDeltaGB: 0,
      dailyGrowthShortGB: Number(dailyGrowth.toFixed(2)),
      segments: [
        { label: 'Junk', value: junkBytes, color: 'var(--status-warn)' },
        { label: 'Dev caches', value: cacheBytes, color: 'var(--accent-primary)' },
        { label: 'Recycle Bin', value: recycleBytes, color: 'var(--text-tertiary)' },
      ].filter((seg) => seg.value > 0),
      devCacheSubtitle: caches.length > 0 ? `${caches.length} project caches found` : 'Scan a folder to detect caches',
      recycleSubtitle: recycle.length > 0 ? `${recycle.length} items in Recycle Bin` : 'Recycle Bin empty or desktop app required',
    };
  },
};
