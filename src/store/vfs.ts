import { create } from 'zustand';
import {
  buildSeedNodes,
  buildStressFolderNodes,
  INITIAL_LOCATIONS,
  INITIAL_RENAME_PRESETS,
  INITIAL_TRANSFERS,
} from '../mock/files/seed';
import { getExt, joinWinPath, parentOfPath } from '../lib/path';
import { useUiStore } from './ui';
import type {
  ClipboardHistoryEntry,
  CloudSyncStatus,
  RenamePreset,
  VfsHistoryEntry,
  VfsLocation,
  VfsNode,
  VfsSimulatedError,
  VfsTransferJob,
} from '../types/vfs';
import { GB, MB } from '../lib/format';

export interface PinnedBookmark {
  id: string;
  label: string;
  path: string;
}

export interface VfsOpResult {
  ok: boolean;
  batchId?: string;
  createdIds?: string[];
  error?: VfsSimulatedError;
}

interface VfsSnapshot {
  nodes: VfsNode[];
}

interface VfsState {
  nodes: VfsNode[];
  locations: VfsLocation[];
  history: VfsHistoryEntry[];
  undoSnapshots: Record<string, VfsSnapshot>;
  redoStack: VfsHistoryEntry[];
  redoSnapshots: Record<string, VfsSnapshot>;
  transfers: VfsTransferJob[];
  clipboard: { mode: 'copy' | 'cut'; ids: string[]; paths: string[] } | null;
  clipboardHistory: ClipboardHistoryEntry[];
  pinned: PinnedBookmark[];
  recentFiles: string[];
  frequentFolders: string[];
  renamePresets: RenamePreset[];
  stressLoaded: boolean;
  mountedIsoPath: string | null;
  phoneRecentTransfers: { id: string; file: string; size: number; time: string }[];

  // Helpers
  resetVfs: () => void;
  loadStressFolder: () => void;
  listChildren: (folderPath: string, includeHidden?: boolean) => VfsNode[];
  getById: (id: string) => VfsNode | undefined;
  getByPath: (path: string) => VfsNode | undefined;

  // Core operations
  createFolder: (parentPath: string, name: string) => VfsOpResult;
  createFile: (parentPath: string, name: string, content?: string) => VfsOpResult;
  createLink: (parentPath: string, name: string, targetPath: string, linkType: 'symbolic' | 'hard' | 'junction') => VfsOpResult;
  rename: (id: string, newName: string) => VfsOpResult;
  batchRename: (renames: { id: string; newName: string }[]) => VfsOpResult;
  copy: (ids: string[], destDir: string, mode?: 'copy' | 'keep_both' | 'replace') => VfsOpResult;
  move: (ids: string[], destDir: string, mode?: 'replace' | 'keep_both') => VfsOpResult;
  duplicate: (ids: string[]) => VfsOpResult;
  deleteToRecycle: (ids: string[]) => VfsOpResult;
  deletePermanent: (ids: string[]) => VfsOpResult;
  restoreFromRecycle: (ids: string[]) => VfsOpResult;
  shred: (ids: string[], passes: number) => VfsOpResult;
  compress: (ids: string[], destDir: string, archiveName: string, level: number, opts?: { password?: string; deleteOriginals?: boolean }) => VfsOpResult;
  extract: (archiveId: string, destDir: string, selectedChildIds?: string[], createSubfolder?: boolean) => VfsOpResult;
  encrypt: (ids: string[]) => VfsOpResult;
  decrypt: (id: string) => VfsOpResult;
  updateAttrs: (id: string, attrs: Partial<VfsNode['attrs']>) => void;
  saveContent: (id: string, content: string) => void;
  toggleTag: (ids: string[], tag: string) => void;
  releaseLock: (id: string) => void;
  setCloudAvailability: (ids: string[], status: CloudSyncStatus) => void;

  // History
  undo: () => VfsHistoryEntry | null;
  redo: () => VfsHistoryEntry | null;
  undoToEntry: (entryId: string) => void;

  // Clipboard & Navigation
  setClipboard: (mode: 'copy' | 'cut', ids: string[]) => void;
  recordRecentFile: (path: string) => void;
  recordFrequentFolder: (path: string) => void;
  addPinned: (label: string, path: string) => void;
  renamePinned: (id: string, label: string) => void;
  removePinned: (id: string) => void;
  movePinned: (id: string, dir: -1 | 1) => void;

  // Locations & Drives
  addLocation: (loc: Omit<VfsLocation, 'id'>) => VfsLocation;
  setLocationStatus: (id: string, status: VfsLocation['status']) => void;
  mountIso: (isoPath: string) => void;
  unmountIso: () => void;
  ejectUsb: () => void;
  reconnectUsb: () => void;

  // Transfers
  addTransfer: (job: Omit<VfsTransferJob, 'id'>) => VfsTransferJob;
  updateTransfer: (id: string, partial: Partial<VfsTransferJob>) => void;
  removeTransfer: (id: string) => void;
  reorderTransfer: (id: string, dir: -1 | 1) => void;
  tickTransfers: () => void;
  resolveTransferConflicts: (id: string, decisions: Record<string, 'replace' | 'skip' | 'keep_both'>) => void;

  // Presets & Phone send
  addRenamePreset: (preset: Omit<RenamePreset, 'id'>) => void;
  addPhoneTransfer: (file: string, size: number) => void;
}

const nowTime = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

let opCounter = 1;
const nextBatchId = () => `batch-${Date.now()}-${opCounter++}`;
const nextId = (p: string) => `${p}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

function uniqueName(existingNames: Set<string>, desired: string): string {
  if (!existingNames.has(desired.toLowerCase())) return desired;
  const dot = desired.lastIndexOf('.');
  const base = dot > 0 ? desired.slice(0, dot) : desired;
  const ext = dot > 0 ? desired.slice(dot) : '';
  let i = 1;
  while (existingNames.has(`${base} (${i})${ext}`.toLowerCase())) i++;
  return `${base} (${i})${ext}`;
}

function maybeSimulateError(path: string): VfsSimulatedError | null {
  if (!useUiStore.getState().simulateErrors) return null;
  if (Math.random() > 0.05) return null;
  const pool: VfsSimulatedError[] = [
    { code: 'E_BUSY', title: 'File in use', message: 'Another process currently holds a handle to this file.', path, retryable: true, needsAdmin: false },
    { code: 'E_ACCESS', title: 'Access denied', message: 'Administrator privileges are required to modify this location.', path, retryable: true, needsAdmin: true },
    { code: 'E_PATHLEN', title: 'Path too long', message: 'The destination path exceeds the 260-character Windows limit.', path, retryable: false, needsAdmin: false },
    { code: 'E_DISKFULL', title: 'Disk full', message: 'There is not enough free space on the destination volume.', path, retryable: true, needsAdmin: false },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

const DEFAULT_PINNED: PinnedBookmark[] = [
  { id: 'pin-desk', label: 'Desktop', path: 'C:\\Users\\Mayor\\Desktop' },
  { id: 'pin-docs', label: 'Documents', path: 'C:\\Users\\Mayor\\Documents' },
  { id: 'pin-down', label: 'Downloads', path: 'C:\\Users\\Mayor\\Downloads' },
  { id: 'pin-pics', label: 'Pictures', path: 'C:\\Users\\Mayor\\Pictures' },
  { id: 'pin-vids', label: 'Videos', path: 'C:\\Users\\Mayor\\Videos' },
  { id: 'pin-music', label: 'Music', path: 'C:\\Users\\Mayor\\Music' },
  { id: 'pin-proj', label: 'Projects', path: 'C:\\Users\\Mayor\\Projects' },
];

const DEFAULT_RECENT = [
  'C:\\Users\\Mayor\\Documents\\release_notes_v2.md',
  'C:\\Users\\Mayor\\Documents\\report.xlsx',
  'C:\\Users\\Mayor\\Downloads\\project.zip',
  'C:\\Users\\Mayor\\Documents\\inventory.csv',
  'C:\\Users\\Mayor\\Videos\\video.mp4',
];

const DEFAULT_FREQUENT = [
  'C:\\Users\\Mayor\\Downloads',
  'C:\\Users\\Mayor\\Projects\\diskpilot',
  'C:\\Users\\Mayor\\Documents\\Invoices',
  'C:\\Users\\Mayor\\Pictures',
];

const INITIAL_HISTORY: VfsHistoryEntry[] = [
  {
    id: 'vh-seed-1',
    batchId: 'seed-1',
    timestamp: 'Today, 08:42',
    operation: 'Compress',
    label: 'Compressed 48 items → project.zip',
    source: 'C:\\Users\\Mayor\\Projects\\diskpilot',
    destination: 'C:\\Users\\Mayor\\Downloads\\project.zip',
    sizeBytes: 184 * MB,
    undoable: false,
  },
  {
    id: 'vh-seed-2',
    batchId: 'seed-2',
    timestamp: 'Yesterday, 18:10',
    operation: 'Copy',
    label: 'Copied 12 files to D:\\Backup\\Documents',
    source: 'C:\\Users\\Mayor\\Documents\\Backup',
    destination: 'D:\\Backup\\Documents',
    sizeBytes: 64 * MB,
    undoable: false,
  },
];

const COMPRESS_RATIO: Record<string, number> = {
  pdf: 0.42,
  doc: 0.4,
  docx: 0.4,
  xlsx: 0.4,
  pptx: 0.45,
  txt: 0.25,
  md: 0.25,
  json: 0.22,
  csv: 0.24,
  ts: 0.26,
  tsx: 0.26,
  js: 0.27,
  py: 0.25,
  html: 0.26,
  png: 0.97,
  jpg: 0.98,
  jpeg: 0.98,
  mp4: 0.98,
  mkv: 0.98,
  zip: 0.99,
};

export function estimateCompressedSize(nodes: VfsNode[], level: number): number {
  const levelFactor = level === 0 ? 1 : level === 1 ? 1.12 : level === 2 ? 1 : 0.88;
  return Math.round(
    nodes.reduce((sum, n) => {
      const baseRatio = COMPRESS_RATIO[n.ext] ?? 0.65;
      const eff = level === 0 ? 1 : Math.min(1, baseRatio * levelFactor);
      return sum + Math.max(256, n.size * eff);
    }, 0),
  );
}

export const useVfsStore = create<VfsState>((set, get) => {
  const commit = (
    entry: Omit<VfsHistoryEntry, 'id' | 'batchId' | 'timestamp'>,
    updater: (nodes: VfsNode[]) => VfsNode[],
    createdIds?: string[],
    overrideIrreversible = false,
  ): VfsOpResult => {
    const prevNodes = get().nodes;
    const nextNodes = updater(prevNodes);
    const batchId = nextBatchId();
    const histEntry: VfsHistoryEntry = {
      ...entry,
      id: nextId('vh'),
      batchId,
      timestamp: nowTime(),
      irreversible: overrideIrreversible || entry.irreversible,
      undoable: overrideIrreversible ? false : entry.undoable,
    };

    set((s) => ({
      nodes: nextNodes,
      history: [histEntry, ...s.history].slice(0, 80),
      undoSnapshots: histEntry.undoable
        ? { ...s.undoSnapshots, [histEntry.id]: { nodes: prevNodes } }
        : s.undoSnapshots,
      redoStack: [],
      redoSnapshots: {},
    }));
    return { ok: true, batchId, createdIds };
  };

  return {
    nodes: buildSeedNodes(),
    locations: INITIAL_LOCATIONS,
    history: INITIAL_HISTORY,
    undoSnapshots: {},
    redoStack: [],
    redoSnapshots: {},
    transfers: INITIAL_TRANSFERS,
    clipboard: null,
    clipboardHistory: [],
    pinned: DEFAULT_PINNED,
    recentFiles: DEFAULT_RECENT,
    frequentFolders: DEFAULT_FREQUENT,
    renamePresets: INITIAL_RENAME_PRESETS,
    stressLoaded: false,
    mountedIsoPath: null,
    phoneRecentTransfers: [
      { id: 'pt-1', file: 'field_photos_dec.zip', size: 412 * MB, time: 'Today, 09:14' },
    ],

    resetVfs: () =>
      set({
        nodes: buildSeedNodes(),
        locations: INITIAL_LOCATIONS,
        history: INITIAL_HISTORY,
        undoSnapshots: {},
        redoStack: [],
        redoSnapshots: {},
        transfers: INITIAL_TRANSFERS,
        clipboard: null,
        stressLoaded: false,
        mountedIsoPath: null,
      }),

    loadStressFolder: () => {
      if (get().stressLoaded) return;
      const extra = buildStressFolderNodes();
      set((s) => ({ nodes: [...s.nodes, ...extra], stressLoaded: true }));
    },

    listChildren: (folderPath, includeHidden = false) => {
      const clean = folderPath.replace(/\\+$/, '') === 'E:' ? 'E:\\' : folderPath.replace(/\\+$/, '');
      // Handle mounted virtual drive F:\ mapped to mounted ISO
      const mountedIso = get().mountedIsoPath;
      let target = clean;
      if (mountedIso && (clean === 'F:' || clean === 'F:\\' || clean.startsWith('F:\\'))) {
        target = clean === 'F:' || clean === 'F:\\' ? mountedIso : `${mountedIso}\\${clean.slice(3)}`;
      }
      return get().nodes.filter((n) => {
        if (n.inRecycleBin) return false;
        const nParent = n.parentPath.replace(/\\+$/, '') === 'E:' ? 'E:\\' : n.parentPath.replace(/\\+$/, '');
        if (nParent.toLowerCase() !== target.toLowerCase()) return false;
        if (!includeHidden && n.attrs.hidden) return false;
        return true;
      });
    },

    getById: (id) => get().nodes.find((n) => n.id === id),
    getByPath: (p) => get().nodes.find((n) => n.path.toLowerCase() === p.replace(/\\+$/, '').toLowerCase() && !n.inRecycleBin),

    createFolder: (parentPath, name) => {
      const err = maybeSimulateError(parentPath);
      if (err) return { ok: false, error: err };
      const existing = new Set(get().listChildren(parentPath, true).map((n) => n.name.toLowerCase()));
      const finalName = uniqueName(existing, name.trim() || 'New folder');
      const fullPath = joinWinPath(parentPath, finalName);
      const id = nextId('dir');
      const node: VfsNode = {
        id,
        name: finalName,
        path: fullPath,
        parentPath,
        kind: 'folder',
        ext: '',
        size: 0,
        created: nowTime(),
        modified: nowTime(),
        accessed: nowTime(),
        attrs: { hidden: false, readOnly: false, system: false },
        tags: [],
      };
      return commit(
        {
          operation: 'Create folder',
          label: `Created folder ${finalName}`,
          source: parentPath,
          destination: fullPath,
          sizeBytes: 0,
          undoable: true,
        },
        (nodes) => [node, ...nodes],
        [id],
      );
    },

    createFile: (parentPath, name, content = '') => {
      const err = maybeSimulateError(parentPath);
      if (err) return { ok: false, error: err };
      const existing = new Set(get().listChildren(parentPath, true).map((n) => n.name.toLowerCase()));
      const finalName = uniqueName(existing, name.trim() || 'New Text Document.txt');
      const fullPath = joinWinPath(parentPath, finalName);
      const id = nextId('f');
      const node: VfsNode = {
        id,
        name: finalName,
        path: fullPath,
        parentPath,
        kind: 'file',
        ext: getExt(finalName),
        size: Math.max(content.length, 0),
        created: nowTime(),
        modified: nowTime(),
        accessed: nowTime(),
        attrs: { hidden: false, readOnly: false, system: false },
        tags: [],
        content,
      };
      return commit(
        {
          operation: 'Create file',
          label: `Created ${finalName}`,
          source: parentPath,
          destination: fullPath,
          sizeBytes: node.size,
          undoable: true,
        },
        (nodes) => [node, ...nodes],
        [id],
      );
    },

    createLink: (parentPath, name, targetPath, linkType) => {
      const err = maybeSimulateError(parentPath);
      if (err) return { ok: false, error: err };
      const existing = new Set(get().listChildren(parentPath, true).map((n) => n.name.toLowerCase()));
      const finalName = uniqueName(existing, name.trim());
      const fullPath = joinWinPath(parentPath, finalName);
      const id = nextId('lnk');
      const node: VfsNode = {
        id,
        name: finalName,
        path: fullPath,
        parentPath,
        kind: linkType === 'hard' ? 'file' : 'link',
        ext: getExt(finalName),
        size: 1024,
        created: nowTime(),
        modified: nowTime(),
        accessed: nowTime(),
        attrs: { hidden: false, readOnly: false, system: false },
        tags: [],
        targetPath,
        linkType,
      };
      return commit(
        {
          operation: 'Create link',
          label: `Created ${linkType} link ${finalName}`,
          source: targetPath,
          destination: fullPath,
          sizeBytes: 0,
          undoable: true,
        },
        (nodes) => [node, ...nodes],
        [id],
      );
    },

    rename: (id, newName) => {
      const target = get().getById(id);
      if (!target) return { ok: false };
      const err = maybeSimulateError(target.path);
      if (err) return { ok: false, error: err };
      const oldPath = target.path;
      const newPath = joinWinPath(target.parentPath, newName);
      return commit(
        {
          operation: 'Rename',
          label: `Renamed ${target.name} → ${newName}`,
          source: oldPath,
          destination: newPath,
          sizeBytes: target.size,
          undoable: true,
        },
        (nodes) =>
          nodes.map((n) => {
            if (n.id === id) return { ...n, name: newName, path: newPath, ext: n.kind === 'folder' ? '' : getExt(newName), modified: nowTime() };
            if (n.path.startsWith(`${oldPath}\\`)) {
              const suffix = n.path.slice(oldPath.length);
              const nextP = `${newPath}${suffix}`;
              return { ...n, path: nextP, parentPath: parentOfPath(nextP) };
            }
            return n;
          }),
      );
    },

    batchRename: (renames) => {
      if (renames.length === 0) return { ok: true };
      const map = new Map(renames.map((r) => [r.id, r.newName]));
      return commit(
        {
          operation: 'Batch rename',
          label: `Batch renamed ${renames.length} items`,
          source: `${renames.length} items`,
          destination: `${renames.length} renamed`,
          sizeBytes: 0,
          undoable: true,
        },
        (nodes) =>
          nodes.map((n) => {
            const nextName = map.get(n.id);
            if (!nextName) return n;
            const newPath = joinWinPath(n.parentPath, nextName);
            return {
              ...n,
              name: nextName,
              path: newPath,
              ext: n.kind === 'folder' ? '' : getExt(nextName),
              modified: nowTime(),
            };
          }),
      );
    },

    copy: (ids, destDir, mode = 'keep_both') => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return { ok: false };
      const err = maybeSimulateError(destDir);
      if (err) return { ok: false, error: err };
      const existingNames = new Set(get().listChildren(destDir, true).map((n) => n.name.toLowerCase()));
      const created: VfsNode[] = [];
      const replacePaths = new Set<string>();
      const totalSize = items.reduce((s, n) => s + n.size, 0);

      items.forEach((item) => {
        const finalName = mode === 'replace' ? item.name : uniqueName(existingNames, item.name);
        existingNames.add(finalName.toLowerCase());
        const fullPath = joinWinPath(destDir, finalName);
        if (mode === 'replace') replacePaths.add(fullPath.toLowerCase());
        created.push({
          ...item,
          id: nextId('cp'),
          name: finalName,
          path: fullPath,
          parentPath: destDir,
          modified: nowTime(),
          lockedBy: undefined,
        });
      });

      return commit(
        {
          operation: 'Copy',
          label: `Copied ${items.length} item${items.length > 1 ? 's' : ''} to ${destDir}`,
          source: items.length === 1 ? items[0].path : `${items.length} items`,
          destination: destDir,
          sizeBytes: totalSize,
          undoable: true,
        },
        (nodes) => [...created, ...nodes.filter((n) => !replacePaths.has(n.path.toLowerCase()))],
        created.map((c) => c.id),
      );
    },

    move: (ids, destDir, mode = 'keep_both') => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return { ok: false };
      const err = maybeSimulateError(items[0].path);
      if (err) return { ok: false, error: err };
      const existingNames = new Set(get().listChildren(destDir, true).map((n) => n.name.toLowerCase()));
      const totalSize = items.reduce((s, n) => s + n.size, 0);
      const idMap = new Map<string, { oldPath: string; newPath: string; newName: string }>();

      items.forEach((item) => {
        const finalName = mode === 'replace' ? item.name : uniqueName(existingNames, item.name);
        existingNames.add(finalName.toLowerCase());
        idMap.set(item.id, { oldPath: item.path, newPath: joinWinPath(destDir, finalName), newName: finalName });
      });

      return commit(
        {
          operation: 'Move',
          label: `Moved ${items.length} item${items.length > 1 ? 's' : ''} to ${destDir}`,
          source: items.length === 1 ? items[0].path : `${items.length} items`,
          destination: destDir,
          sizeBytes: totalSize,
          undoable: true,
        },
        (nodes) =>
          nodes.map((n) => {
            const direct = idMap.get(n.id);
            if (direct) return { ...n, name: direct.newName, path: direct.newPath, parentPath: destDir, modified: nowTime() };
            for (const info of idMap.values()) {
              if (n.path.startsWith(`${info.oldPath}\\`)) {
                const nextP = `${info.newPath}${n.path.slice(info.oldPath.length)}`;
                return { ...n, path: nextP, parentPath: parentOfPath(nextP) };
              }
            }
            return n;
          }),
      );
    },

    duplicate: (ids) => {
      const first = get().getById(ids[0]);
      if (!first) return { ok: false };
      return get().copy(ids, first.parentPath, 'keep_both');
    },

    deleteToRecycle: (ids) => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return { ok: false };
      const err = maybeSimulateError(items[0].path);
      if (err) return { ok: false, error: err };
      const idSet = new Set(ids);
      const totalSize = items.reduce((s, n) => s + n.size, 0);
      return commit(
        {
          operation: 'Delete',
          label: `Moved ${items.length} item${items.length > 1 ? 's' : ''} to Recycle Bin`,
          source: items.length === 1 ? items[0].path : `${items.length} items`,
          destination: 'Recycle Bin',
          sizeBytes: totalSize,
          undoable: true,
        },
        (nodes) =>
          nodes.map((n) => (idSet.has(n.id) ? { ...n, inRecycleBin: true, originalPath: n.path } : n)),
      );
    },

    deletePermanent: (ids) => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return { ok: false };
      const idSet = new Set(ids);
      const totalSize = items.reduce((s, n) => s + n.size, 0);
      return commit(
        {
          operation: 'Delete permanent',
          label: `Permanently deleted ${items.length} item${items.length > 1 ? 's' : ''}`,
          source: items.length === 1 ? items[0].path : `${items.length} items`,
          destination: 'Deleted',
          sizeBytes: totalSize,
          undoable: false,
          irreversible: true,
        },
        (nodes) => nodes.filter((n) => !idSet.has(n.id)),
        undefined,
        true,
      );
    },

    restoreFromRecycle: (ids) => {
      const idSet = new Set(ids);
      return commit(
        {
          operation: 'Restore',
          label: `Restored ${ids.length} item${ids.length > 1 ? 's' : ''}`,
          source: 'Recycle Bin',
          destination: 'Original location',
          sizeBytes: 0,
          undoable: true,
        },
        (nodes) => nodes.map((n) => (idSet.has(n.id) ? { ...n, inRecycleBin: false } : n)),
      );
    },

    shred: (ids, passes) => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return { ok: false };
      const idSet = new Set(ids);
      const totalSize = items.reduce((s, n) => s + n.size, 0);
      return commit(
        {
          operation: 'Shred',
          label: `Shredded ${items.length} item${items.length > 1 ? 's' : ''} (${passes}-pass)`,
          source: items.length === 1 ? items[0].path : `${items.length} items`,
          destination: 'Destroyed (irreversible)',
          sizeBytes: totalSize,
          undoable: false,
          irreversible: true,
        },
        (nodes) => nodes.filter((n) => !idSet.has(n.id)),
        undefined,
        true,
      );
    },

    compress: (ids, destDir, archiveName, level, opts) => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return { ok: false };
      const err = maybeSimulateError(destDir);
      if (err) return { ok: false, error: err };
      const estSize = estimateCompressedSize(items, level);
      const existing = new Set(get().listChildren(destDir, true).map((n) => n.name.toLowerCase()));
      const finalName = uniqueName(existing, archiveName);
      const archivePath = joinWinPath(destDir, finalName);
      const archiveId = nextId('arc');
      const archiveNode: VfsNode = {
        id: archiveId,
        name: finalName,
        path: archivePath,
        parentPath: destDir,
        kind: 'archive',
        ext: getExt(finalName),
        size: estSize,
        created: nowTime(),
        modified: nowTime(),
        accessed: nowTime(),
        attrs: { hidden: false, readOnly: false, system: false },
        tags: ['Backup'],
        encrypted: !!opts?.password,
        archiveEntriesCount: items.length,
      };
      const childCopies: VfsNode[] = items.map((item) => ({
        ...item,
        id: nextId('ae'),
        path: joinWinPath(archivePath, item.name),
        parentPath: archivePath,
        compressedSize: Math.max(128, Math.round(item.size * (estSize / Math.max(1, items.reduce((s, n) => s + n.size, 0))))),
        attrs: { hidden: false, readOnly: true, system: false },
      }));
      const removeSet = opts?.deleteOriginals ? new Set(ids) : new Set<string>();

      return commit(
        {
          operation: 'Compress',
          label: `Compressed ${items.length} items → ${finalName}`,
          source: `${items.length} items`,
          destination: archivePath,
          sizeBytes: estSize,
          undoable: true,
        },
        (nodes) => [archiveNode, ...childCopies, ...nodes.filter((n) => !removeSet.has(n.id))],
        [archiveId],
      );
    },

    extract: (archiveId, destDir, selectedChildIds, createSubfolder = true) => {
      const arc = get().getById(archiveId);
      if (!arc) return { ok: false };
      const err = maybeSimulateError(destDir);
      if (err) return { ok: false, error: err };
      const baseName = arc.name.replace(/\.[^.]+$/, '');
      const targetRoot = createSubfolder ? joinWinPath(destDir, baseName) : destDir;
      const children = get().nodes.filter((n) => {
        if (selectedChildIds && selectedChildIds.length > 0) return selectedChildIds.includes(n.id);
        return n.path.startsWith(`${arc.path}\\`);
      });

      const created: VfsNode[] = [];
      if (createSubfolder && !get().getByPath(targetRoot)) {
        created.push({
          id: nextId('extdir'),
          name: baseName,
          path: targetRoot,
          parentPath: destDir,
          kind: 'folder',
          ext: '',
          size: 0,
          created: nowTime(),
          modified: nowTime(),
          accessed: nowTime(),
          attrs: { hidden: false, readOnly: false, system: false },
          tags: [],
        });
      }

      children.forEach((child) => {
        const rel = child.path.startsWith(`${arc.path}\\`) ? child.path.slice(arc.path.length + 1) : child.name;
        const fullPath = joinWinPath(targetRoot, rel);
        created.push({
          ...child,
          id: nextId('ext'),
          path: fullPath,
          parentPath: parentOfPath(fullPath),
          compressedSize: undefined,
          attrs: { ...child.attrs, readOnly: false },
          modified: nowTime(),
        });
      });

      return commit(
        {
          operation: 'Extract',
          label: `Extracted ${children.length} items from ${arc.name}`,
          source: arc.path,
          destination: targetRoot,
          sizeBytes: arc.size,
          undoable: true,
        },
        (nodes) => [...created, ...nodes],
        created.map((c) => c.id),
      );
    },

    encrypt: (ids) => {
      const idSet = new Set(ids);
      return commit(
        {
          operation: 'Encrypt',
          label: `Encrypted ${ids.length} item${ids.length > 1 ? 's' : ''} (AES-256)`,
          source: `${ids.length} items`,
          destination: 'AES-256 .enc',
          sizeBytes: 0,
          undoable: true,
        },
        (nodes) =>
          nodes.map((n) => {
            if (!idSet.has(n.id) || n.encrypted) return n;
            const newName = n.name.endsWith('.enc') ? n.name : `${n.name}.enc`;
            return { ...n, name: newName, path: joinWinPath(n.parentPath, newName), ext: 'enc', encrypted: true, modified: nowTime() };
          }),
      );
    },

    decrypt: (id) => {
      const target = get().getById(id);
      if (!target) return { ok: false };
      const nextName = target.name.endsWith('.enc') ? target.name.slice(0, -4) : target.name;
      return commit(
        {
          operation: 'Decrypt',
          label: `Decrypted ${target.name}`,
          source: target.path,
          destination: joinWinPath(target.parentPath, nextName),
          sizeBytes: target.size,
          undoable: true,
        },
        (nodes) =>
          nodes.map((n) =>
            n.id === id
              ? { ...n, name: nextName, path: joinWinPath(n.parentPath, nextName), ext: getExt(nextName), encrypted: false, modified: nowTime() }
              : n,
          ),
      );
    },

    updateAttrs: (id, attrs) =>
      set((s) => ({
        nodes: s.nodes.map((n) => (n.id === id ? { ...n, attrs: { ...n.attrs, ...attrs }, modified: nowTime() } : n)),
      })),

    saveContent: (id, content) =>
      set((s) => ({
        nodes: s.nodes.map((n) => (n.id === id ? { ...n, content, size: content.length, modified: nowTime() } : n)),
      })),

    toggleTag: (ids, tag) =>
      set((s) => {
        const setIds = new Set(ids);
        return {
          nodes: s.nodes.map((n) => {
            if (!setIds.has(n.id)) return n;
            const has = n.tags.includes(tag);
            return { ...n, tags: has ? n.tags.filter((t) => t !== tag) : [...n.tags, tag] };
          }),
        };
      }),

    releaseLock: (id) =>
      set((s) => ({
        nodes: s.nodes.map((n) => (n.id === id ? { ...n, lockedBy: undefined } : n)),
      })),

    setCloudAvailability: (ids, status) =>
      set((s) => {
        const idSet = new Set(ids);
        return { nodes: s.nodes.map((n) => (idSet.has(n.id) ? { ...n, cloudStatus: status } : n)) };
      }),

    undo: () => {
      const { history, undoSnapshots, nodes } = get();
      const idx = history.findIndex((h) => h.undoable && !h.undone && !h.irreversible && undoSnapshots[h.id]);
      if (idx === -1) return null;
      const entry = history[idx];
      const snap = undoSnapshots[entry.id];
      set((s) => ({
        nodes: snap.nodes,
        history: s.history.map((h) => (h.id === entry.id ? { ...h, undone: true } : h)),
        redoStack: [entry, ...s.redoStack],
        redoSnapshots: { ...s.redoSnapshots, [entry.id]: { nodes } },
      }));
      return entry;
    },

    redo: () => {
      const { redoStack, redoSnapshots } = get();
      const entry = redoStack[0];
      if (!entry) return null;
      const snap = redoSnapshots[entry.id];
      if (!snap) return null;
      set((s) => ({
        nodes: snap.nodes,
        history: s.history.map((h) => (h.id === entry.id ? { ...h, undone: false } : h)),
        redoStack: s.redoStack.slice(1),
      }));
      return entry;
    },

    undoToEntry: (entryId) => {
      const { history, undoSnapshots } = get();
      const snap = undoSnapshots[entryId];
      if (!snap) return;
      const targetIdx = history.findIndex((h) => h.id === entryId);
      if (targetIdx === -1) return;
      set((s) => ({
        nodes: snap.nodes,
        history: s.history.map((h, i) => (i <= targetIdx && h.undoable ? { ...h, undone: true } : h)),
      }));
    },

    setClipboard: (mode, ids) => {
      const items = ids.map((id) => get().getById(id)).filter((n): n is VfsNode => !!n);
      if (items.length === 0) return;
      const paths = items.map((i) => i.path);
      const entry: ClipboardHistoryEntry = {
        id: nextId('clip'),
        mode,
        paths,
        label: items.length === 1 ? items[0].name : `${items.length} items (${items[0].name}…)`,
        timestamp: nowTime(),
      };
      set((s) => ({
        clipboard: { mode, ids, paths },
        clipboardHistory: [entry, ...s.clipboardHistory.filter((c) => c.paths.join('|') !== paths.join('|'))].slice(0, 10),
      }));
    },

    recordRecentFile: (path) =>
      set((s) => ({ recentFiles: [path, ...s.recentFiles.filter((p) => p !== path)].slice(0, 8) })),

    recordFrequentFolder: (path) =>
      set((s) => ({ frequentFolders: [path, ...s.frequentFolders.filter((p) => p !== path)].slice(0, 6) })),

    addPinned: (label, path) =>
      set((s) => (s.pinned.some((p) => p.path.toLowerCase() === path.toLowerCase()) ? s : { pinned: [...s.pinned, { id: nextId('pin'), label, path }] })),
    renamePinned: (id, label) =>
      set((s) => ({ pinned: s.pinned.map((p) => (p.id === id ? { ...p, label } : p)) })),
    removePinned: (id) =>
      set((s) => ({ pinned: s.pinned.filter((p) => p.id !== id) })),
    movePinned: (id, dir) =>
      set((s) => {
        const idx = s.pinned.findIndex((p) => p.id === id);
        const nextIdx = idx + dir;
        if (idx === -1 || nextIdx < 0 || nextIdx >= s.pinned.length) return s;
        const copy = [...s.pinned];
        const [item] = copy.splice(idx, 1);
        copy.splice(nextIdx, 0, item);
        return { pinned: copy };
      }),

    addLocation: (loc) => {
      const created: VfsLocation = { ...loc, id: nextId('loc') };
      set((s) => ({ locations: [...s.locations, created] }));
      return created;
    },

    setLocationStatus: (id, status) =>
      set((s) => ({ locations: s.locations.map((l) => (l.id === id ? { ...l, status } : l)) })),

    mountIso: (isoPath) => {
      set((s) => ({
        mountedIsoPath: isoPath,
        locations: [
          ...s.locations.filter((l) => l.kind !== 'iso'),
          { id: 'loc-iso-f', name: 'F:\\ Mounted ISO', path: 'F:\\', kind: 'iso', status: 'Connected', freeBytes: 0, totalBytes: 5.4 * GB, removable: true },
        ],
      }));
    },

    unmountIso: () =>
      set((s) => ({
        mountedIsoPath: null,
        locations: s.locations.filter((l) => l.kind !== 'iso'),
      })),

    ejectUsb: () =>
      set((s) => ({
        locations: s.locations.map((l) => (l.id === 'loc-e' ? { ...l, ejected: true, status: 'Offline' } : l)),
      })),

    reconnectUsb: () =>
      set((s) => ({
        locations: s.locations.map((l) => (l.id === 'loc-e' ? { ...l, ejected: false, status: 'Connected' } : l)),
      })),

    addTransfer: (job) => {
      const created: VfsTransferJob = { ...job, id: nextId('tr') };
      set((s) => ({ transfers: [created, ...s.transfers] }));
      return created;
    },

    updateTransfer: (id, partial) =>
      set((s) => ({ transfers: s.transfers.map((t) => (t.id === id ? { ...t, ...partial } : t)) })),

    removeTransfer: (id) =>
      set((s) => ({ transfers: s.transfers.filter((t) => t.id !== id) })),

    reorderTransfer: (id, dir) =>
      set((s) => {
        const idx = s.transfers.findIndex((t) => t.id === id);
        const nextIdx = idx + dir;
        if (idx === -1 || nextIdx < 0 || nextIdx >= s.transfers.length) return s;
        const copy = [...s.transfers];
        const [item] = copy.splice(idx, 1);
        copy.splice(nextIdx, 0, item);
        return { transfers: copy };
      }),

    tickTransfers: () =>
      set((s) => ({
        transfers: s.transfers.map((job) => {
          if (job.status !== 'Running') return job;
          // Never finish (or keep advancing) while destination conflicts are unresolved.
          if (job.conflicts && job.conflicts.length > 0) {
            return { ...job, status: 'Paused', speedMBs: 0, etaSec: 0 };
          }
          const speed = Math.max(38, Number((job.speedMBs + (Math.random() - 0.45) * 16).toFixed(1)));
          const added = speed * 1000 * 1000 * 0.45;
          const nextCopied = Math.min(job.totalBytes, job.copiedBytes + added);
          const ratioDone = job.totalBytes > 0 ? nextCopied / job.totalBytes : 1;
          const filesDone = Math.min(job.filesTotal, Math.max(job.filesDone, Math.round(ratioDone * job.filesTotal)));
          const rem = Math.max(0, job.totalBytes - nextCopied);
          const etaSec = rem > 0 ? Math.ceil(rem / (speed * 1000 * 1000)) : 0;
          if (nextCopied >= job.totalBytes) {
            return { ...job, copiedBytes: job.totalBytes, filesDone: job.filesTotal, currentFile: 'Completed', speedMBs: 0, etaSec: 0, status: 'Completed' };
          }
          return { ...job, copiedBytes: nextCopied, filesDone, speedMBs: speed, etaSec };
        }),
      })),

    resolveTransferConflicts: (id, decisions) =>
      set((s) => ({
        transfers: s.transfers.map((t) =>
          t.id === id
            ? {
                ...t,
                conflicts: t.conflicts?.map((c) => ({ ...c, resolution: decisions[c.id] ?? c.resolution })),
              }
            : t,
        ),
      })),

    addRenamePreset: (preset) =>
      set((s) => ({ renamePresets: [...s.renamePresets, { ...preset, id: nextId('rp') }] })),

    addPhoneTransfer: (file, size) =>
      set((s) => ({
        phoneRecentTransfers: [{ id: nextId('pt'), file, size, time: nowTime() }, ...s.phoneRecentTransfers].slice(0, 10),
      })),
  };
});
