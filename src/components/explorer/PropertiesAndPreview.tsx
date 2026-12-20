import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Lock,
  Pause,
  Play,
  RotateCw,
  Shield,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button, Checkbox, ConfirmModal, Input, Modal, Pill, ProgressBar, Tabs } from '../ui';
import { KeyValueList, UsageBar } from '../data';
import { useVfsStore } from '../../store/vfs';
import { useUiStore } from '../../store/ui';
import { filesApi } from '../../api/files';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { ExplorerMetadata } from '../../types';
import type { VfsNode } from '../../types/vfs';

/* ---------- Lightweight Hex Viewer (4 KB mock) ---------- */
export function HexViewer({ name, seedBytes }: { name: string; seedBytes?: number }) {
  const rows = 24; // compact visual slice representing a 4 KB buffer
  const lines = Array.from({ length: rows }, (_, r) => {
    const offset = (r * 16).toString(16).padStart(8, '0').toUpperCase();
    const bytes = Array.from({ length: 16 }, (_, c) => {
      const ch = name.charCodeAt((r * 16 + c) % Math.max(1, name.length)) ^ ((r * 7 + c * 13 + (seedBytes ?? 0)) & 0xff);
      return ch & 0xff;
    });
    const hex = bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    const ascii = bytes.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
    return { offset, hex, ascii };
  });

  return (
    <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-3 font-mono text-[11px] overflow-x-auto max-h-80 overflow-y-auto">
      <div className="grid grid-cols-[76px_1fr_140px] gap-3 text-[var(--text-tertiary)] pb-1 mb-1 border-b border-[var(--border-hairline)]">
        <span>OFFSET</span>
        <span>HEX (4 KB preview)</span>
        <span>ASCII</span>
      </div>
      {lines.map((l) => (
        <div key={l.offset} className="grid grid-cols-[76px_1fr_140px] gap-3 leading-5 whitespace-pre">
          <span className="text-[var(--text-tertiary)]">{l.offset}</span>
          <span className="text-[var(--text-primary)]">{l.hex}</span>
          <span className="text-[var(--text-secondary)]">{l.ascii}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Properties Modal (General, Details, Security, Hashes, Previous versions) ---------- */
export function PropertiesModal({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: VfsNode[];
}) {
  const updateAttrs = useVfsStore((s) => s.updateAttrs);
  const elevation = useUiStore((s) => s.elevation);
  const [tab, setTab] = useState('general');
  const [readOnly, setReadOnly] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [computing, setComputing] = useState<string | null>(null);
  const [compareHash, setCompareHash] = useState('');
  const [meta, setMeta] = useState<ExplorerMetadata | null>(null);

  useEffect(() => {
    filesApi.getExplorerMetadata().then(setMeta);
  }, []);

  const item = items[0];

  useEffect(() => {
    if (open && item) {
      setReadOnly(item.attrs.readOnly);
      setHidden(item.attrs.hidden);
      setHashes(item.hash ? { 'SHA-256': item.hash } : {});
      setCompareHash('');
    }
  }, [open, item]);

  if (!item) return null;

  if (items.length > 1) {
    const total = items.reduce((s, n) => s + n.size, 0);
    const byKind = items.reduce<Record<string, number>>((acc, n) => {
      const k = n.ext ? n.ext.toUpperCase() : n.kind;
      acc[k] = (acc[k] ?? 0) + Math.max(n.size, 1);
      return acc;
    }, {});
    const segments = Object.entries(byKind).slice(0, 4).map(([label, value], i) => ({
      label,
      value,
      color: i === 0 ? 'var(--series-1)' : i === 1 ? 'var(--series-2)' : i === 2 ? 'var(--series-3)' : 'var(--series-4)',
    }));
    return (
      <Modal open={open} onClose={onClose} title="Properties (multiple items)" subtitle={`${items.length} selected items`} footer={<Button variant="primary" onClick={onClose}>Close</Button>}>
        <div className="space-y-4">
          <KeyValueList items={[
            { key: 'Item count', value: String(items.length), mono: true },
            { key: 'Total size', value: formatBytes(total), mono: true },
            { key: 'Size on disk', value: formatBytes(Math.ceil(total / 4096) * 4096), mono: true },
          ]} />
          <div className="space-y-2">
            <div className="font-mono-label">TYPE BREAKDOWN</div>
            <UsageBar total={Math.max(1, total)} segments={segments} formatValue={(v) => formatBytes(v, 0)} />
          </div>
        </div>
      </Modal>
    );
  }

  const runHash = async (algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'BLAKE3') => {
    setComputing(algo);
    const res = await filesApi.computeHash(item.id, algo);
    setHashes((prev) => ({ ...prev, [algo]: res }));
    setComputing(null);
  };

  const matchFound = compareHash.trim()
    ? Object.values(hashes).some((h) => h.toLowerCase() === compareHash.trim().toLowerCase())
    : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${item.name} — Properties`}
      subtitle={item.path}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button
            variant="primary"
            onClick={() => {
              updateAttrs(item.id, { readOnly, hidden });
              toast.success('Attributes updated', item.name);
              onClose();
            }}
          >
            Apply
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            { id: 'general', label: 'General' },
            { id: 'details', label: 'Details' },
            { id: 'security', label: 'Security' },
            { id: 'hashes', label: 'Hashes' },
            { id: 'versions', label: 'Previous versions' },
          ]}
        />

        {tab === 'general' && (
          <div className="space-y-4">
            <KeyValueList items={[
              { key: 'Type', value: item.kind === 'folder' ? 'Folder' : item.ext ? `${item.ext.toUpperCase()} File` : item.kind },
              { key: 'Opens with', value: item.ext === 'md' || item.ext === 'ts' || item.ext === 'json' ? 'VS Code' : item.ext === 'mp4' ? 'Media Player' : item.ext === 'png' || item.ext === 'jpg' ? 'Photos' : 'Default app' },
              { key: 'Location', value: item.parentPath, mono: true },
              { key: 'Size', value: formatBytes(item.size), mono: true },
              { key: 'Size on disk', value: formatBytes(Math.ceil(item.size / 4096) * 4096), mono: true },
              { key: 'Created', value: item.created, mono: true },
              { key: 'Modified', value: item.modified, mono: true },
              { key: 'Accessed', value: item.accessed, mono: true },
            ]} />
            <div className="flex flex-wrap gap-6 pt-2 border-t border-[var(--border-hairline)]">
              <Checkbox checked={readOnly} onChange={setReadOnly} label="Read-only" />
              <Checkbox checked={hidden} onChange={setHidden} label="Hidden" />
            </div>
          </div>
        )}

        {tab === 'details' && (
          <KeyValueList items={[
            { key: 'Filename', value: item.name, mono: true },
            { key: 'Extension', value: item.ext || 'None', mono: true },
            { key: 'Dimensions / Duration', value: ['png', 'jpg', 'jpeg'].includes(item.ext) ? '3840 × 2160 px · sRGB' : ['mp4', 'mkv'].includes(item.ext) ? '00:04:18 · 60 fps · H.264' : '—', mono: true },
            { key: 'EXIF / Author', value: meta?.exifAuthor ?? '—' },
            { key: 'Encryption', value: item.encrypted ? 'AES-256' : 'None' },
          ]} />
        )}

        {tab === 'security' && (
          <div className="space-y-4">
            <KeyValueList items={[
              { key: 'Owner', value: meta?.fileOwner ?? '—', mono: true },
              { key: 'SYSTEM', value: 'Full control' },
              { key: 'Administrators', value: 'Full control' },
              { key: 'Users', value: 'Read & execute' },
            ]} />
            <div className="flex items-center justify-between p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
              <div className="text-xs text-[var(--text-secondary)]">
                {elevation === 'administrator' ? 'Administrator mode active — ownership transfer unlocked.' : 'Requires Administrator mode (toggle in Dev panel).'}
              </div>
              <Button
                size="sm"
                variant="secondary"
                disabled={elevation !== 'administrator'}
                iconLeft={<Shield size={13} />}
                onClick={() => toast.success('Ownership taken (simulated)', item.name)}
              >
                Take ownership (admin)
              </Button>
            </div>
          </div>
        )}

        {tab === 'hashes' && (
          <div className="space-y-3">
            {(['MD5', 'SHA-1', 'SHA-256', 'BLAKE3'] as const).map((algo) => (
              <div key={algo} className="p-2.5 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold">{algo}</span>
                  <div className="flex items-center gap-1.5">
                    {hashes[algo] && (
                      <Button size="sm" variant="ghost" iconLeft={<Copy size={12} />} onClick={() => { navigator.clipboard?.writeText(hashes[algo]).catch(() => {}); toast.success(`Copied ${algo}`); }}>
                        Copy
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" disabled={computing === algo} onClick={() => runHash(algo)}>
                      {computing === algo ? 'Computing…' : hashes[algo] ? 'Recompute' : 'Compute'}
                    </Button>
                  </div>
                </div>
                {hashes[algo] && <div className="font-mono text-[10.5px] text-[var(--text-secondary)] break-all">{hashes[algo]}</div>}
              </div>
            ))}
            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Compare with hash</label>
                {matchFound !== null && (
                  <Pill tone={matchFound ? 'healthy' : 'critical'}>{matchFound ? 'Match' : 'Mismatch'}</Pill>
                )}
              </div>
              <Input value={compareHash} onChange={(e) => setCompareHash(e.target.value)} placeholder="Paste expected MD5/SHA-1/SHA-256/BLAKE3…" mono />
            </div>
          </div>
        )}

        {tab === 'versions' && (
          <div className="divide-y divide-[var(--border-hairline)]">
            {(meta?.previousVersionTemplates ?? []).map((v) => ({
              id: v.id,
              time: v.time,
              size: Math.round(item.size * v.sizeFactor),
            })).map((v) => (
              <div key={v.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs font-medium">{v.time}</div>
                  <div className="font-mono text-[11px] text-[var(--text-tertiary)]">{formatBytes(v.size)}</div>
                </div>
                <Button size="sm" variant="secondary" onClick={() => toast.success('Snapshot restored (simulated)', v.time)}>
                  Restore
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ---------- Quick Preview Overlay (Space) ---------- */
export function QuickPreviewOverlay({
  item,
  siblings,
  onClose,
  onNavigate,
  onOpenEditor,
}: {
  item: VfsNode | null;
  siblings: VfsNode[];
  onClose: () => void;
  onNavigate: (n: VfsNode) => void;
  onOpenEditor: (n: VfsNode) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playPos, setPlayPos] = useState(28);
  const [viewHex, setViewHex] = useState(false);

  useEffect(() => {
    setZoom(1);
    setRotation(0);
    setPlaying(false);
    setViewHex(false);
  }, [item?.id]);

  if (!item) return null;

  const isImage = ['png', 'jpg', 'jpeg', 'dng'].includes(item.ext);
  const isPdf = item.ext === 'pdf';
  const isMedia = ['mp4', 'mkv', 'wav', 'flac'].includes(item.ext);
  const isText = ['txt', 'md', 'json', 'csv', 'ts', 'tsx', 'js', 'py', 'toml', 'yml', 'ini', 'bat', 'ps1', 'sh', 'html'].includes(item.ext) || !!item.content;
  const idx = siblings.findIndex((s) => s.id === item.id);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-[var(--bg-overlay)] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[780px] rounded-[var(--radius-card)] bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] overflow-hidden"
        style={{ boxShadow: 'var(--shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{item.name}</div>
            <div className="font-mono text-[11px] text-[var(--text-tertiary)]">{formatBytes(item.size)} · {item.modified}</div>
          </div>
          <div className="flex items-center gap-1.5">
            {isText && (
              <Button size="sm" variant="secondary" onClick={() => onOpenEditor(item)}>Edit</Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setViewHex((h) => !h)}>
              {viewHex ? 'Standard view' : 'Hex view'}
            </Button>
            {idx > 0 && (
              <Button size="sm" variant="ghost" onClick={() => onNavigate(siblings[idx - 1])}><ChevronLeft size={14} /></Button>
            )}
            {idx >= 0 && idx < siblings.length - 1 && (
              <Button size="sm" variant="ghost" onClick={() => onNavigate(siblings[idx + 1])}><ChevronRight size={14} /></Button>
            )}
            <Button size="sm" variant="ghost" onClick={onClose}><X size={15} /></Button>
          </div>
        </div>

        <div className="p-5 max-h-[68vh] overflow-y-auto">
          {viewHex ? (
            <HexViewer name={item.name} seedBytes={item.size} />
          ) : isImage ? (
            <div className="space-y-3 text-center">
              <div className="flex justify-center gap-2">
                <Button size="sm" variant="secondary" iconLeft={<ZoomOut size={13} />} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>Zoom out</Button>
                <Button size="sm" variant="secondary" iconLeft={<ZoomIn size={13} />} onClick={() => setZoom((z) => Math.min(2, z + 0.25))}>Zoom in</Button>
                <Button size="sm" variant="secondary" iconLeft={<RotateCw size={13} />} onClick={() => setRotation((r) => (r + 90) % 360)}>Rotate</Button>
              </div>
              <div className="h-64 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center overflow-hidden">
                <div
                  className="px-6 py-4 rounded-[var(--radius-card)] bg-[var(--bg-surface-hover)] border border-[var(--border-strong)] font-mono text-xs text-[var(--text-secondary)] transition-transform"
                  style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                >
                  {item.name} · 3840 × 2160 px
                </div>
              </div>
            </div>
          ) : isPdf ? (
            <div className="space-y-3">
              {[1, 2, 3].map((p) => (
                <div key={p} className="p-6 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] space-y-2">
                  <div className="font-mono text-[10px] text-[var(--text-tertiary)]">PAGE {p} OF 3</div>
                  <div className="h-3 w-3/4 rounded bg-[var(--bg-surface-hover)]" />
                  <div className="h-2.5 w-full rounded bg-[var(--bg-surface-hover)]" />
                  <div className="h-2.5 w-5/6 rounded bg-[var(--bg-surface-hover)]" />
                </div>
              ))}
            </div>
          ) : isMedia ? (
            <div className="space-y-4">
              <div className="h-44 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center font-mono text-xs text-[var(--text-secondary)]">
                {item.name} · {playing ? 'Playing (mock)' : 'Paused'}
              </div>
              <div className="flex items-center gap-3">
                <Button size="sm" variant="primary" iconLeft={playing ? <Pause size={13} /> : <Play size={13} />} onClick={() => setPlaying((p) => !p)}>
                  {playing ? 'Pause' : 'Play'}
                </Button>
                <input type="range" min={0} max={100} value={playPos} onChange={(e) => setPlayPos(Number(e.target.value))} className="flex-1 accent-[var(--accent-primary)]" />
                <span className="font-mono text-xs text-[var(--text-tertiary)]">{playPos}%</span>
              </div>
            </div>
          ) : isText ? (
            <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-4 font-mono text-xs whitespace-pre-wrap leading-relaxed">
              {item.content ?? `// ${item.name}\n// Preview content ready for editing.`}
            </div>
          ) : (
            <HexViewer name={item.name} seedBytes={item.size} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Built-in Text Editor Modal ---------- */
export function TextEditorModal({
  item,
  onClose,
}: {
  item: VfsNode | null;
  onClose: () => void;
}) {
  const saveContent = useVfsStore((s) => s.saveContent);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    setDraft(item?.content ?? '');
  }, [item]);

  if (!item) return null;

  return (
    <Modal
      open={!!item}
      onClose={onClose}
      title={`Edit — ${item.name}`}
      subtitle={item.path}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              saveContent(item.id, draft);
              toast.success('File saved', item.name);
              onClose();
            }}
          >
            Save changes
          </Button>
        </>
      }
    >
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={14}
        className="w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-3 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
      />
    </Modal>
  );
}

/* ---------- Lock Detector Modal ---------- */
export function LockDetectorModal({
  item,
  onClose,
}: {
  item: VfsNode | null;
  onClose: () => void;
}) {
  const releaseLock = useVfsStore((s) => s.releaseLock);
  const [confirmEnd, setConfirmEnd] = useState(false);

  if (!item) return null;

  return (
    <>
      <Modal
        open={!!item}
        onClose={onClose}
        title="What is locking this file?"
        subtitle={item.path}
        footer={<Button variant="primary" onClick={onClose}>Done</Button>}
      >
        {item.lockedBy ? (
          <div className="space-y-4">
            <div className="p-3 rounded-[var(--radius-control)] bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] text-xs flex items-center justify-between gap-3">
              <div>
                <div className="font-mono font-semibold text-[var(--text-primary)]">{item.lockedBy}</div>
                <div className="font-mono text-[11px] text-[var(--text-secondary)]">Handle: {item.path}</div>
              </div>
              <Pill tone="warning">Locked</Pill>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" iconLeft={<Lock size={13} />} onClick={() => { releaseLock(item.id); toast.success('Handle closed', item.name); }}>
                Close handle
              </Button>
              <Button size="sm" variant="danger" onClick={() => setConfirmEnd(true)}>
                End process
              </Button>
              <Button size="sm" variant="ghost" onClick={() => toast.show('Operation retried', item.name)}>
                Retry operation
              </Button>
            </div>
          </div>
        ) : (
          <div className="py-4 text-xs text-[var(--text-secondary)] flex items-center gap-2">
            <Pill tone="healthy">Unlocked</Pill>
            <span>No active process holds a handle to this file.</span>
          </div>
        )}
      </Modal>
      <ConfirmModal
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        onConfirm={() => { releaseLock(item.id); toast.warning('Process terminated (simulated)', item.lockedBy); }}
        title={`End ${item.lockedBy}?`}
        body="Unsaved changes in that process may be lost."
        confirmLabel="End process"
        destructive
      />
    </>
  );
}
