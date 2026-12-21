import type {
  ArrangeBatch,
  ArrangePreviewItem,
  ArrangeRule,
  ExplorerMetadata,
  FileEntry,
  FileTag,
  SavedSearch,
  SmartCollection,
  TransferJob,
} from '../types';
import type { VfsNode } from '../types/vfs';
import { EMPTY_EXPLORER_METADATA } from '../lib/catalog';
import { getDesktopApi, invokeOr, invokeStrict } from '../lib/desktop';

export function realEntryToFileEntry(e: {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  isDir: boolean;
  ext: string;
  type: string;
  sizeBytes: number;
  modified: string;
}): FileEntry {
  return {
    id: e.id,
    name: e.name,
    path: e.path,
    parentPath: e.parentPath,
    isDir: e.isDir,
    ext: e.ext,
    type: e.type,
    sizeBytes: e.sizeBytes,
    modified: e.modified,
    tags: [],
  };
}

export function realEntryToVfsNode(e: {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  isDir: boolean;
  ext: string;
  sizeBytes: number;
  modified: string;
  hidden: boolean;
  readOnly: boolean;
}): VfsNode {
  return {
    id: e.id,
    name: e.name,
    path: e.path,
    parentPath: e.parentPath,
    kind: e.isDir ? 'folder' : 'file',
    ext: e.ext,
    size: e.sizeBytes,
    modified: e.modified,
    created: e.modified,
    accessed: e.modified,
    attrs: {
      hidden: e.hidden,
      system: false,
      readOnly: e.readOnly,
    },
    tags: [],
  };
}

export const filesApi = {
  getQuickAccess: () =>
    invokeOr((api) => api.files.getQuickAccess(), null),
  listFiles: async (): Promise<FileEntry[]> => {
    const entries = await invokeOr((api) => api.files.getRecentFiles(50), []);
    return entries.map(realEntryToFileEntry);
  },
  listDirectory: (folderPath: string, includeHidden = false) =>
    invokeOr((api) => api.files.list(folderPath, includeHidden), []),
  mkdir: (parentPath: string, name: string) =>
    invokeStrict((api) => api.files.mkdir(parentPath, name)),
  rename: (targetPath: string, newName: string) =>
    invokeStrict((api) => api.files.rename(targetPath, newName)),
  trash: (paths: string[]) =>
    invokeStrict((api) => api.files.trash(paths)),
  deletePermanent: (paths: string[]) =>
    invokeStrict((api) => api.files.deletePermanent(paths)),
  openPath: (targetPath: string) =>
    invokeStrict((api) => api.files.openPath(targetPath)),
  revealInExplorer: (targetPath: string) =>
    invokeStrict((api) => api.files.revealInExplorer(targetPath)),
  pickFolder: (title?: string) =>
    invokeOr((api) => api.files.pickFolder(title), null),
  pickFile: (title?: string) =>
    invokeOr((api) => api.files.pickFile(title), null),
  getSavedSearches: (): Promise<SavedSearch[]> =>
    invokeOr((api) => api.files.getSavedSearches() as Promise<{ ok: boolean; data?: SavedSearch[] }>, []),
  saveSavedSearches: (items: SavedSearch[]) =>
    invokeStrict((api) => api.files.saveSavedSearches(items)),
  getTags: (): Promise<FileTag[]> =>
    invokeOr((api) => api.files.getTags() as Promise<{ ok: boolean; data?: FileTag[] }>, []),
  getCollections: (): Promise<SmartCollection[]> =>
    invokeOr((api) => api.files.getCollections() as Promise<{ ok: boolean; data?: SmartCollection[] }>, []),
  getArrangeRules: (): Promise<ArrangeRule[]> =>
    invokeOr((api) => api.files.getArrangeRules() as Promise<{ ok: boolean; data?: ArrangeRule[] }>, []),
  saveArrangeRules: (rules: ArrangeRule[]) =>
    invokeStrict((api) => api.files.saveArrangeRules(rules)),
  getArrangeRule: async (id: string): Promise<ArrangeRule | null> => {
    const rules = await filesApi.getArrangeRules();
    return rules.find((r) => r.id === id) ?? null;
  },
  getArrangePreview: (rules?: ArrangeRule[]): Promise<ArrangePreviewItem[]> =>
    invokeOr((api) => api.files.previewArrange(rules) as Promise<{ ok: boolean; data?: ArrangePreviewItem[] }>, []),
  applyArrange: (moves: ArrangePreviewItem[]) =>
    invokeStrict((api) => api.files.applyArrange(moves)),
  undoArrange: (batchId: string) =>
    invokeStrict((api) => api.files.undoArrange(batchId)),
  getArrangeHistory: (): Promise<ArrangeBatch[]> =>
    invokeOr((api) => api.files.getArrangeHistory() as Promise<{ ok: boolean; data?: ArrangeBatch[] }>, []),
  getTransfers: (): Promise<TransferJob[]> => Promise.resolve([]),
  getExplorerMetadata: async (): Promise<ExplorerMetadata> => {
    const qa = await invokeOr((api) => api.files.getQuickAccess(), null);
    if (!qa) return EMPTY_EXPLORER_METADATA;
    return {
      ...EMPTY_EXPLORER_METADATA,
      defaultTabs: qa.downloads ? [{ id: 'tab-1', path: qa.downloads }] : [],
      defaultNewTabPath: qa.home || qa.downloads,
      defaultOtherPanePath: qa.documents || qa.home,
      defaultDesktopPath: qa.desktop,
      defaultDocsPath: qa.documents,
      defaultUserRoot: qa.home,
    };
  },
  getCollectionItems(collectionId: string, nodes: VfsNode[]): VfsNode[] {
    const files = nodes.filter(
      (n) =>
        n.kind !== 'folder' &&
        !n.inRecycleBin &&
        !n.attrs.system &&
        !/\.(zip|7z|rar|iso)$/i.test(n.path),
    );
    switch (collectionId) {
      case 'col-1':
        return files.filter((n) => n.path.includes('\\Downloads\\') && n.size >= 50 * 1024 * 1024);
      case 'col-2':
        return files.filter(
          (n) =>
            n.tags.includes('Finance') ||
            (/\.(pdf|xlsx|xls)$/i.test(n.name) && n.path.includes('\\Invoices\\')),
        );
      case 'col-3':
        return files.filter(
          (n) =>
            n.size > 20 * 1024 * 1024 &&
            (n.path.includes('\\Pictures\\') ||
              n.path.includes('\\Videos\\') ||
              /\.(raw|dng)$/i.test(n.name)),
        );
      case 'col-4':
        return files.filter((n) => /\.(zip|7z|rar)$/i.test(n.name));
      case 'col-5':
        return files.filter((n) => !!n.lockedBy);
      case 'col-6':
        return files.filter((n) => n.path.includes('\\Downloads\\') && /\.(exe|msi|iso)$/i.test(n.name));
      default:
        return [];
    }
  },
  async vfsList(folderPath: string, includeHidden = false): Promise<VfsNode[]> {
    const api = getDesktopApi();
    if (!api) return [];
    const res = await api.files.list(folderPath, includeHidden);
    if (!res.ok || !res.data) return [];
    return res.data.map(realEntryToVfsNode);
  },
  async testLocationConnection(host: string): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
    const api = getDesktopApi();
    if (!api) return { ok: false, error: 'Desktop app required.' };
    const res = await api.network.pingOnce(host.trim());
    if (!res.ok || !res.data?.ok) {
      return { ok: false, error: res.error || `Unable to reach ${host}.` };
    }
    return { ok: true, latencyMs: res.data.latencyMs ?? undefined };
  },
  async computeHash(filePath: string, algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'BLAKE3'): Promise<string> {
    const mapped = algo === 'BLAKE3' ? 'SHA-512' : algo;
    return invokeStrict((api) => api.files.computeHash(filePath, mapped));
  },
  async testArchiveIntegrity(archivePath: string): Promise<{ ok: boolean; message: string; details: string[] }> {
    return invokeStrict((api) => api.files.testArchive(archivePath));
  },
};
