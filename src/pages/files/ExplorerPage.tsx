import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  AlertTriangle,
  AlignJustify,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Cloud,
  CloudOff,
  Columns2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileCode,
  FileImage,
  FileText,
  Film,
  Flame,
  Folder,
  FolderOpen,
  FolderPlus,
  GitCompare,
  Grid2x2,
  Grid3x3,
  HardDrive,
  Image,
  LayoutGrid,
  Link2,
  List,
  Lock,
  MoreHorizontal,
  Music,
  Pencil,
  Plus,
  Redo2,
  RefreshCw,
  Scissors,
  Search,
  Shield,
  Smartphone,
  Star,
  Table2,
  Tag,
  Terminal,
  Trash2,
  Undo2,
  Unlock,
  Usb,
  Wifi,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import {
  Button,
  Card,
  ConfirmModal,
  Input,
  Modal,
  Pill,
  ProgressBar,
  Skeleton,
} from '../../components/ui';
import { CompressModal, ExtractModal, ArchiveTestModal } from '../../components/explorer/CompressExtractModals';
import { ShredModal } from '../../components/explorer/ShredDialog';
import {
  AddLocationModal,
  CreateLinkModal,
  EncryptDecryptModal,
  FolderPickerModal,
  SelectByPatternModal,
  SendToPhoneModal,
} from '../../components/explorer/ExtraDialogs';
import {
  LockDetectorModal,
  PropertiesModal,
  QuickPreviewOverlay,
  SidePreviewPane,
  TextEditorModal,
} from '../../components/explorer/PropertiesAndPreview';
import { BatchRenameModal } from '../../components/explorer/BatchRenameModal';
import { CompareModal } from '../../components/explorer/CompareModal';
import { TerminalPane } from '../../components/explorer/TerminalPane';
import { useVfsStore } from '../../store/vfs';
import { useTransferStore } from '../../store/transfers';
import { usePersonalizationStore } from '../../store/personalization';
import { isDesktopApp } from '../../lib/desktop';
import { parentOfPath } from '../../lib/path';
import { filesApi } from '../../api/files';
import { useSettingsStore } from '../../store/settings';
import { useUiStore } from '../../store/ui';
import { toast } from '../../store/toasts';
import { formatBytes, formatDuration } from '../../lib/format';
import { useMotion } from '../../lib/motion';
import { cn } from '../../lib/cn';
import type { ExplorerMetadata } from '../../types';
import type { FolderViewMode, VfsNode, VfsSimulatedError } from '../../types/vfs';

interface ExplorerTab {
  id: string;
  path: string;
  back: string[];
  forward: string[];
}

const ARCHIVE_EXTS = new Set(['zip', '7z', 'rar', 'tar', 'gz', 'iso']);
const INVALID_NAME_RX = /[<>:"/\\|?*]/;

const VIEW_OPTIONS: { value: FolderViewMode; label: string; description: string; icon: typeof AlignJustify }[] = [
  { value: 'content', label: 'Content', description: 'Rows with file details', icon: AlignJustify },
  { value: 'list', label: 'List', description: 'Compact multi-column list', icon: List },
  { value: 'tiles', label: 'Tiles', description: 'Side-by-side tile cards', icon: LayoutGrid },
  { value: 'details', label: 'Details', description: 'Table with sortable columns', icon: Table2 },
  { value: 'small-icons', label: 'Small icons', description: 'Dense icon grid', icon: Grid3x3 },
  { value: 'medium-icons', label: 'Medium icons', description: 'Balanced icon grid', icon: Grid2x2 },
  { value: 'large-icons', label: 'Large icons', description: 'Big thumbnails with labels', icon: Image },
];

function normalizeViewMode(mode: string | undefined): FolderViewMode {
  if (mode === 'grid') return 'medium-icons';
  return VIEW_OPTIONS.some((opt) => opt.value === mode) ? (mode as FolderViewMode) : 'details';
}

function itemTypeLabel(node: VfsNode): string {
  if (node.kind === 'folder') return 'Folder';
  if (node.kind === 'archive') return node.ext ? `${node.ext.toUpperCase()} archive` : 'Archive';
  if (node.kind === 'shortcut') return 'Shortcut';
  if (node.kind === 'link') return 'Link';
  return node.ext ? `${node.ext.toUpperCase()} file` : 'File';
}

function labelFromPath(p: string): string {
  const clean = p.replace(/\\+$/, '');
  if (!clean) return 'Root';
  if (clean === 'E:') return 'USB (E:)';
  if (clean === 'F:') return 'ISO (F:)';
  const parts = clean.split('\\').filter(Boolean);
  return parts[parts.length - 1] ?? clean;
}

function isArchivePath(p: string): boolean {
  return /\.(zip|7z|rar|iso)(\\|$)/i.test(p);
}

function isCloudPath(p: string): boolean {
  return p.startsWith('Google Drive') || p.startsWith('OneDrive') || p.startsWith('Dropbox');
}

function isRemotePath(p: string): boolean {
  return p.startsWith('\\\\') || isCloudPath(p);
}

function fileIcon(node: VfsNode, size = 15) {
  if (node.kind === 'folder') return <Folder size={size} className="text-[var(--text-secondary)] shrink-0" />;
  if (node.kind === 'archive' || ARCHIVE_EXTS.has(node.ext))
    return <FileArchive size={size} className="text-[var(--status-warn)] shrink-0" />;
  if (node.kind === 'link' || node.kind === 'shortcut')
    return <Link2 size={size} className="text-[var(--text-tertiary)] shrink-0" />;
  if (['png', 'jpg', 'jpeg', 'dng'].includes(node.ext))
    return <FileImage size={size} className="text-[var(--text-secondary)] shrink-0" />;
  if (['mp4', 'mkv', 'mov'].includes(node.ext))
    return <Film size={size} className="text-[var(--text-secondary)] shrink-0" />;
  if (['mp3', 'wav', 'flac'].includes(node.ext))
    return <Music size={size} className="text-[var(--text-secondary)] shrink-0" />;
  if (['ts', 'tsx', 'js', 'py', 'json', 'html', 'ps1', 'bat', 'sh', 'sql'].includes(node.ext))
    return <FileCode size={size} className="text-[var(--text-secondary)] shrink-0" />;
  return <FileText size={size} className="text-[var(--text-tertiary)] shrink-0" />;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-[var(--status-warn-bg)] text-[var(--text-primary)] rounded-[2px] px-0.5">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function stripDisplayExt(node: VfsNode, showExtensions: boolean): string {
  if (showExtensions || node.kind === 'folder') return node.name;
  const i = node.name.lastIndexOf('.');
  return i > 0 ? node.name.slice(0, i) : node.name;
}

export function ExplorerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { enabled: transitions } = useMotion();

  // Settings & UI stores
  const showHidden = useSettingsStore((s) => s.showHidden);
  const showExtensions = useSettingsStore((s) => s.showExtensions);
  const readOnlyMode = useSettingsStore((s) => s.readOnlyMode);
  const confirmLevel = useSettingsStore((s) => s.confirmLevel);
  const deleteMode = useSettingsStore((s) => s.deleteMode);
  const folderViews = useSettingsStore((s) => s.folderViews);
  const setFolderView = useSettingsStore((s) => s.setFolderView);
  const updateSettings = useSettingsStore((s) => s.update);
  const setElevation = useUiStore((s) => s.setElevation);

  // VFS store
  const nodes = useVfsStore((s) => s.nodes);
  const locations = useVfsStore((s) => s.locations);
  const history = useVfsStore((s) => s.history);
  const redoStack = useVfsStore((s) => s.redoStack);
  const transfers = useVfsStore((s) => s.transfers);
  const clipboard = useVfsStore((s) => s.clipboard);
  const clipboardHistory = useVfsStore((s) => s.clipboardHistory);
  const pinned = useVfsStore((s) => s.pinned);
  const recentFiles = useVfsStore((s) => s.recentFiles);
  const frequentFolders = useVfsStore((s) => s.frequentFolders);
  const stressLoaded = useVfsStore((s) => s.stressLoaded);
  const mountedIsoPath = useVfsStore((s) => s.mountedIsoPath);

  const listChildren = useVfsStore((s) => s.listChildren);
  const getByPath = useVfsStore((s) => s.getByPath);
  const createFolder = useVfsStore((s) => s.createFolder);
  const createFile = useVfsStore((s) => s.createFile);
  const renameNode = useVfsStore((s) => s.rename);
  const copyNodes = useVfsStore((s) => s.copy);
  const moveNodes = useVfsStore((s) => s.move);
  const duplicateNodes = useVfsStore((s) => s.duplicate);
  const deleteToRecycle = useVfsStore((s) => s.deleteToRecycle);
  const deletePermanent = useVfsStore((s) => s.deletePermanent);
  const extractArchive = useVfsStore((s) => s.extract);
  const toggleTag = useVfsStore((s) => s.toggleTag);
  const setCloudAvailability = useVfsStore((s) => s.setCloudAvailability);
  const undo = useVfsStore((s) => s.undo);
  const redo = useVfsStore((s) => s.redo);
  const undoToEntry = useVfsStore((s) => s.undoToEntry);
  const setClipboard = useVfsStore((s) => s.setClipboard);
  const recordRecentFile = useVfsStore((s) => s.recordRecentFile);
  const recordFrequentFolder = useVfsStore((s) => s.recordFrequentFolder);
  const addPinned = useVfsStore((s) => s.addPinned);
  const renamePinned = useVfsStore((s) => s.renamePinned);
  const removePinned = useVfsStore((s) => s.removePinned);
  const movePinned = useVfsStore((s) => s.movePinned);
  const setLocationStatus = useVfsStore((s) => s.setLocationStatus);
  const mountIso = useVfsStore((s) => s.mountIso);
  const unmountIso = useVfsStore((s) => s.unmountIso);
  const ejectUsb = useVfsStore((s) => s.ejectUsb);
  const addTransfer = useVfsStore((s) => s.addTransfer);
  const tickTransfers = useVfsStore((s) => s.tickTransfers);
  const loadStressFolder = useVfsStore((s) => s.loadStressFolder);

  // Explorer metadata from mock API
  const [meta, setMeta] = useState<ExplorerMetadata | null>(null);

  // Tabs & dual pane state
  const [tabs, setTabs] = useState<ExplorerTab[]>([]);
  const [activeTabId, setActiveTabId] = useState('');
  const [dualPane, setDualPane] = useState(false);
  const [otherPanePath, setOtherPanePath] = useState('');
  const [activePane, setActivePane] = useState<'primary' | 'secondary'>('primary');

  // Selection & filter & inline rename
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterText, setFilterText] = useState('');
  const [editingPath, setEditingPath] = useState(false);
  const [pathDraft, setPathDraft] = useState('');
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [simError, setSimError] = useState<{ err: VfsSimulatedError; retry: () => void } | null>(null);

  // Inline rename
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameWarning, setRenameWarning] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const pathInputRef = useRef<HTMLInputElement | null>(null);
  const filterInputRef = useRef<HTMLInputElement | null>(null);

  // Popovers & menus
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [selectMenuOpen, setSelectMenuOpen] = useState(false);
  const [undoMenuOpen, setUndoMenuOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [viewModeMenuOpen, setViewModeMenuOpen] = useState(false);
  const [clipPopoverOpen, setClipPopoverOpen] = useState(false);
  const [transferPopoverOpen, setTransferPopoverOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node: VfsNode | null } | null>(null);
  const [renamingPinId, setRenamingPinId] = useState<string | null>(null);
  const [pinDraft, setPinDraft] = useState('');
  const [newerThanOpen, setNewerThanOpen] = useState(false);
  const [newerDate, setNewerDate] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => {
      setMeta(m);
      setTabs((prev) =>
        prev.length > 0 ? prev : m.defaultTabs.map((t) => ({ id: t.id, path: t.path, back: [], forward: [] })),
      );
      setActiveTabId((prev) => prev || m.defaultTabs[0]?.id || '');
      setOtherPanePath((prev) => prev || m.defaultOtherPanePath);
      setNewerDate((prev) => prev || m.defaultNewerThanDate);
    });
  }, []);

  // Dialogs
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [runTrigger, setRunTrigger] = useState<{ seq: number; command: string } | null>(null);
  const [compressState, setCompressState] = useState<{ open: boolean; format: 'zip' | '7z' | 'tar.gz' }>({ open: false, format: 'zip' });
  const [extractTarget, setExtractTarget] = useState<{ archive: VfsNode | null; childIds?: string[] }>({ archive: null });
  const [testArchiveTarget, setTestArchiveTarget] = useState<VfsNode | null>(null);
  const [batchRenameOpen, setBatchRenameOpen] = useState(false);
  const [compareState, setCompareState] = useState<{ open: boolean; mode: 'folders' | 'files'; left?: VfsNode | null; right?: VfsNode | null }>({ open: false, mode: 'folders' });
  const [shredOpen, setShredOpen] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [previewNode, setPreviewNode] = useState<VfsNode | null>(null);
  const setFolderIcon = usePersonalizationStore((s) => s.setFolderIcon);
  const [sidePreviewOpen, setSidePreviewOpen] = useState(false);
  const [editorNode, setEditorNode] = useState<VfsNode | null>(null);
  const [lockNode, setLockNode] = useState<VfsNode | null>(null);
  const [folderPicker, setFolderPicker] = useState<{ open: boolean; mode: 'copy' | 'move' }>({ open: false, mode: 'copy' });
  const [addLocationOpen, setAddLocationOpen] = useState(false);
  const [selectPatternOpen, setSelectPatternOpen] = useState(false);
  const [createLinkOpen, setCreateLinkOpen] = useState(false);
  const [encryptState, setEncryptState] = useState<{ open: boolean; mode: 'encrypt' | 'decrypt' }>({ open: false, mode: 'encrypt' });
  const [sendPhoneOpen, setSendPhoneOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; permanent: boolean }>({ open: false, permanent: false });
  const [openWithOtherOpen, setOpenWithOtherOpen] = useState(false);

  // Drag & drop state
  const [dragState, setDragState] = useState<{ ids: string[]; op: 'move' | 'copy' | 'shortcut' } | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const currentPath = activeTab?.path ?? '';
  const viewPrefs = folderViews[currentPath] ?? { viewMode: 'details', sortKey: 'name', sortDir: 'asc' };
  const viewMode = normalizeViewMode(viewPrefs.viewMode);
  const currentView = VIEW_OPTIONS.find((opt) => opt.value === viewMode) ?? VIEW_OPTIONS[3];
  const CurrentViewIcon = currentView.icon;

  // Keep transfers ticking live
  useEffect(() => {
    const id = window.setInterval(() => tickTransfers(), 1000);
    return () => window.clearInterval(id);
  }, [tickTransfers]);

  // Handle Command Palette ?tool= deep triggers
  useEffect(() => {
    const tool = searchParams.get('tool');
    if (!tool) return;
    if (tool === 'terminal') setTerminalOpen(true);
    else if (tool === 'compress') setCompressState({ open: true, format: 'zip' });
    else if (tool === 'batch-rename') setBatchRenameOpen(true);
    else if (tool === 'compare') setCompareState({ open: true, mode: 'folders' });
    else if (tool === 'shred') setShredOpen(true);
    else if (tool === 'add-location') setAddLocationOpen(true);
    else if (tool === 'mount-iso') {
      const iso = nodes.find((n) => n.ext === 'iso');
      if (iso) {
        mountIso(iso.path);
        toast.success('Mounted ISO as F:\\', iso.name);
      }
    }
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, nodes, mountIso]);

  // Navigate active tab
  const navigateTo = useCallback(
    (nextPath: string, pushHistory = true) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId
            ? {
                ...t,
                path: nextPath,
                back: pushHistory && t.path !== nextPath ? [...t.back, t.path].slice(-20) : t.back,
                forward: pushHistory ? [] : t.forward,
              }
            : t,
        ),
      );
      setSelectedIds([]);
      setFilterText('');
      setEditingPath(false);
      recordFrequentFolder(nextPath);

      if (isRemotePath(nextPath) || useUiStore.getState().simulateSlowNetwork) {
        setLoadingRemote(true);
        filesApi.vfsList(nextPath, showHidden).finally(() => setLoadingRemote(false));
      }
    },
    [activeTabId, recordFrequentFolder, showHidden],
  );

  const goBack = () => {
    if (!activeTab || activeTab.back.length === 0) return;
    const prevPath = activeTab.back[activeTab.back.length - 1];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId
          ? { ...t, path: prevPath, back: t.back.slice(0, -1), forward: [t.path, ...t.forward] }
          : t,
      ),
    );
    setSelectedIds([]);
  };

  const goForward = () => {
    if (!activeTab || activeTab.forward.length === 0) return;
    const nextP = activeTab.forward[0];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId
          ? { ...t, path: nextP, back: [...t.back, t.path], forward: t.forward.slice(1) }
          : t,
      ),
    );
    setSelectedIds([]);
  };

  const goUp = () => {
    const up = parentOfPath(currentPath);
    if (up !== currentPath) navigateTo(up);
  };

  // Folder entries
  const rawItems = useMemo(
    () => listChildren(currentPath, showHidden),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, currentPath, showHidden, mountedIsoPath, listChildren],
  );

  const visibleItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const filtered = q ? rawItems.filter((n) => n.name.toLowerCase().includes(q)) : rawItems;
    return [...filtered].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (b.kind === 'folder' && a.kind !== 'folder') return 1;
      let cmp = 0;
      if (viewPrefs.sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (viewPrefs.sortKey === 'modified') cmp = a.modified.localeCompare(b.modified);
      else if (viewPrefs.sortKey === 'size') cmp = a.size - b.size;
      else cmp = (a.ext || a.kind).localeCompare(b.ext || b.kind);
      return viewPrefs.sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rawItems, filterText, viewPrefs.sortKey, viewPrefs.sortDir]);

  const displayItems = viewMode === 'details' ? visibleItems : visibleItems.slice(0, 600);
  const hiddenByLimit = visibleItems.length - displayItems.length;
  const emptyMessage = filterText ? `No items match "${filterText}".` : 'This folder is empty.';

  const otherPaneItems = useMemo(
    () => listChildren(otherPanePath, showHidden),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, otherPanePath, showHidden, mountedIsoPath, listChildren],
  );

  const selectedNodes = useMemo(
    () => visibleItems.filter((n) => selectedIds.includes(n.id)),
    [visibleItems, selectedIds],
  );
  const primarySelected = selectedNodes[0] ?? null;
  const primarySelectedId = primarySelected?.id ?? null;

  // Open the side preview when a file is selected, fold it away when selection clears.
  useEffect(() => {
    setSidePreviewOpen(!!primarySelectedId);
  }, [primarySelectedId]);

  const insideArchive = isArchivePath(currentPath);
  const insideCloud = isCloudPath(currentPath);
  const isPinned = pinned.some((p) => p.path.toLowerCase() === currentPath.toLowerCase());
  const detailsGridTemplate = insideArchive
    ? 'minmax(0, 1fr) clamp(50px, 14%, 100px) clamp(70px, 18%, 100px) clamp(34px, 9%, 68px)'
    : insideCloud
      ? 'minmax(0, 1fr) clamp(70px, 16%, 130px) clamp(82px, 20%, 100px) clamp(48px, 10%, 90px)'
      : 'minmax(0, 1fr) clamp(70px, 16%, 135px) clamp(48px, 10%, 90px) clamp(32px, 8%, 80px)';
  const currentArchiveNode = useMemo(() => {
    if (!insideArchive) return null;
    const match = currentPath.match(/^(.*?\.(?:zip|7z|rar|iso))/i);
    return match ? getByPath(match[1]) ?? null : null;
  }, [insideArchive, currentPath, getByPath]);

  const activeDrive = useMemo(() => {
    if (currentPath.startsWith('D:')) return locations.find((l) => l.id === 'loc-d');
    if (currentPath.startsWith('E:')) return locations.find((l) => l.id === 'loc-e');
    if (currentPath.startsWith('F:')) return locations.find((l) => l.kind === 'iso');
    if (currentPath.startsWith('\\\\NAS')) return locations.find((l) => l.id === 'loc-nas');
    if (currentPath.startsWith('Google Drive')) return locations.find((l) => l.id === 'loc-gdrive');
    if (currentPath.startsWith('OneDrive')) return locations.find((l) => l.id === 'loc-onedrive');
    if (currentPath.startsWith('Dropbox')) return locations.find((l) => l.id === 'loc-dropbox');
    return locations.find((l) => l.id === 'loc-c');
  }, [currentPath, locations]);

  // Virtualizer for large folders (smooth 60fps for 5,000 items)
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const rowVirtualizer = useVirtualizer({
    count: visibleItems.length,
    getScrollElement: () => listScrollRef.current,
    estimateSize: () => 36,
    overscan: 14,
  });

  // Helper to guard read-only or handle simulated errors
  const ensureWritable = (): boolean => {
    if (readOnlyMode) {
      toast.warning('Read-only mode is enabled', 'Toggle off in the status bar to make changes.');
      return false;
    }
    if (insideArchive) {
      toast.warning('Archive is read-only', 'Extract to edit files inside this archive.');
      return false;
    }
    return true;
  };

  const handleOpResult = (res: { ok: boolean; error?: VfsSimulatedError }, retryFn: () => void, successTitle?: string) => {
    if (res.ok) {
      setSimError(null);
      if (successTitle) toast.success(successTitle);
      return true;
    }
    if (res.error) {
      setSimError({ err: res.error, retry: retryFn });
      toast.danger(res.error.title, res.error.message);
    }
    return false;
  };

  // Start inline rename excluding extension
  const startRename = (node: VfsNode) => {
    if (!ensureWritable()) return;
    setRenamingId(node.id);
    setRenameDraft(node.name);
    setRenameWarning(null);
    setTimeout(() => {
      const el = renameInputRef.current;
      if (!el) return;
      el.focus();
      const dot = node.kind === 'folder' ? -1 : node.name.lastIndexOf('.');
      el.setSelectionRange(0, dot > 0 ? dot : node.name.length);
    }, 20);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const trimmed = renameDraft.trim();
    if (!trimmed || INVALID_NAME_RX.test(trimmed)) {
      setRenameWarning('Invalid filename characters.');
      return;
    }
    const target = nodes.find((n) => n.id === renamingId);
    if (target && trimmed !== target.name) {
      const dup = rawItems.some((n) => n.id !== target.id && n.name.toLowerCase() === trimmed.toLowerCase());
      if (dup) {
        setRenameWarning('A file with that name already exists.');
        return;
      }
      const res = renameNode(target.id, trimmed);
      handleOpResult(res, () => renameNode(target.id, trimmed), `Renamed to ${trimmed}`);
    }
    setRenamingId(null);
    setRenameWarning(null);
  };

  const renderName = (node: VfsNode, className = 'truncate') => {
    if (renamingId === node.id) {
      return (
        <input
          ref={renameInputRef}
          value={renameDraft}
          onChange={(e) => { setRenameDraft(e.target.value); setRenameWarning(null); }}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitRename();
            if (e.key === 'Escape') { setRenamingId(null); setRenameWarning(null); }
          }}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          title={renameWarning ?? undefined}
          className={cn(
            'w-full min-w-0 flex-1 px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border font-mono text-[11px] outline-none',
            renameWarning ? 'border-[var(--status-crit)]' : 'border-[var(--border-strong)]',
          )}
        />
      );
    }
    return (
      <span className={cn('min-w-0', className)} title={node.name}>
        <HighlightText text={stripDisplayExt(node, showExtensions)} query={filterText} />
      </span>
    );
  };

  const itemEvents = (node: VfsNode) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => handleDragStart(e, node),
    onDragEnd: () => { setDragState(null); setDropTarget(null); },
    onClick: (e: React.MouseEvent) => { e.stopPropagation(); handleRowClick(e, node); },
    onDoubleClick: () => handleOpenNode(node),
    onContextMenu: (e: React.MouseEvent) => { e.stopPropagation(); openContextMenu(e, node); },
  });

  const limitNote = hiddenByLimit > 0 ? (
    <div className="px-3 py-2 text-center font-mono text-[10px] text-[var(--text-tertiary)]">
      Showing first {displayItems.length} of {visibleItems.length} items. Switch to Details for the full virtualized list.
    </div>
  ) : null;

  // Run real transfers via Electron transferWorker + floating Transfer UI popup when in desktop mode
  const queueOrRunTransfer = (ids: string[], destDir: string, op: 'copy' | 'move') => {
    if (!ensureWritable()) return;
    const items = nodes.filter((n) => ids.includes(n.id));
    if (items.length === 0) return;
    const totalBytes = items.reduce((s, n) => s + n.size, 0);
    const shouldQueue = items.length > 3 || totalBytes > 50 * 1000 * 1000;
    const isRealOsPath = (p: string) => /^[a-zA-Z]:[\\/]/.test(p) || p.startsWith('/');

    if (isDesktopApp() && isRealOsPath(destDir) && items.every((it) => isRealOsPath(it.path))) {
      void useTransferStore.getState().startTransfer({
        mode: op,
        sources: items.map((it) => it.path),
        destinationDir: destDir,
        verify: true,
      });
      return;
    }

    const run = () => {
      const res = op === 'copy' ? copyNodes(ids, destDir, 'keep_both') : moveNodes(ids, destDir, 'keep_both');
      if (handleOpResult(res, run)) {
        if (shouldQueue) {
          addTransfer({
            name: `${op === 'copy' ? 'Copy' : 'Move'} ${items.length} items`,
            operation: op,
            source: currentPath,
            destination: destDir,
            totalBytes: Math.max(totalBytes, 1024),
            copiedBytes: 0,
            filesTotal: items.length,
            filesDone: 0,
            currentFile: items[0].name,
            speedMBs: 0,
            etaSec: 0,
            status: 'Paused',
            verifyAfterCopy: true,
          });
          toast.success('Added to transfers', `${items.length} items → ${labelFromPath(destDir)}`);
        } else {
          toast.success(op === 'copy' ? `Copied ${items.length} item(s)` : `Moved ${items.length} item(s)`, destDir);
        }
      }
    };
    run();
  };

  const handlePaste = (asShortcut = false) => {
    if (!clipboard || !ensureWritable()) return;
    if (asShortcut) {
      clipboard.paths.forEach((p) => {
        createFile(currentPath, `${labelFromPath(p)} - Shortcut.lnk`, `Target=${p}`);
      });
      toast.success('Created shortcut(s)', currentPath);
      return;
    }
    queueOrRunTransfer(clipboard.ids, currentPath, clipboard.mode === 'cut' ? 'move' : 'copy');
  };

  const handleOpenNode = (node: VfsNode) => {
    if (node.kind === 'folder' || node.kind === 'archive' || ARCHIVE_EXTS.has(node.ext)) {
      navigateTo(node.path);
      return;
    }
    recordRecentFile(node.path);
    setPreviewNode(node);
  };

  const handleDeleteRequest = (permanent: boolean) => {
    if (selectedIds.length === 0 || !ensureWritable()) return;
    const isPerm = permanent || deleteMode === 'permanent_junk';
    if (confirmLevel === 'minimal' && !isPerm) {
      const res = deleteToRecycle(selectedIds);
      handleOpResult(res, () => deleteToRecycle(selectedIds), `Moved ${selectedIds.length} item(s) to Recycle Bin`);
      setSelectedIds([]);
      return;
    }
    setConfirmDelete({ open: true, permanent: isPerm });
  };

  const executeDelete = (permanent: boolean) => {
    if (permanent) {
      const res = deletePermanent(selectedIds);
      handleOpResult(res, () => deletePermanent(selectedIds), `Permanently deleted ${selectedIds.length} item(s)`);
    } else {
      const res = deleteToRecycle(selectedIds);
      handleOpResult(res, () => deleteToRecycle(selectedIds), `Moved ${selectedIds.length} item(s) to Recycle Bin`);
    }
    setSelectedIds([]);
  };

  const openNewTab = (path = currentPath) => {
    const id = `t_${Date.now()}`;
    setTabs((prev) => [...prev, { id, path, back: [], forward: [] }]);
    setActiveTabId(id);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) return;
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    if (activeTabId === id) setActiveTabId(next[0].id);
  };

  // Close menus on outside click
  useEffect(() => {
    const onClick = () => {
      setContextMenu(null);
      setViewModeMenuOpen(false);
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, []);

  // Comprehensive keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        setTerminalOpen((v) => !v);
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setPathDraft(currentPath);
        setEditingPath(true);
        setTimeout(() => pathInputRef.current?.select(), 20);
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        filterInputRef.current?.focus();
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        openNewTab();
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'w' && tabs.length > 1) {
        e.preventDefault();
        closeTab(activeTabId);
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setClipPopoverOpen((v) => !v);
        return;
      }
      if (inInput) return;

      if (e.key === 'F5') {
        e.preventDefault();
        toast.show('Refreshed folder', currentPath);
      } else if (e.key === 'F2' && primarySelected) {
        e.preventDefault();
        startRename(primarySelected);
      } else if (e.key === ' ' && primarySelected) {
        e.preventDefault();
        setPreviewNode((cur) => (cur ? null : primarySelected));
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleDeleteRequest(e.shiftKey);
      } else if (e.altKey && e.key === 'Enter' && primarySelected) {
        e.preventDefault();
        setPropertiesOpen(true);
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        goForward();
      } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        goUp();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (ensureWritable()) {
          const res = createFolder(currentPath, 'New folder');
          handleOpResult(res, () => createFolder(currentPath, 'New folder'), 'Created folder');
        }
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c' && primarySelected) {
        e.preventDefault();
        navigator.clipboard?.writeText(primarySelected.path).catch(() => {});
        toast.success('Copied path', primarySelected.path);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedIds(visibleItems.map((n) => n.id));
      } else if (e.ctrlKey && e.key.toLowerCase() === 'c' && selectedIds.length > 0) {
        e.preventDefault();
        setClipboard('copy', selectedIds);
        toast.show(`Copied ${selectedIds.length} item(s)`);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'x' && selectedIds.length > 0) {
        e.preventDefault();
        setClipboard('cut', selectedIds);
        toast.show(`Cut ${selectedIds.length} item(s)`);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste(false);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        const u = undo();
        toast.show(u ? `Undid: ${u.label}` : 'Nothing to undo');
      } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        const r = redo();
        toast.show(r ? `Redid: ${r.label}` : 'Nothing to redo');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Breadcrumb segments
  const breadcrumbs = useMemo(() => {
    const clean = currentPath.replace(/\\+$/, '');
    if (clean.startsWith('\\\\')) {
      const parts = clean.slice(2).split('\\').filter(Boolean);
      return parts.map((p, i) => ({
        label: i === 0 ? `\\\\${p}` : p,
        path: `\\\\${parts.slice(0, i + 1).join('\\')}`,
        isArchive: ARCHIVE_EXTS.has(p.split('.').pop()?.toLowerCase() ?? ''),
      }));
    }
    const parts = clean.split('\\').filter(Boolean);
    return parts.map((p, i) => ({
      label: p,
      path: i === 0 && p.endsWith(':') ? `${p}\\` : parts.slice(0, i + 1).join('\\'),
      isArchive: ARCHIVE_EXTS.has(p.split('.').pop()?.toLowerCase() ?? ''),
    }));
  }, [currentPath]);

  const toggleSort = (key: 'name' | 'modified' | 'size' | 'kind') => {
    const nextDir = viewPrefs.sortKey === key && viewPrefs.sortDir === 'asc' ? 'desc' : 'asc';
    setFolderView(currentPath, { ...viewPrefs, sortKey: key, sortDir: nextDir });
  };

  const handleRowClick = (e: React.MouseEvent, node: VfsNode) => {
    setActivePane('primary');
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) =>
        prev.includes(node.id) ? prev.filter((x) => x !== node.id) : [...prev, node.id],
      );
    } else if (e.shiftKey && selectedIds.length > 0) {
      const last = visibleItems.findIndex((n) => n.id === selectedIds[selectedIds.length - 1]);
      const curr = visibleItems.findIndex((n) => n.id === node.id);
      if (last >= 0 && curr >= 0) {
        const [from, to] = [Math.min(last, curr), Math.max(last, curr)];
        setSelectedIds(visibleItems.slice(from, to + 1).map((n) => n.id));
      }
    } else {
      setSelectedIds([node.id]);
    }
  };

  const handleDragStart = (e: React.DragEvent, node: VfsNode) => {
    const ids = selectedIds.includes(node.id) ? selectedIds : [node.id];
    const op = e.altKey ? 'shortcut' : e.ctrlKey ? 'copy' : 'move';
    setDragState({ ids, op });
    e.dataTransfer.setData('text/plain', JSON.stringify(ids));
    e.dataTransfer.effectAllowed = op === 'copy' ? 'copy' : op === 'shortcut' ? 'link' : 'move';
  };

  const handleDropToPath = (e: React.DragEvent, destPath: string) => {
    e.preventDefault();
    setDropTarget(null);
    if (!dragState || !ensureWritable()) {
      setDragState(null);
      return;
    }
    if (dragState.op === 'shortcut') {
      dragState.ids.forEach((id) => {
        const n = nodes.find((x) => x.id === id);
        if (n) createFile(destPath, `${n.name} - Shortcut.lnk`, `Target=${n.path}`);
      });
      toast.success('Created shortcut(s)', destPath);
    } else if (insideArchive) {
      const arch = currentArchiveNode;
      if (arch) {
        extractArchive(arch.id, destPath, dragState.ids, false);
        toast.success(`Extracted ${dragState.ids.length} item(s)`, destPath);
      }
    } else {
      queueOrRunTransfer(dragState.ids, destPath, dragState.op === 'copy' ? 'copy' : 'move');
    }
    setDragState(null);
  };

  const runningTransfers = transfers.filter((t) => t.status === 'Running');
  const selectedTotalBytes = selectedNodes.reduce((s, n) => s + n.size, 0);

  const cloudBadge = (node: VfsNode) => {
    if (!node.cloudStatus) return null;
    if (node.cloudStatus === 'synced') return <Pill tone="healthy">Synced</Pill>;
    if (node.cloudStatus === 'cloud_only') return <Pill tone="idle">Cloud only</Pill>;
    if (node.cloudStatus === 'syncing') return <Pill tone="running">Syncing</Pill>;
    return <Pill tone="critical">Error</Pill>;
  };

  const openContextMenu = (e: React.MouseEvent, node: VfsNode | null) => {
    e.preventDefault();
    if (node && !selectedIds.includes(node.id)) setSelectedIds([node.id]);
    const x = Math.min(window.innerWidth - 250, e.clientX);
    const y = Math.min(window.innerHeight - 420, e.clientY);
    setContextMenu({ x: Math.max(8, x), y: Math.max(8, y), node });
  };

  const renderContextMenu = () => {
    if (!contextMenu) return null;
    const node = contextMenu.node;
    const targetNodes = selectedNodes.length > 0 ? selectedNodes : node ? [node] : [];
    const isArc = node && (node.kind === 'archive' || ARCHIVE_EXTS.has(node.ext));
    const isIso = node && node.ext === 'iso';
    const isScript = node && ['ps1', 'bat', 'js', 'py', 'sh'].includes(node.ext);

    const item = (label: string, onClick: () => void, disabled = false, danger = false, icon?: React.ReactNode) => (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setContextMenu(null);
          onClick();
        }}
        className={cn(
          'w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-left rounded-[5px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
          danger ? 'text-[var(--status-crit)] hover:bg-[var(--status-crit-bg)]' : 'hover:bg-[var(--bg-surface-hover)]',
        )}
      >
        {icon}
        <span className="truncate">{label}</span>
      </button>
    );

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ left: contextMenu.x, top: contextMenu.y, boxShadow: 'var(--shadow-modal)' }}
        className="fixed z-[80] w-60 max-h-[75vh] overflow-y-auto p-1.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-0.5"
      >
        {node && item('Open', () => handleOpenNode(node), false, false, <FolderOpen size={13} />)}
        {node && (
          <div className="px-2.5 py-1 text-[10px] font-mono text-[var(--text-tertiary)] uppercase">Open with</div>
        )}
        {node && (
          <div className="grid grid-cols-2 gap-0.5 px-1 pb-1">
            {(meta?.quickOpenApps ?? []).map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => {
                  setContextMenu(null);
                  if (app === 'Notepad' || app === 'VS Code') setEditorNode(node);
                  else setPreviewNode(node);
                  toast.show(`Opening in ${app}`, node.name);
                }}
                className="px-1.5 py-1 text-[11px] rounded-[4px] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] truncate cursor-pointer"
              >
                {app}
              </button>
            ))}
          </div>
        )}
        {node && item('Choose another app…', () => setOpenWithOtherOpen(true))}
        {node?.kind === 'folder' && item('Open in new tab', () => openNewTab(node.path))}
        {node?.kind === 'folder' && item('Open in other pane', () => { setDualPane(true); setOtherPanePath(node.path); })}
        {node?.kind === 'folder' && item('Set custom icon…', () => {
          const currentIcon = usePersonalizationStore.getState().settings.icons.folderIcons[node.path] ?? '';
          const value = window.prompt('Icon name (leave empty to clear)', currentIcon);
          if (value === null) return;
          setFolderIcon(node.path, value);
          toast.show(value.trim() ? 'Custom icon set' : 'Custom icon cleared', node.name);
        })}
        {item('Open in terminal here', () => { setTerminalOpen(true); if (node?.kind === 'folder') navigateTo(node.path); }, false, false, <Terminal size={13} />)}
        {isScript && item('Run script in terminal', () => { setTerminalOpen(true); setRunTrigger({ seq: Date.now(), command: `./${node.name}` }); })}

        <div className="my-1 border-t border-[var(--border-hairline)]" />

        {item('New folder', () => { const r = createFolder(currentPath, 'New folder'); handleOpResult(r, () => createFolder(currentPath, 'New folder')); }, readOnlyMode || insideArchive, false, <FolderPlus size={13} />)}
        {item('Cut', () => { setClipboard('cut', targetNodes.map((n) => n.id)); toast.show(`Cut ${targetNodes.length}`); }, targetNodes.length === 0, false, <Scissors size={13} />)}
        {item('Copy', () => { setClipboard('copy', targetNodes.map((n) => n.id)); toast.show(`Copied ${targetNodes.length}`); }, targetNodes.length === 0, false, <Copy size={13} />)}
        {item('Paste', () => handlePaste(false), !clipboard || readOnlyMode || insideArchive, false, <Clipboard size={13} />)}
        {item('Paste as shortcut', () => handlePaste(true), !clipboard || readOnlyMode || insideArchive)}
        {item('Copy to…', () => setFolderPicker({ open: true, mode: 'copy' }), targetNodes.length === 0)}
        {item('Move to…', () => setFolderPicker({ open: true, mode: 'move' }), targetNodes.length === 0 || readOnlyMode)}
        {node && item('Rename', () => startRename(node), readOnlyMode || insideArchive, false, <Pencil size={13} />)}
        {item('Duplicate', () => { const r = duplicateNodes(targetNodes.map((n) => n.id)); handleOpResult(r, () => duplicateNodes(targetNodes.map((n) => n.id)), 'Duplicated'); }, targetNodes.length === 0 || readOnlyMode || insideArchive)}
        {item('Batch rename…', () => setBatchRenameOpen(true), targetNodes.length < 1)}

        <div className="my-1 border-t border-[var(--border-hairline)]" />

        {item('Compress to Zip…', () => setCompressState({ open: true, format: 'zip' }), targetNodes.length === 0, false, <FileArchive size={13} />)}
        {item('Compress to 7z / tar.gz…', () => setCompressState({ open: true, format: '7z' }), targetNodes.length === 0)}
        {isArc && item('Extract here', () => { const r = extractArchive(node.id, currentPath, undefined, true); handleOpResult(r, () => extractArchive(node.id, currentPath), `Extracted ${node.name}`); })}
        {isArc && item('Extract to folder…', () => setExtractTarget({ archive: node }))}
        {insideArchive && currentArchiveNode && targetNodes.length > 0 && item('Extract selected…', () => setExtractTarget({ archive: currentArchiveNode, childIds: targetNodes.map((n) => n.id) }))}
        {isArc && item('Test archive', () => setTestArchiveTarget(node))}
        {isIso && item('Mount ISO (as F:)', () => { mountIso(node.path); toast.success('Mounted ISO as F:\\', node.name); })}

        <div className="my-1 border-t border-[var(--border-hairline)]" />

        {item('Create link…', () => setCreateLinkOpen(true), !node || readOnlyMode)}
        {targetNodes.length > 0 && !targetNodes[0].encrypted && item('Encrypt (AES-256)…', () => setEncryptState({ open: true, mode: 'encrypt' }), false, false, <Lock size={13} />)}
        {node?.encrypted && item('Decrypt…', () => setEncryptState({ open: true, mode: 'decrypt' }), false, false, <Unlock size={13} />)}
        {insideCloud && targetNodes.length > 0 && (
          <>
            {item('Always keep on device', () => { setCloudAvailability(targetNodes.map((n) => n.id), 'synced'); toast.success('Marked available offline'); })}
            {item('Free up space (cloud only)', () => { setCloudAvailability(targetNodes.map((n) => n.id), 'cloud_only'); toast.success('Freed local cache'); })}
          </>
        )}

        <div className="my-1 border-t border-[var(--border-hairline)]" />

        {targetNodes.length > 0 && (
          <div className="px-2.5 py-1 flex flex-wrap items-center gap-1">
            <Tag size={11} className="text-[var(--text-tertiary)] mr-0.5" />
            {(meta?.availableTags ?? []).map((tg) => (
              <button
                key={tg}
                type="button"
                onClick={() => {
                  toggleTag(targetNodes.map((n) => n.id), tg);
                  toast.show(`Toggled tag "${tg}"`);
                  setContextMenu(null);
                }}
                className={cn(
                  'px-1.5 py-0.5 text-[10px] rounded-[4px] border cursor-pointer',
                  node?.tags.includes(tg)
                    ? 'border-[var(--border-strong)] bg-[var(--bg-surface-active)] font-medium'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
                )}
              >
                {tg}
              </button>
            ))}
          </div>
        )}

        <div className="px-2.5 py-1 text-[10px] font-mono text-[var(--text-tertiary)] uppercase">Send to</div>
        <div className="grid grid-cols-2 gap-0.5 px-1 pb-1">
          <button type="button" onClick={() => { setContextMenu(null); if (meta) queueOrRunTransfer(targetNodes.map((n) => n.id), meta.defaultUsbPath, 'copy'); }} className="px-1.5 py-1 text-[11px] rounded-[4px] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] cursor-pointer">USB {meta?.defaultUsbPath.replace(/\\+$/, '') ?? ''}</button>
          <button type="button" onClick={() => { setContextMenu(null); setSendPhoneOpen(true); }} className="px-1.5 py-1 text-[11px] rounded-[4px] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] cursor-pointer inline-flex items-center justify-center gap-1"><Smartphone size={11} />Phone</button>
          <button type="button" onClick={() => { setContextMenu(null); toast.success('Prepared email draft (simulated)'); }} className="px-1.5 py-1 text-[11px] rounded-[4px] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] cursor-pointer">Email</button>
          <button type="button" onClick={() => { setContextMenu(null); if (node && meta) createFile(meta.defaultDesktopPath, `${node.name}.lnk`, `Target=${node.path}`); toast.success('Sent shortcut to Desktop'); }} className="px-1.5 py-1 text-[11px] rounded-[4px] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] cursor-pointer">Desktop</button>
        </div>

        <div className="my-1 border-t border-[var(--border-hairline)]" />

        {node && item('Compare folders / files…', () => setCompareState({ open: true, mode: selectedNodes.length === 2 ? 'files' : 'folders', left: selectedNodes[0] ?? null, right: selectedNodes[1] ?? null }))}
        {node && item('Copy path', () => { navigator.clipboard?.writeText(node.path).catch(() => {}); toast.success('Copied path'); })}
        {node && item('Copy name', () => { navigator.clipboard?.writeText(node.name).catch(() => {}); toast.success('Copied name'); })}
        {node && item('Analyze size', () => navigate('/storage/analyze'))}
        {item('Clean here', () => navigate('/storage/cleanup/junk'))}
        {node && item('What is locking this file?', () => setLockNode(node), false, false, <Shield size={13} />)}
        {node && item('Properties', () => setPropertiesOpen(true))}

        <div className="my-1 border-t border-[var(--border-hairline)]" />

        {item('Delete', () => handleDeleteRequest(false), targetNodes.length === 0 || readOnlyMode || insideArchive, true, <Trash2 size={13} />)}
        {item('Delete permanently', () => handleDeleteRequest(true), targetNodes.length === 0 || readOnlyMode || insideArchive, true)}
        {item('Shred (secure wipe)…', () => setShredOpen(true), targetNodes.length === 0 || readOnlyMode || insideArchive, true, <Flame size={13} />)}
      </div>
    );
  };

  if (!meta || !activeTab) {
    return (
      <div className="space-y-4">
        <PageHeader kicker="FILES" title="Explorer" subtitle="Loading virtual filesystem…" />
        <Card className="p-4 space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        kicker="FILES"
        title="Explorer"
        subtitle="Dual-pane file browser with archives, batch rename, compare, shred, and terminal"
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={terminalOpen ? 'primary' : 'secondary'}
              iconLeft={<Terminal size={13} />}
              onClick={() => setTerminalOpen((v) => !v)}
            >
              Terminal
            </Button>
            <Button
              size="sm"
              variant={dualPane ? 'primary' : 'secondary'}
              iconLeft={<Columns2 size={13} />}
              onClick={() => setDualPane((d) => !d)}
            >
              {dualPane ? 'Dual pane' : 'Single pane'}
            </Button>
            <div className="relative">
              <Button
                size="sm"
                variant="secondary"
                iconLeft={<CurrentViewIcon size={13} />}
                iconRight={<ChevronDown size={12} className="opacity-60" />}
                onClick={(e) => {
                  e.stopPropagation();
                  setViewModeMenuOpen((v) => !v);
                }}
                title="Change folder view"
                aria-expanded={viewModeMenuOpen}
                aria-haspopup="menu"
              >
                {currentView.label}
              </Button>
              {viewModeMenuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-full mt-1 z-50 w-60 p-1.5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg"
                >
                  <div className="font-mono-label px-2 py-1">VIEW MODE</div>
                  {VIEW_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = opt.value === viewMode;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setFolderView(currentPath, { ...viewPrefs, viewMode: opt.value });
                          setViewModeMenuOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[5px] text-left cursor-pointer',
                          active ? 'bg-[var(--bg-surface-active)]' : 'hover:bg-[var(--bg-surface-hover)]',
                        )}
                      >
                        <Icon size={14} className={active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-medium text-[var(--text-primary)]">{opt.label}</span>
                          <span className="block text-[10px] text-[var(--text-tertiary)]">{opt.description}</span>
                        </span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-primary)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        }
      />

      <PageStateBoundary>
        <div className="space-y-2.5">
          {/* Tab strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {tabs.map((t) => (
              <div
                key={t.id}
                onClick={() => setActiveTabId(t.id)}
                onDragOver={(e) => { e.preventDefault(); setDropTarget(`tab:${t.id}`); }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(e) => handleDropToPath(e, t.path)}
                className={cn(
                  'inline-flex items-center gap-2 h-8 px-3 rounded-[var(--radius-control)] border text-xs font-medium cursor-pointer shrink-0',
                  transitions && 'transition-colors',
                  dropTarget === `tab:${t.id}` && 'ring-2 ring-[var(--accent-primary)]',
                  t.id === activeTabId
                    ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)]',
                )}
              >
                {isArchivePath(t.path) ? <FileArchive size={13} /> : <Folder size={13} />}
                <span>{labelFromPath(t.path)}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    aria-label="Close tab"
                    onClick={(e) => { e.stopPropagation(); closeTab(t.id); }}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => openNewTab(meta.defaultNewTabPath)}
              className="h-8 w-8 rounded-[var(--radius-control)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
              title="New tab (Ctrl+T)"
            >
              <Plus size={14} />
            </button>
          </div>

          {/* Address bar + Filter + Toolbar */}
          <Card padding="sm" className="space-y-2">
            {/* Row 1: Nav + Breadcrumb/Path + Star + Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center gap-0.5">
                <Button size="sm" variant="ghost" disabled={activeTab.back.length === 0} onClick={goBack} title="Back (Alt+Left)"><ArrowLeft size={13} /></Button>
                <Button size="sm" variant="ghost" disabled={activeTab.forward.length === 0} onClick={goForward} title="Forward (Alt+Right)"><ArrowRight size={13} /></Button>
                <Button size="sm" variant="ghost" onClick={goUp} title="Up (Alt+Up)"><ArrowUp size={13} /></Button>
                <Button size="sm" variant="ghost" onClick={() => toast.show('Refreshed', currentPath)} title="Refresh (F5)"><RefreshCw size={13} /></Button>
              </div>

              <div className="flex-1 min-w-[220px] flex items-center gap-1 px-2 h-8 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)]">
                {editingPath ? (
                  <form
                    className="w-full"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (pathDraft.trim()) navigateTo(pathDraft.trim());
                    }}
                  >
                    <input
                      ref={pathInputRef}
                      value={pathDraft}
                      onChange={(e) => setPathDraft(e.target.value)}
                      onBlur={() => setEditingPath(false)}
                      className="w-full bg-transparent font-mono text-xs outline-none"
                    />
                  </form>
                ) : (
                  <div
                    className="flex items-center gap-0.5 overflow-x-auto flex-1 cursor-text"
                    onClick={() => { setPathDraft(currentPath); setEditingPath(true); setTimeout(() => pathInputRef.current?.select(), 20); }}
                  >
                    {breadcrumbs.map((bc, idx) => (
                      <div key={bc.path} className="inline-flex items-center gap-0.5 shrink-0">
                        {idx > 0 && <ChevronRight size={11} className="text-[var(--text-tertiary)]" />}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); navigateTo(bc.path); }}
                          className="inline-flex items-center gap-1 px-1 py-0.5 rounded-[4px] text-xs font-mono hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                        >
                          {bc.isArchive && <FileArchive size={11} className="text-[var(--status-warn)]" />}
                          <span>{bc.label}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isPinned) {
                      const target = pinned.find((p) => p.path.toLowerCase() === currentPath.toLowerCase());
                      if (target) removePinned(target.id);
                      toast.show('Removed bookmark');
                    } else {
                      addPinned(labelFromPath(currentPath), currentPath);
                      toast.success('Pinned to sidebar', labelFromPath(currentPath));
                    }
                  }}
                  className="p-1 text-[var(--text-tertiary)] hover:text-[var(--status-warn)] cursor-pointer shrink-0"
                  title={isPinned ? 'Unpin folder' : 'Pin folder'}
                >
                  <Star size={13} fill={isPinned ? 'currentColor' : 'none'} className={isPinned ? 'text-[var(--status-warn)]' : ''} />
                </button>
              </div>

              <div className="relative w-52 shrink-0">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  ref={filterInputRef}
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter folder (Ctrl+F)"
                  className="w-full h-8 pl-8 pr-7 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] text-xs outline-none focus:border-[var(--border-strong)]"
                />
                {filterText && (
                  <button
                    type="button"
                    onClick={() => setFilterText('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Operations toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[var(--border-hairline)]">
              {/* New dropdown */}
              <div className="relative">
                <Button size="sm" variant="secondary" iconLeft={<Plus size={13} />} disabled={readOnlyMode || insideArchive} onClick={() => setNewMenuOpen((v) => !v)}>
                  New
                </Button>
                {newMenuOpen && (
                  <div className="absolute left-0 mt-1 z-40 w-44 p-1 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg space-y-0.5">
                    {[
                      { label: 'Folder', fn: () => createFolder(currentPath, meta.defaultNewFolderName) },
                      { label: 'Text file (.txt)', fn: () => createFile(currentPath, 'notes.txt', '') },
                      { label: 'Markdown (.md)', fn: () => createFile(currentPath, 'readme.md', '# New Note\n') },
                      { label: 'HTML (.html)', fn: () => createFile(currentPath, 'index.html', '<!doctype html>\n<html></html>') },
                      { label: 'Shortcut (.lnk)', fn: () => createFile(currentPath, 'Shortcut.lnk', `Target=${meta.defaultUserRoot}`) },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => { setNewMenuOpen(false); const r = opt.fn(); handleOpResult(r, opt.fn, `Created ${opt.label}`); }}
                        className="w-full text-left px-2.5 py-1.5 text-xs rounded-[5px] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Undo / Redo with history dropdown */}
              <div className="relative inline-flex items-center">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!history.some((h) => h.undoable && !h.undone && !h.irreversible)}
                  onClick={() => { const u = undo(); toast.show(u ? `Undid: ${u.label}` : 'Nothing to undo'); }}
                  title="Undo (Ctrl+Z)"
                >
                  <Undo2 size={13} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={redoStack.length === 0}
                  onClick={() => { const r = redo(); toast.show(r ? `Redid: ${r.label}` : 'Nothing to redo'); }}
                  title="Redo (Ctrl+Y)"
                >
                  <Redo2 size={13} />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setUndoMenuOpen((v) => !v)} title="History (last 20)">
                  <MoreHorizontal size={13} />
                </Button>
                {undoMenuOpen && (
                  <div className="absolute left-0 top-full mt-1 z-40 w-80 max-h-64 overflow-y-auto p-1.5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg space-y-0.5">
                    <div className="flex items-center justify-between px-2 py-1">
                      <span className="font-mono-label">OPERATION HISTORY</span>
                      <button type="button" onClick={() => setUndoMenuOpen(false)} className="text-[var(--text-tertiary)] cursor-pointer"><X size={12} /></button>
                    </div>
                    {history.slice(0, 20).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        disabled={!h.undoable || h.undone || h.irreversible}
                        onClick={() => { undoToEntry(h.id); setUndoMenuOpen(false); toast.show('Reverted to point', h.label); }}
                        className="w-full text-left px-2 py-1.5 rounded-[5px] hover:bg-[var(--bg-surface-hover)] disabled:opacity-45 cursor-pointer text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium truncate">{h.label}</span>
                          {h.irreversible ? <Pill tone="critical">Irreversible</Pill> : h.undone ? <Pill tone="idle">Undone</Pill> : null}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-tertiary)]">{h.timestamp}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="h-4 w-px bg-[var(--border-hairline)] mx-0.5" />

              {/* Select helpers */}
              <div className="relative">
                <Button size="sm" variant="ghost" onClick={() => setSelectMenuOpen((v) => !v)}>Select</Button>
                {selectMenuOpen && (
                  <div className="absolute left-0 mt-1 z-40 w-48 p-1 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg space-y-0.5">
                    <button type="button" onClick={() => { setSelectedIds(visibleItems.map((n) => n.id)); setSelectMenuOpen(false); }} className="w-full text-left px-2.5 py-1.5 text-xs rounded-[5px] hover:bg-[var(--bg-surface-hover)] cursor-pointer">Select all</button>
                    <button type="button" onClick={() => { setSelectedIds(visibleItems.filter((n) => !selectedIds.includes(n.id)).map((n) => n.id)); setSelectMenuOpen(false); }} className="w-full text-left px-2.5 py-1.5 text-xs rounded-[5px] hover:bg-[var(--bg-surface-hover)] cursor-pointer">Invert selection</button>
                    <button type="button" onClick={() => { setSelectPatternOpen(true); setSelectMenuOpen(false); }} className="w-full text-left px-2.5 py-1.5 text-xs rounded-[5px] hover:bg-[var(--bg-surface-hover)] cursor-pointer">Select by pattern…</button>
                    <button type="button" disabled={!primarySelected} onClick={() => { if (primarySelected) setSelectedIds(visibleItems.filter((n) => n.ext === primarySelected.ext).map((n) => n.id)); setSelectMenuOpen(false); }} className="w-full text-left px-2.5 py-1.5 text-xs rounded-[5px] hover:bg-[var(--bg-surface-hover)] disabled:opacity-40 cursor-pointer">Select same type</button>
                    <button type="button" onClick={() => { setNewerThanOpen(true); setSelectMenuOpen(false); }} className="w-full text-left px-2.5 py-1.5 text-xs rounded-[5px] hover:bg-[var(--bg-surface-hover)] cursor-pointer">Select newer than…</button>
                  </div>
                )}
              </div>

              <Button size="sm" variant="ghost" disabled={selectedIds.length === 0} iconLeft={<Pencil size={13} />} onClick={() => setBatchRenameOpen(true)}>
                Batch rename
              </Button>
              <Button size="sm" variant="ghost" disabled={selectedIds.length === 0} iconLeft={<FileArchive size={13} />} onClick={() => setCompressState({ open: true, format: 'zip' })}>
                Compress
              </Button>
              <Button size="sm" variant="ghost" iconLeft={<GitCompare size={13} />} onClick={() => setCompareState({ open: true, mode: selectedNodes.length === 2 ? 'files' : 'folders', left: selectedNodes[0] ?? null, right: selectedNodes[1] ?? null })}>
                Compare
              </Button>
              <Button size="sm" variant="ghost" disabled={selectedIds.length === 0 || readOnlyMode || insideArchive} iconLeft={<Flame size={13} />} onClick={() => setShredOpen(true)}>
                Shred
              </Button>
              <Button
                size="sm"
                variant={sidePreviewOpen ? 'primary' : 'ghost'}
                iconLeft={<Eye size={13} />}
                onClick={() => setSidePreviewOpen((v) => !v)}
                title={sidePreviewOpen ? 'Fold preview pane' : 'Open preview pane'}
              >
                Preview
              </Button>

              {/* View options */}
              <div className="relative ml-auto">
                <Button size="sm" variant="ghost" onClick={() => setViewMenuOpen((v) => !v)}>View</Button>
                {viewMenuOpen && (
                  <div className="absolute right-0 mt-1 z-40 w-52 p-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg space-y-2 text-xs">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span>Show hidden & system</span>
                      <input type="checkbox" checked={showHidden} onChange={(e) => updateSettings({ showHidden: e.target.checked })} />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span>Show file extensions</span>
                      <input type="checkbox" checked={showExtensions} onChange={(e) => updateSettings({ showExtensions: e.target.checked })} />
                    </label>
                    <button type="button" onClick={() => setViewMenuOpen(false)} className="w-full text-center text-[11px] font-mono text-[var(--text-tertiary)] pt-1 border-t border-[var(--border-hairline)] cursor-pointer">Close</button>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Banners */}
          {readOnlyMode && (
            <div className="px-3 py-2 rounded-[var(--radius-control)] bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] flex items-center justify-between text-xs text-[var(--status-warn)]">
              <span className="inline-flex items-center gap-2 font-medium"><Lock size={13} /> Read-only mode enabled — destructive actions are disabled.</span>
              <Button size="sm" variant="secondary" onClick={() => updateSettings({ readOnlyMode: false })}>Disable</Button>
            </div>
          )}
          {insideArchive && (
            <div className="px-3 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2"><FileArchive size={14} className="text-[var(--status-warn)]" /> Archive is read-only. Extract to edit.</span>
              <div className="flex gap-2">
                {currentArchiveNode && (
                  <Button size="sm" variant="secondary" onClick={() => setTestArchiveTarget(currentArchiveNode)}>Test integrity</Button>
                )}
                {currentArchiveNode && (
                  <Button size="sm" variant="primary" onClick={() => setExtractTarget({ archive: currentArchiveNode })}>Extract all</Button>
                )}
              </div>
            </div>
          )}
          {simError && (
            <div className="px-3 py-2.5 rounded-[var(--radius-control)] bg-[var(--status-crit-bg)] border border-[var(--status-crit-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--status-crit)]">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle size={14} /> <strong>{simError.err.title}:</strong> {simError.err.message}
              </span>
              <div className="flex items-center gap-1.5">
                {simError.err.retryable && <Button size="sm" variant="secondary" onClick={simError.retry}>Retry</Button>}
                {simError.err.needsAdmin && (
                  <Button size="sm" variant="secondary" onClick={() => { setElevation('administrator'); toast.success('Administrator mode enabled'); simError.retry(); }}>
                    Run as administrator
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setSimError(null)}>Skip</Button>
              </div>
            </div>
          )}

          {/* Main 3-column workspace */}
          <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-3 items-start">
            {/* Sidebar */}
            <Card padding="sm" className="sticky top-3 h-fit space-y-3 text-xs max-h-[540px] overflow-y-auto">
              {/* Pinned */}
              <div className="space-y-0.5">
                <div className="font-mono-label px-2 mb-1">PINNED</div>
                {pinned.map((p, idx) => (
                  <div
                    key={p.id}
                    onDragOver={(e) => { e.preventDefault(); setDropTarget(p.path); }}
                    onDragLeave={() => setDropTarget(null)}
                    onDrop={(e) => handleDropToPath(e, p.path)}
                    className={cn(
                      'group flex items-center gap-1 px-2 py-1 rounded-[6px]',
                      dropTarget === p.path && 'ring-1 ring-[var(--accent-primary)]',
                      currentPath.toLowerCase() === p.path.toLowerCase()
                        ? 'bg-[var(--bg-surface-active)] font-medium'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]',
                    )}
                  >
                    {renamingPinId === p.id ? (
                      <input
                        autoFocus
                        value={pinDraft}
                        onChange={(e) => setPinDraft(e.target.value)}
                        onBlur={() => { if (pinDraft.trim()) renamePinned(p.id, pinDraft.trim()); setRenamingPinId(null); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { if (pinDraft.trim()) renamePinned(p.id, pinDraft.trim()); setRenamingPinId(null); } }}
                        className="flex-1 min-w-0 bg-[var(--bg-surface)] px-1 rounded border border-[var(--border-strong)] text-xs outline-none"
                      />
                    ) : (
                      <button type="button" onClick={() => navigateTo(p.path)} className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer">
                        <Folder size={12} className="shrink-0" />
                        <span className="truncate">{p.label}</span>
                      </button>
                    )}
                    <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                      {idx > 0 && <button type="button" onClick={() => movePinned(p.id, -1)} className="cursor-pointer opacity-60 hover:opacity-100"><ArrowUp size={10} /></button>}
                      {idx < pinned.length - 1 && <button type="button" onClick={() => movePinned(p.id, 1)} className="cursor-pointer opacity-60 hover:opacity-100"><ArrowDown size={10} /></button>}
                      <button type="button" onClick={() => { setRenamingPinId(p.id); setPinDraft(p.label); }} className="cursor-pointer opacity-60 hover:opacity-100"><Pencil size={10} /></button>
                      <button type="button" onClick={() => removePinned(p.id)} className="cursor-pointer opacity-60 hover:opacity-100"><X size={10} /></button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Drives */}
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-0.5">
                <div className="font-mono-label px-2 mb-1">DRIVES</div>
                {locations.filter((l) => l.kind === 'local' || l.kind === 'usb' || l.kind === 'iso').map((d) => (
                  <div key={d.id} className="flex items-center gap-1 px-2 py-1 rounded-[6px] hover:bg-[var(--bg-surface-hover)]">
                    <button
                      type="button"
                      disabled={d.ejected}
                      onClick={() => navigateTo(d.path)}
                      className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer disabled:opacity-40"
                    >
                      {d.kind === 'usb' ? <Usb size={12} className="shrink-0" /> : d.kind === 'iso' ? <FileArchive size={12} className="shrink-0" /> : <HardDrive size={12} className="shrink-0" />}
                      <span className="font-mono text-[11px] truncate">{d.name}</span>
                    </button>
                    {d.kind === 'usb' && !d.ejected && (
                      <button
                        type="button"
                        onClick={() => { ejectUsb(); toast.success(`Safe to remove ${d.path}`, 'Reconnect via Dev panel (Ctrl+Shift+D).'); }}
                        className="text-[10px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                      >
                        Eject
                      </button>
                    )}
                    {d.kind === 'iso' && (
                      <button
                        type="button"
                        onClick={() => { unmountIso(); toast.show(`Ejected ${d.name}`); }}
                        className="text-[10px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                      >
                        Eject
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Network & Cloud */}
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1">
                <div className="flex items-center justify-between px-2">
                  <span className="font-mono-label">LOCATIONS</span>
                  <button type="button" onClick={() => setAddLocationOpen(true)} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer" title="Add network location">
                    <Plus size={12} />
                  </button>
                </div>
                {locations.filter((l) => l.kind === 'network' || l.kind === 'cloud').map((loc) => (
                  <div key={loc.id} className="px-2 py-1 rounded-[6px] hover:bg-[var(--bg-surface-hover)] space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (loc.status === 'Offline') {
                          setLocationStatus(loc.id, 'Connecting');
                          window.setTimeout(() => {
                            setLocationStatus(loc.id, 'Connected');
                            toast.success('Reconnected', loc.name);
                          }, 800);
                        } else {
                          navigateTo(loc.path);
                        }
                      }}
                      className="w-full flex items-center justify-between gap-1 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {loc.kind === 'cloud' ? <Cloud size={12} className="shrink-0" /> : loc.status === 'Offline' ? <CloudOff size={12} className="shrink-0 text-[var(--status-crit)]" /> : <Wifi size={12} className="shrink-0" />}
                        <span className="truncate font-mono text-[11px]">{loc.name}</span>
                      </span>
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${loc.status === 'Connected' ? 'bg-[var(--series-good)]' : loc.status === 'Connecting' ? 'bg-[var(--series-warn)]' : 'bg-[var(--series-crit)]'}`} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Recent & Frequent */}
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-0.5">
                <div className="font-mono-label px-2 mb-1">RECENT</div>
                {recentFiles.slice(0, 4).map((rp) => (
                  <button
                    key={rp}
                    type="button"
                    onClick={() => { const n = getByPath(rp); if (n) setPreviewNode(n); else navigateTo(parentOfPath(rp)); }}
                    className="w-full px-2 py-1 rounded-[6px] text-left text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] truncate cursor-pointer"
                  >
                    {labelFromPath(rp)}
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-0.5">
                <div className="font-mono-label px-2 mb-1">FREQUENT</div>
                {frequentFolders.slice(0, 3).map((fp) => (
                  <button
                    key={fp}
                    type="button"
                    onClick={() => navigateTo(fp)}
                    className="w-full px-2 py-1 rounded-[6px] text-left text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] truncate cursor-pointer"
                  >
                    {labelFromPath(fp)}
                  </button>
                ))}
              </div>

              {/* Virtualized stress test trigger */}
              <div className="pt-2 border-t border-[var(--border-hairline)]">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  iconLeft={<Database size={12} />}
                  onClick={() => {
                    loadStressFolder();
                    navigateTo(meta.defaultStressPath);
                    toast.success('Loaded 5,000-item folder', 'Virtualized scrolling active.');
                  }}
                >
                  {stressLoaded ? 'Open 5,000 items' : 'Load 5,000 items'}
                </Button>
              </div>
            </Card>

            {/* Primary (+ optional Secondary) file pane + side preview */}
            <div
              className={cn(
                'min-w-0 grid gap-3',
                sidePreviewOpen ? 'grid-cols-[minmax(0,1fr)_300px]' : 'grid-cols-1',
              )}
            >
              <div className={cn('min-w-0 grid gap-3', dualPane ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1')}>
              {/* Primary pane */}
              <Card
                padding="none"
                className={cn(
                  'flex flex-col overflow-hidden min-h-[460px] max-h-[540px]',
                  activePane === 'primary' && dualPane && 'border-[var(--border-strong)]',
                  dropTarget === 'pane:primary' && 'ring-2 ring-[var(--accent-primary)]',
                )}
                onClick={() => setActivePane('primary')}
                onContextMenu={(e) => openContextMenu(e, null)}
                onDragOver={(e) => { e.preventDefault(); setDropTarget('pane:primary'); }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(e) => handleDropToPath(e, currentPath)}
              >
                {loadingRemote ? (
                  <div className="p-4 space-y-2.5">
                    {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}
                  </div>
                ) : viewMode === 'details' ? (
                  <>
                    {/* Header row */}
                    <div
                      className="grid items-center gap-2 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] font-mono text-[10.5px] text-[var(--text-tertiary)] select-none shrink-0"
                      style={{ gridTemplateColumns: detailsGridTemplate }}
                    >
                      <button type="button" onClick={() => toggleSort('name')} className="text-left cursor-pointer hover:text-[var(--text-primary)]">NAME</button>
                      {insideArchive ? (
                        <>
                          <span className="text-right">SIZE</span>
                          <span className="text-right">COMPRESSED</span>
                          <span className="text-right">RATIO</span>
                        </>
                      ) : insideCloud ? (
                        <>
                          <button type="button" onClick={() => toggleSort('modified')} className="text-left cursor-pointer hover:text-[var(--text-primary)]">MODIFIED</button>
                          <span>AVAILABILITY</span>
                          <button type="button" onClick={() => toggleSort('size')} className="text-right cursor-pointer hover:text-[var(--text-primary)]">SIZE</button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => toggleSort('modified')} className="text-left cursor-pointer hover:text-[var(--text-primary)]">MODIFIED</button>
                          <button type="button" onClick={() => toggleSort('size')} className="text-right cursor-pointer hover:text-[var(--text-primary)]">SIZE</button>
                          <button type="button" onClick={() => toggleSort('kind')} className="text-right cursor-pointer hover:text-[var(--text-primary)]">TYPE</button>
                        </>
                      )}
                    </div>

                    {/* Virtualized body */}
                    <div ref={listScrollRef} className="flex-1 overflow-y-auto relative">
                      {visibleItems.length === 0 ? (
                        <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">
                          {filterText ? `No items match "${filterText}".` : 'This folder is empty.'}
                        </div>
                      ) : (
                        <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative' }}>
                          {rowVirtualizer.getVirtualItems().map((vRow) => {
                            const node = visibleItems[vRow.index];
                            const isSel = selectedIds.includes(node.id);
                            const isRen = renamingId === node.id;
                            const ratio = node.compressedSize && node.size > 0
                              ? `${Math.round((node.compressedSize / node.size) * 100)}%`
                              : '—';

                            return (
                              <div
                                key={node.id}
                                draggable={!isRen}
                                onDragStart={(e) => handleDragStart(e, node)}
                                onDragEnd={() => { setDragState(null); setDropTarget(null); }}
                                onClick={(e) => { e.stopPropagation(); handleRowClick(e, node); }}
                                onDoubleClick={() => handleOpenNode(node)}
                                onContextMenu={(e) => { e.stopPropagation(); openContextMenu(e, node); }}
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  width: '100%',
                                  height: vRow.size,
                                  transform: `translateY(${vRow.start}px)`,
                                  gridTemplateColumns: detailsGridTemplate,
                                }}
                                className={cn(
                                  'grid items-center gap-2 px-3 border-b border-[var(--border-hairline)] text-xs cursor-pointer select-none',
                                  isSel ? 'bg-[var(--bg-surface-active)]' : 'hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {fileIcon(node)}
                                  {isRen ? (
                                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                      <input
                                        ref={renameInputRef}
                                        value={renameDraft}
                                        onChange={(e) => { setRenameDraft(e.target.value); setRenameWarning(null); }}
                                        onBlur={commitRename}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') commitRename();
                                          if (e.key === 'Escape') { setRenamingId(null); setRenameWarning(null); }
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-xs outline-none"
                                      />
                                      {renameWarning && <span className="text-[10px] text-[var(--status-crit)] shrink-0">{renameWarning}</span>}
                                    </div>
                                  ) : (
                                    <>
                                      <span className="truncate font-medium">
                                        <HighlightText text={stripDisplayExt(node, showExtensions)} query={filterText} />
                                      </span>
                                      {node.encrypted && <Lock size={11} className="text-[var(--status-warn)] shrink-0" />}
                                      {node.lockedBy && <Pill tone="warning">Locked</Pill>}
                                      {node.corrupt && <Pill tone="critical">CRC</Pill>}
                                      {node.tags.slice(0, 1).map((tg) => (
                                        <span key={tg} className="text-[10px] font-mono text-[var(--text-tertiary)] hidden sm:inline shrink-0">#{tg}</span>
                                      ))}
                                    </>
                                  )}
                                </div>

                                {insideArchive ? (
                                  <>
                                    <span className="font-mono text-[11px] text-right text-[var(--text-secondary)]">{node.kind === 'folder' ? '—' : formatBytes(node.size)}</span>
                                    <span className="font-mono text-[11px] text-right text-[var(--text-secondary)]">{node.compressedSize ? formatBytes(node.compressedSize) : '—'}</span>
                                    <span className="font-mono text-[11px] text-right text-[var(--text-tertiary)]">{ratio}</span>
                                  </>
                                ) : insideCloud ? (
                                  <>
                                    <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate">{node.modified}</span>
                                    <div>{cloudBadge(node)}</div>
                                    <span className="font-mono text-[11px] text-right text-[var(--text-secondary)]">{node.kind === 'folder' ? '—' : formatBytes(node.size)}</span>
                                  </>
                                ) : (
                                  <>
                                    <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate">{node.modified}</span>
                                    <span className="font-mono text-[11px] text-right text-[var(--text-secondary)] tabular-nums">{node.kind === 'folder' ? '—' : formatBytes(node.size)}</span>
                                    <span className="font-mono text-[10.5px] text-right text-[var(--text-tertiary)] uppercase truncate">{node.kind === 'folder' ? 'DIR' : node.ext || node.kind}</span>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                ) : viewMode === 'content' ? (
                  <div className="flex-1 overflow-y-auto">
                    {visibleItems.length === 0 ? (
                      <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">{emptyMessage}</div>
                    ) : (
                      <>
                        <div className="sticky top-0 z-10 grid grid-cols-[1fr_64px] sm:grid-cols-[1fr_118px_72px] gap-3 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] font-mono text-[10.5px] text-[var(--text-tertiary)] select-none">
                          <span>NAME</span>
                          <span className="hidden sm:block">MODIFIED</span>
                          <span className="text-right">SIZE</span>
                        </div>
                        <div className="divide-y divide-[var(--border-hairline)]">
                          {displayItems.map((node) => {
                            const isSel = selectedIds.includes(node.id);
                            return (
                              <div
                                key={node.id}
                                {...itemEvents(node)}
                                className={cn(
                                  'flex items-center gap-3 px-3 py-2 cursor-pointer select-none',
                                  isSel ? 'bg-[var(--bg-surface-active)]' : 'hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                <div className="w-9 h-9 shrink-0 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center">
                                  {fileIcon(node, 20)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {renderName(node, 'truncate text-xs font-medium')}
                                    {node.encrypted && <Lock size={11} className="text-[var(--status-warn)] shrink-0" />}
                                    {node.lockedBy && <Pill tone="warning">Locked</Pill>}
                                    {node.corrupt && <Pill tone="critical">CRC</Pill>}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-[var(--text-tertiary)]">
                                    <span>{itemTypeLabel(node)}</span>
                                    {node.tags.slice(0, 3).map((tg) => <span key={tg}>#{tg}</span>)}
                                  </div>
                                </div>
                                <span className="hidden sm:block w-[118px] shrink-0 truncate font-mono text-[11px] text-[var(--text-secondary)]">{node.modified}</span>
                                <span className="w-[64px] sm:w-[72px] shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                                  {node.kind === 'folder' ? '—' : formatBytes(node.size)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {limitNote}
                      </>
                    )}
                  </div>
                ) : viewMode === 'list' ? (
                  <div className="flex-1 overflow-y-auto p-2">
                    {visibleItems.length === 0 ? (
                      <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">{emptyMessage}</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-2 gap-y-0.5 content-start">
                          {displayItems.map((node) => {
                            const isSel = selectedIds.includes(node.id);
                            return (
                              <div
                                key={node.id}
                                {...itemEvents(node)}
                                className={cn(
                                  'flex items-center gap-2 h-8 px-2 rounded-[5px] border border-transparent cursor-pointer select-none text-xs',
                                  isSel ? 'bg-[var(--bg-surface-active)] border-[var(--border-strong)]' : 'hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                {fileIcon(node, 15)}
                                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                  {renderName(node, 'truncate font-medium')}
                                  {node.encrypted && <Lock size={10} className="text-[var(--status-warn)] shrink-0" />}
                                  {node.lockedBy && <Lock size={10} className="text-[var(--status-warn)] shrink-0" />}
                                </div>
                                <span className="shrink-0 font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums">
                                  {node.kind === 'folder' ? '' : formatBytes(node.size)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {limitNote}
                      </>
                    )}
                  </div>
                ) : viewMode === 'tiles' ? (
                  <div className="flex-1 overflow-y-auto p-3">
                    {visibleItems.length === 0 ? (
                      <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">{emptyMessage}</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start">
                          {displayItems.map((node) => {
                            const isSel = selectedIds.includes(node.id);
                            return (
                              <div
                                key={node.id}
                                {...itemEvents(node)}
                                className={cn(
                                  'flex items-center gap-3 p-3 rounded-[var(--radius-control)] border cursor-pointer select-none',
                                  isSel ? 'border-[var(--border-strong)] bg-[var(--bg-surface-active)]' : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                <div className="w-11 h-11 shrink-0 rounded-[8px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center">
                                  {fileIcon(node, 24)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {renderName(node, 'truncate text-xs font-medium')}
                                    {node.encrypted && <Lock size={10} className="text-[var(--status-warn)] shrink-0" />}
                                    {node.lockedBy && <Lock size={10} className="text-[var(--status-warn)] shrink-0" />}
                                  </div>
                                  <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-tertiary)]">
                                    {node.kind === 'folder' ? `Folder · ${node.modified}` : `${formatBytes(node.size)} · ${itemTypeLabel(node)}`}
                                  </div>
                                  {node.tags.length > 0 && (
                                    <div className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] text-[var(--text-tertiary)]">
                                      {node.tags.slice(0, 3).map((tg) => <span key={tg}>#{tg}</span>)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {limitNote}
                      </>
                    )}
                  </div>
                ) : viewMode === 'small-icons' ? (
                  <div className="flex-1 overflow-y-auto p-3">
                    {visibleItems.length === 0 ? (
                      <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">{emptyMessage}</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-1.5 content-start">
                          {displayItems.map((node) => {
                            const isSel = selectedIds.includes(node.id);
                            return (
                              <div
                                key={node.id}
                                {...itemEvents(node)}
                                className={cn(
                                  'flex flex-col items-center gap-1.5 px-2 py-2 rounded-[var(--radius-control)] border cursor-pointer select-none text-center',
                                  isSel ? 'border-[var(--border-strong)] bg-[var(--bg-surface-active)]' : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                <div className="h-7 w-7 flex items-center justify-center">{fileIcon(node, 20)}</div>
                                <div className="w-full min-w-0 flex items-start justify-center gap-1">
                                  {renderName(node, 'line-clamp-2 break-words text-[11px] font-medium leading-tight')}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {limitNote}
                      </>
                    )}
                  </div>
                ) : viewMode === 'medium-icons' ? (
                  <div className="flex-1 overflow-y-auto p-3">
                    {visibleItems.length === 0 ? (
                      <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">{emptyMessage}</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(122px,1fr))] gap-2 content-start">
                          {displayItems.map((node) => {
                            const isSel = selectedIds.includes(node.id);
                            return (
                              <div
                                key={node.id}
                                {...itemEvents(node)}
                                className={cn(
                                  'flex flex-col gap-1.5 p-2.5 rounded-[var(--radius-control)] border cursor-pointer select-none',
                                  isSel ? 'border-[var(--border-strong)] bg-[var(--bg-surface-active)]' : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                <div className="h-20 rounded-[6px] bg-[var(--bg-surface-subtle)] flex items-center justify-center">
                                  {fileIcon(node, 36)}
                                </div>
                                <div className="flex items-center gap-1 min-w-0">
                                  {renderName(node, 'truncate text-xs font-medium')}
                                  {node.lockedBy && <Lock size={9} className="text-[var(--status-warn)] shrink-0" />}
                                </div>
                                <div className="font-mono text-[10px] text-[var(--text-tertiary)] truncate">
                                  {node.kind === 'folder' ? 'Folder' : formatBytes(node.size)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {limitNote}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto p-3">
                    {visibleItems.length === 0 ? (
                      <div className="py-16 text-center text-xs text-[var(--text-tertiary)]">{emptyMessage}</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-3 content-start">
                          {displayItems.map((node) => {
                            const isSel = selectedIds.includes(node.id);
                            return (
                              <div
                                key={node.id}
                                {...itemEvents(node)}
                                className={cn(
                                  'flex flex-col items-center gap-2 p-3 rounded-[var(--radius-control)] border cursor-pointer select-none text-center',
                                  isSel ? 'border-[var(--border-strong)] bg-[var(--bg-surface-active)]' : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)]',
                                  node.attrs.hidden && 'opacity-60',
                                )}
                              >
                                <div className="h-28 w-full rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center">
                                  {fileIcon(node, 56)}
                                </div>
                                <div className="w-full flex items-center justify-center gap-1">
                                  {renderName(node, 'line-clamp-2 break-words text-[13px] font-medium leading-snug')}
                                  {node.lockedBy && <Lock size={10} className="text-[var(--status-warn)] shrink-0" />}
                                </div>
                                <div className="w-full truncate font-mono text-[10px] text-[var(--text-tertiary)]">
                                  {node.kind === 'folder' ? `Folder · ${node.modified}` : `${formatBytes(node.size)} · ${itemTypeLabel(node)}`}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {limitNote}
                      </>
                    )}
                  </div>
                )}
              </Card>

              {/* Secondary Dual Pane */}
              {dualPane && (
                <Card
                  padding="none"
                  className={cn(
                    'flex flex-col overflow-hidden min-h-[460px] max-h-[540px]',
                    activePane === 'secondary' && 'border-[var(--border-strong)]',
                    dropTarget === 'pane:secondary' && 'ring-2 ring-[var(--accent-primary)]',
                  )}
                  onClick={() => setActivePane('secondary')}
                  onDragOver={(e) => { e.preventDefault(); setDropTarget('pane:secondary'); }}
                  onDragLeave={() => setDropTarget(null)}
                  onDrop={(e) => handleDropToPath(e, otherPanePath)}
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)]">
                    <span className="font-mono text-[11px] truncate">{otherPanePath}</span>
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="ghost" onClick={() => setOtherPanePath(parentOfPath(otherPanePath))}><ArrowUp size={12} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => setOtherPanePath(meta.defaultOtherPanePath)}>{meta.defaultOtherPanePath.slice(0, 3)}</Button>
                      <Button size="sm" variant="ghost" onClick={() => setOtherPanePath(meta.defaultUsbPath)}>{meta.defaultUsbPath.replace(/\\$/, '')}</Button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                    {otherPaneItems.map((n) => (
                      <div
                        key={n.id}
                        onDoubleClick={() => { if (n.kind === 'folder' || n.kind === 'archive') setOtherPanePath(n.path); else setPreviewNode(n); }}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {fileIcon(n, 14)}
                          <span className="truncate">{n.name}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-tertiary)] shrink-0">{n.kind === 'folder' ? 'DIR' : formatBytes(n.size)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
              </div>

              {sidePreviewOpen && (
                <SidePreviewPane
                  item={primarySelected}
                  siblings={visibleItems}
                  onNavigate={(n) => setSelectedIds([n.id])}
                  onOpenEditor={(n) => setEditorNode(n)}
                  onExpand={() => { if (primarySelected) setPreviewNode(primarySelected); }}
                  onClose={() => setSidePreviewOpen(false)}
                />
              )}
            </div>
          </div>

          {/* Status Bar */}
          <div className="relative flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-mono text-[var(--text-secondary)]">
            <div className="flex flex-wrap items-center gap-3">
              <span>{visibleItems.length.toLocaleString()} items</span>
              {selectedIds.length > 0 && (
                <span className="text-[var(--text-primary)] font-medium">
                  {selectedIds.length} selected ({formatBytes(selectedTotalBytes)})
                </span>
              )}
              {activeDrive?.freeBytes !== undefined && (
                <span>Free: {formatBytes(activeDrive.freeBytes)}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ readOnlyMode: !readOnlyMode })}
                className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border cursor-pointer',
                  readOnlyMode ? 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]' : 'border-[var(--border-hairline)]',
                )}
              >
                {readOnlyMode ? <Lock size={11} /> : <Unlock size={11} />}
                {readOnlyMode ? 'Read-only' : 'Read/write'}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setClipPopoverOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <Clipboard size={11} /> Clipboard ({clipboardHistory.length})
                </button>
                {clipPopoverOpen && (
                  <div className="absolute right-0 bottom-full mb-2 z-50 w-72 p-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg space-y-1">
                    <div className="font-mono-label px-1">CLIPBOARD HISTORY (CTRL+SHIFT+V)</div>
                    {clipboardHistory.length === 0 ? (
                      <div className="text-[11px] text-[var(--text-tertiary)] py-2 px-1">Nothing copied yet.</div>
                    ) : (
                      clipboardHistory.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            const ids = c.paths.map((p) => getByPath(p)?.id).filter((x): x is string => !!x);
                            if (ids.length) { setClipboard(c.mode, ids); toast.show('Restored clipboard item'); }
                            setClipPopoverOpen(false);
                          }}
                          className="w-full text-left px-2 py-1 rounded-[5px] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                        >
                          <div className="text-[11px] text-[var(--text-primary)] truncate">{c.mode.toUpperCase()}: {c.label}</div>
                          <div className="text-[10px] text-[var(--text-tertiary)]">{c.timestamp}</div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTransferPopoverOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <Download size={11} />
                  {runningTransfers.length > 0 ? `${runningTransfers.length} active · ${runningTransfers[0].speedMBs} MB/s` : 'Transfers idle'}
                </button>
                {transferPopoverOpen && (
                  <div className="absolute right-0 bottom-full mb-2 z-50 w-80 p-2.5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-lg space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-label">TRANSFERS QUEUE</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTransferPopoverOpen(false);
                            useTransferStore.getState().openPicker('copy');
                          }}
                          className="text-[10px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Transfer files…
                        </button>
                        <button type="button" onClick={() => navigate('/files/transfers')} className="inline-flex items-center gap-1 text-[10px] hover:underline cursor-pointer">
                          Open all <ExternalLink size={10} />
                        </button>
                      </div>
                    </div>
                    {transfers.length === 0 ? (
                      <div className="py-2 text-center text-[11px] text-[var(--text-tertiary)]">
                        No transfers yet. Use Transfer files… to start one.
                      </div>
                    ) : (
                      transfers.slice(0, 4).map((t) => {
                        const pct = Math.round((t.copiedBytes / Math.max(1, t.totalBytes)) * 100);
                        return (
                          <div key={t.id} className="space-y-1 text-[11px]">
                            <div className="flex justify-between gap-2">
                              <span className="truncate font-medium">{t.name}</span>
                              <span className="text-[var(--text-tertiary)] shrink-0">{t.status === 'Running' ? `${pct}% · ${formatDuration(t.etaSec)}` : t.status}</span>
                            </div>
                            <ProgressBar value={pct} height="sm" tone={t.status === 'Failed' ? 'crit' : t.status === 'Completed' ? 'good' : 'default'} />
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Docked Terminal Pane */}
          <TerminalPane
            open={terminalOpen}
            onClose={() => setTerminalOpen(false)}
            explorerPath={currentPath}
            onNavigateExplorer={(p) => navigateTo(p)}
            runCommandTrigger={runTrigger}
          />
        </div>
      </PageStateBoundary>

      {/* Drag floating badge */}
      {dragState && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] px-3 py-1.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-surface)] font-mono text-xs pointer-events-none shadow-lg">
          {dragState.op.toUpperCase()} {dragState.ids.length} item{dragState.ids.length === 1 ? '' : 's'}
        </div>
      )}

      {renderContextMenu()}

      {/* All Explorer Modals */}
      <CompressModal
        open={compressState.open}
        onClose={() => setCompressState((s) => ({ ...s, open: false }))}
        items={selectedNodes}
        defaultDir={currentPath}
        defaultFormat={compressState.format}
        onShowInFolder={(dir) => navigateTo(dir)}
      />
      <ExtractModal
        open={extractTarget.archive !== null}
        onClose={() => setExtractTarget({ archive: null })}
        archive={extractTarget.archive}
        defaultDest={insideArchive ? parentOfPath(currentPath) : currentPath}
        selectedChildIds={extractTarget.childIds}
      />
      <ArchiveTestModal
        open={testArchiveTarget !== null}
        onClose={() => setTestArchiveTarget(null)}
        archive={testArchiveTarget}
      />
      <BatchRenameModal
        open={batchRenameOpen}
        onClose={() => setBatchRenameOpen(false)}
        items={selectedNodes.length > 0 ? selectedNodes : visibleItems.slice(0, 20)}
      />
      <CompareModal
        open={compareState.open}
        onClose={() => setCompareState((s) => ({ ...s, open: false }))}
        initialMode={compareState.mode}
        initialLeftFile={compareState.left}
        initialRightFile={compareState.right}
      />
      <ShredModal
        open={shredOpen}
        onClose={() => setShredOpen(false)}
        items={selectedNodes}
        onComplete={() => setSelectedIds([])}
      />
      <PropertiesModal
        open={propertiesOpen}
        onClose={() => setPropertiesOpen(false)}
        items={selectedNodes}
      />
      <QuickPreviewOverlay
        item={previewNode}
        siblings={visibleItems}
        onClose={() => setPreviewNode(null)}
        onNavigate={(n) => setPreviewNode(n)}
        onOpenEditor={(n) => { setPreviewNode(null); setEditorNode(n); }}
      />
      <TextEditorModal item={editorNode} onClose={() => setEditorNode(null)} />
      <LockDetectorModal item={lockNode} onClose={() => setLockNode(null)} />
      <FolderPickerModal
        open={folderPicker.open}
        onClose={() => setFolderPicker((s) => ({ ...s, open: false }))}
        title={folderPicker.mode === 'copy' ? 'Copy selected items to…' : 'Move selected items to…'}
        onPick={(dest) => queueOrRunTransfer(selectedIds, dest, folderPicker.mode)}
      />
      <AddLocationModal open={addLocationOpen} onClose={() => setAddLocationOpen(false)} />
      <SelectByPatternModal
        open={selectPatternOpen}
        onClose={() => setSelectPatternOpen(false)}
        nodes={visibleItems}
        onSelect={setSelectedIds}
      />
      <CreateLinkModal
        open={createLinkOpen}
        onClose={() => setCreateLinkOpen(false)}
        parentPath={currentPath}
        defaultTarget={primarySelected?.path}
      />
      <EncryptDecryptModal
        open={encryptState.open}
        onClose={() => setEncryptState((s) => ({ ...s, open: false }))}
        mode={encryptState.mode}
        items={selectedNodes}
      />
      <SendToPhoneModal open={sendPhoneOpen} onClose={() => setSendPhoneOpen(false)} items={selectedNodes} />
      <Modal
        open={newerThanOpen}
        onClose={() => setNewerThanOpen(false)}
        title="Select newer than"
        subtitle="Select items modified on or after the chosen date."
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewerThanOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setSelectedIds(visibleItems.filter((n) => n.modified.slice(0, 10) >= newerDate).map((n) => n.id));
                setNewerThanOpen(false);
              }}
            >
              Select matches
            </Button>
          </>
        }
      >
        <Input type="date" value={newerDate} onChange={(e) => setNewerDate(e.target.value)} />
      </Modal>
      <Modal
        open={openWithOtherOpen}
        onClose={() => setOpenWithOtherOpen(false)}
        title="Choose another app"
        subtitle={primarySelected?.name}
        footer={<Button variant="primary" onClick={() => setOpenWithOtherOpen(false)}>Close</Button>}
      >
        <div className="space-y-1.5">
          {meta.allOpenApps.map((app) => (
            <button
              key={app}
              type="button"
              onClick={() => { setOpenWithOtherOpen(false); toast.success(`Opened with ${app}`, primarySelected?.name); }}
              className="w-full text-left px-3 py-2 text-xs rounded-[var(--radius-control)] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              {app}
            </button>
          ))}
        </div>
      </Modal>
      <ConfirmModal
        open={confirmDelete.open}
        onClose={() => setConfirmDelete((s) => ({ ...s, open: false }))}
        onConfirm={() => executeDelete(confirmDelete.permanent)}
        title={confirmDelete.permanent ? 'Delete permanently?' : 'Move to Recycle Bin?'}
        body={
          confirmDelete.permanent
            ? 'These items will bypass the Recycle Bin and cannot be undone.'
            : `${selectedIds.length} item(s) will be moved to the Recycle Bin.`
        }
        summary={`${selectedIds.length} item(s) · ${formatBytes(selectedTotalBytes)}`}
        confirmLabel={confirmDelete.permanent ? 'Delete permanently' : 'Move to Recycle Bin'}
        destructive={confirmDelete.permanent}
      />
    </div>
  );
}
