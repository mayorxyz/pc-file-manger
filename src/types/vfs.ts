export type VfsNodeKind = 'file' | 'folder' | 'archive' | 'link' | 'shortcut';

export type CloudSyncStatus = 'synced' | 'cloud_only' | 'syncing' | 'error';

export type LocationKind = 'local' | 'usb' | 'iso' | 'network' | 'cloud';

export interface VfsNodeAttrs {
  hidden: boolean;
  readOnly: boolean;
  system: boolean;
}

export interface VfsNode {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  kind: VfsNodeKind;
  ext: string;
  size: number;
  compressedSize?: number;
  created: string;
  modified: string;
  accessed: string;
  attrs: VfsNodeAttrs;
  tags: string[];
  hash?: string;
  content?: string;
  lockedBy?: string;
  encrypted?: boolean;
  corrupt?: boolean;
  targetPath?: string;
  linkType?: 'symbolic' | 'hard' | 'junction';
  cloudStatus?: CloudSyncStatus;
  archiveEntriesCount?: number;
  inRecycleBin?: boolean;
  originalPath?: string;
}

export interface VfsLocation {
  id: string;
  name: string;
  path: string;
  kind: LocationKind;
  protocol?: 'SMB' | 'FTP' | 'SFTP' | 'WebDAV';
  host?: string;
  status: 'Connected' | 'Connecting' | 'Offline';
  freeBytes?: number;
  totalBytes?: number;
  removable?: boolean;
  ejected?: boolean;
}

export interface VfsHistoryEntry {
  id: string;
  batchId: string;
  timestamp: string;
  operation:
    | 'Copy'
    | 'Move'
    | 'Rename'
    | 'Batch rename'
    | 'Delete'
    | 'Delete permanent'
    | 'Restore'
    | 'Create folder'
    | 'Create file'
    | 'Create link'
    | 'Compress'
    | 'Extract'
    | 'Shred'
    | 'Encrypt'
    | 'Decrypt'
    | 'Properties'
    | 'Sync';
  label: string;
  source: string;
  destination: string;
  sizeBytes: number;
  undoable: boolean;
  irreversible?: boolean;
  undone?: boolean;
  undoData?: unknown;
  redoData?: unknown;
}

export interface VfsConflictItem {
  id: string;
  name: string;
  sourcePath: string;
  destPath: string;
  sourceSize: number;
  destSize: number;
  sourceModified: string;
  destModified: string;
  sourcePreview?: string;
  destPreview?: string;
  resolution: 'replace' | 'skip' | 'keep_both';
}

export interface VfsTransferJob {
  id: string;
  name: string;
  operation: 'copy' | 'move' | 'compress' | 'extract' | 'shred';
  source: string;
  destination: string;
  totalBytes: number;
  copiedBytes: number;
  filesTotal: number;
  filesDone: number;
  currentFile: string;
  speedMBs: number;
  etaSec: number;
  status: 'Running' | 'Paused' | 'Completed' | 'Cancelled' | 'Failed';
  errorMessage?: string;
  verifyAfterCopy: boolean;
  ratio?: number;
  pass?: number;
  totalPasses?: number;
  conflicts?: VfsConflictItem[];
}

export interface VfsSimulatedError {
  code: 'E_BUSY' | 'E_ACCESS' | 'E_PATHLEN' | 'E_DISKFULL';
  title: string;
  message: string;
  path: string;
  retryable: boolean;
  needsAdmin: boolean;
}

export interface ClipboardHistoryEntry {
  id: string;
  mode: 'copy' | 'cut';
  paths: string[];
  label: string;
  timestamp: string;
}

export interface RenamePreset {
  id: string;
  name: string;
  mode:
    | 'replace'
    | 'affix'
    | 'numbering'
    | 'case'
    | 'remove'
    | 'date'
    | 'extension'
    | 'template';
  config: Record<string, string | number | boolean>;
}

export type FolderViewMode =
  | 'content'
  | 'list'
  | 'tiles'
  | 'details'
  | 'small-icons'
  | 'medium-icons'
  | 'large-icons';

export interface FolderViewPrefs {
  viewMode: FolderViewMode;
  sortKey: 'name' | 'modified' | 'size' | 'kind';
  sortDir: 'asc' | 'desc';
  showHidden?: boolean;
}
