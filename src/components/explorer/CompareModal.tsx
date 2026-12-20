import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Copy,
  FileDiff,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Checkbox,
  ConfirmModal,
  Modal,
  Pill,
  SegmentedControl,
  Select,
  Tabs,
} from '../ui';
import { useVfsStore } from '../../store/vfs';
import { filesApi } from '../../api/files';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { ComparePairPreset } from '../../types';
import type { VfsNode } from '../../types/vfs';

type CompareStatus = 'Identical' | 'Different' | 'Only left' | 'Only right' | 'Newer left' | 'Newer right';

interface CompareRow {
  key: string;
  name: string;
  left?: VfsNode;
  right?: VfsNode;
  status: CompareStatus;
}

function stripExt(name: string): string {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(0, i) : name;
}

function buildTextDiff(leftText: string, rightText: string) {
  const lLines = leftText.split('\n');
  const rLines = rightText.split('\n');
  const max = Math.max(lLines.length, rLines.length);
  const rows: { line: number; left: string; right: string; changed: boolean }[] = [];
  for (let i = 0; i < max; i++) {
    const left = lLines[i] ?? '';
    const right = rLines[i] ?? '';
    rows.push({ line: i + 1, left, right, changed: left !== right });
  }
  return rows;
}

function syntheticText(node: VfsNode, side: 'left' | 'right'): string {
  if (node.content) return node.content;
  const lines = [
    `// ${node.name}`,
    `export const version = '${side === 'left' ? '1.4.2' : '2.0.0-rc1'}';`,
    `export const modified = '${node.modified}';`,
    `export const sizeBytes = ${node.size};`,
    `export function runTask() {`,
    side === 'left' ? `  return 'legacy-mode';` : `  return 'accelerated-mode';`,
    `}`,
    side === 'left' ? `// End of v1 module` : `// Added telemetry guard in v2`,
  ];
  return lines.join('\n');
}

export function CompareModal({
  open,
  onClose,
  initialMode = 'folders',
  initialLeftFile,
  initialRightFile,
}: {
  open: boolean;
  onClose: () => void;
  initialMode?: 'folders' | 'files';
  initialLeftFile?: VfsNode | null;
  initialRightFile?: VfsNode | null;
}) {
  const nodes = useVfsStore((s) => s.nodes);
  const copy = useVfsStore((s) => s.copy);
  const deleteToRecycle = useVfsStore((s) => s.deleteToRecycle);

  const [mode, setMode] = useState<'folders' | 'files'>(initialMode);
  const [comparePairs, setComparePairs] = useState<ComparePairPreset[]>([]);
  const [pairIdx, setPairIdx] = useState(0);
  const [leftPath, setLeftPath] = useState('');
  const [rightPath, setRightPath] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => {
      setComparePairs(m.comparePairs);
      if (m.comparePairs[0]) {
        setLeftPath((prev) => prev || m.comparePairs[0].left);
        setRightPath((prev) => prev || m.comparePairs[0].right);
      }
    });
  }, []);
  const [tab, setTab] = useState('differences');
  const [bySize, setBySize] = useState(true);
  const [byDate, setByDate] = useState(true);
  const [byHash, setByHash] = useState(false);
  const [ignoreExt, setIgnoreExt] = useState(false);
  const [ignored, setIgnored] = useState<Set<string>>(new Set());
  const [syncConfirm, setSyncConfirm] = useState<'lr' | 'both' | null>(null);

  // File diff state
  const [diffRow, setDiffRow] = useState<CompareRow | null>(null);
  const [activeDiffIdx, setActiveDiffIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setIgnored(new Set());
      if (initialLeftFile && initialRightFile) {
        setDiffRow({
          key: initialLeftFile.name,
          name: initialLeftFile.name,
          left: initialLeftFile,
          right: initialRightFile,
          status: 'Different',
        });
      }
    }
  }, [open, initialMode, initialLeftFile, initialRightFile]);

  const leftItems = useMemo(
    () => nodes.filter((n) => !n.inRecycleBin && n.parentPath.toLowerCase() === leftPath.toLowerCase()),
    [nodes, leftPath],
  );
  const rightItems = useMemo(
    () => nodes.filter((n) => !n.inRecycleBin && n.parentPath.toLowerCase() === rightPath.toLowerCase()),
    [nodes, rightPath],
  );

  const allRows = useMemo<CompareRow[]>(() => {
    const keyOf = (name: string) => (ignoreExt ? stripExt(name) : name).toLowerCase();
    const map = new Map<string, { name: string; left?: VfsNode; right?: VfsNode }>();
    leftItems.forEach((n) => {
      const k = keyOf(n.name);
      map.set(k, { name: n.name, left: n });
    });
    rightItems.forEach((n) => {
      const k = keyOf(n.name);
      const prev = map.get(k);
      map.set(k, { name: prev?.name ?? n.name, left: prev?.left, right: n });
    });

    const out: CompareRow[] = [];
    map.forEach((entry, key) => {
      if (ignored.has(key)) return;
      if (entry.left && !entry.right) {
        out.push({ key, name: entry.name, left: entry.left, status: 'Only left' });
      } else if (!entry.left && entry.right) {
        out.push({ key, name: entry.name, right: entry.right, status: 'Only right' });
      } else if (entry.left && entry.right) {
        const sizeDiff = bySize && entry.left.size !== entry.right.size;
        const hashDiff = byHash && (entry.left.hash ?? entry.left.size) !== (entry.right.hash ?? entry.right.size);
        const dateDiff = byDate && entry.left.modified !== entry.right.modified;
        if (!sizeDiff && !hashDiff && !dateDiff) {
          out.push({ key, name: entry.name, left: entry.left, right: entry.right, status: 'Identical' });
        } else if (entry.left.modified > entry.right.modified) {
          out.push({ key, name: entry.name, left: entry.left, right: entry.right, status: 'Newer left' });
        } else if (entry.right.modified > entry.left.modified) {
          out.push({ key, name: entry.name, left: entry.left, right: entry.right, status: 'Newer right' });
        } else {
          out.push({ key, name: entry.name, left: entry.left, right: entry.right, status: 'Different' });
        }
      }
    });
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }, [leftItems, rightItems, bySize, byDate, byHash, ignoreExt, ignored]);

  const filteredRows = useMemo(() => {
    if (tab === 'differences') return allRows.filter((r) => r.status !== 'Identical');
    if (tab === 'identical') return allRows.filter((r) => r.status === 'Identical');
    if (tab === 'only_left') return allRows.filter((r) => r.status === 'Only left');
    if (tab === 'only_right') return allRows.filter((r) => r.status === 'Only right');
    if (tab === 'newer_left') return allRows.filter((r) => r.status === 'Newer left');
    if (tab === 'newer_right') return allRows.filter((r) => r.status === 'Newer right');
    return allRows;
  }, [allRows, tab]);

  const counts = useMemo(
    () => ({
      differences: allRows.filter((r) => r.status !== 'Identical').length,
      identical: allRows.filter((r) => r.status === 'Identical').length,
      only_left: allRows.filter((r) => r.status === 'Only left').length,
      only_right: allRows.filter((r) => r.status === 'Only right').length,
      newer_left: allRows.filter((r) => r.status === 'Newer left').length,
      newer_right: allRows.filter((r) => r.status === 'Newer right').length,
    }),
    [allRows],
  );

  const handleBulkSync = (dir: 'lr' | 'both') => {
    const toRight = allRows.filter((r) => r.left && (r.status === 'Only left' || r.status === 'Newer left')).map((r) => r.left!.id);
    const toLeft = dir === 'both' ? allRows.filter((r) => r.right && (r.status === 'Only right' || r.status === 'Newer right')).map((r) => r.right!.id) : [];
    if (toRight.length > 0) copy(toRight, rightPath, 'replace');
    if (toLeft.length > 0) copy(toLeft, leftPath, 'replace');
    toast.success('Folders synchronized', `${toRight.length} copied right${toLeft.length ? `, ${toLeft.length} copied left` : ''}.`);
  };

  // Active file diff computation
  const activePair = diffRow ?? allRows.find((r) => r.left && r.right) ?? null;
  const isTextDiff = activePair?.left && activePair?.right
    ? !['png', 'jpg', 'mp4', 'zip', '7z', 'exe', 'iso', 'pdf'].includes(activePair.left.ext)
    : false;
  const diffLines = useMemo(() => {
    if (!activePair?.left || !activePair?.right || !isTextDiff) return [];
    return buildTextDiff(syntheticText(activePair.left, 'left'), syntheticText(activePair.right, 'right'));
  }, [activePair, isTextDiff]);
  const changedIndices = useMemo(
    () => diffLines.map((l, i) => (l.changed ? i : -1)).filter((i) => i >= 0),
    [diffLines],
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Compare folders & files"
        subtitle="Inspect differences, copy selectively, or synchronize pairs."
        size="lg"
        footer={
          mode === 'folders' ? (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" iconLeft={<ArrowRight size={13} />} onClick={() => setSyncConfirm('lr')}>
                  Sync left → right
                </Button>
                <Button size="sm" variant="secondary" iconLeft={<ArrowLeftRight size={13} />} onClick={() => setSyncConfirm('both')}>
                  Sync both ways
                </Button>
              </div>
              <Button variant="primary" onClick={onClose}>Done</Button>
            </div>
          ) : (
            <Button variant="primary" onClick={onClose}>Close</Button>
          )
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              value={mode}
              onChange={(v) => setMode(v as 'folders' | 'files')}
              options={[
                { value: 'folders', label: 'Folder compare' },
                { value: 'files', label: 'File diff' },
              ]}
            />
            {mode === 'folders' && comparePairs.length > 0 && (
              <Select
                value={String(pairIdx)}
                onChange={(e) => {
                  const i = Number(e.target.value);
                  setPairIdx(i);
                  setLeftPath(comparePairs[i].left);
                  setRightPath(comparePairs[i].right);
                }}
              >
                {comparePairs.map((p, i) => (
                  <option key={p.label} value={String(i)}>{p.label}</option>
                ))}
              </Select>
            )}
          </div>

          {mode === 'folders' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="p-2 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] truncate">
                  <span className="text-[var(--text-tertiary)] mr-1.5">LEFT</span> {leftPath}
                </div>
                <div className="p-2 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] truncate">
                  <span className="text-[var(--text-tertiary)] mr-1.5">RIGHT</span> {rightPath}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-xs">
                <Checkbox checked={bySize} onChange={setBySize} label="Compare size" />
                <Checkbox checked={byDate} onChange={setByDate} label="Compare date" />
                <Checkbox checked={byHash} onChange={setByHash} label="Compare hash" />
                <Checkbox checked={ignoreExt} onChange={setIgnoreExt} label="Ignore extensions" />
              </div>

              <Tabs
                activeId={tab}
                onChange={setTab}
                items={[
                  { id: 'differences', label: `Differences (${counts.differences})` },
                  { id: 'identical', label: `Identical (${counts.identical})` },
                  { id: 'only_left', label: `Only left (${counts.only_left})` },
                  { id: 'only_right', label: `Only right (${counts.only_right})` },
                  { id: 'newer_left', label: `Newer left (${counts.newer_left})` },
                  { id: 'newer_right', label: `Newer right (${counts.newer_right})` },
                ]}
              />

              <div className="border border-[var(--border-hairline)] rounded-[var(--radius-control)] overflow-hidden">
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] text-left font-mono text-[10.5px] text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-3 py-2 font-medium">NAME</th>
                        <th className="px-3 py-2 font-medium">LEFT</th>
                        <th className="px-3 py-2 font-medium">RIGHT</th>
                        <th className="px-3 py-2 font-medium">STATUS</th>
                        <th className="px-3 py-2 font-medium text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-3 py-8 text-center text-[var(--text-tertiary)]">
                            No items match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((r) => (
                          <tr key={r.key} className="hover:bg-[var(--bg-surface-hover)]">
                            <td className="px-3 py-2 font-mono font-medium truncate max-w-[180px]">{r.name}</td>
                            <td className="px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
                              {r.left ? `${formatBytes(r.left.size)}` : '—'}
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
                              {r.right ? `${formatBytes(r.right.size)}` : '—'}
                            </td>
                            <td className="px-3 py-2">
                              <Pill
                                tone={
                                  r.status === 'Identical'
                                    ? 'healthy'
                                    : r.status === 'Only left' || r.status === 'Only right'
                                      ? 'running'
                                      : 'warning'
                                }
                              >
                                {r.status}
                              </Pill>
                            </td>
                            <td className="px-3 py-2 text-right">
                              <div className="inline-flex items-center gap-1">
                                {r.left && r.right && (
                                  <Button size="sm" variant="ghost" iconLeft={<FileDiff size={12} />} onClick={() => { setDiffRow(r); setMode('files'); }}>
                                    Diff
                                  </Button>
                                )}
                                {r.left && r.status !== 'Identical' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => { copy([r.left!.id], rightPath, 'replace'); toast.success('Copied to right', r.name); }}
                                  >
                                    Copy →
                                  </Button>
                                )}
                                {r.right && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => { deleteToRecycle([r.right!.id]); toast.show('Moved right copy to Recycle Bin', r.name); }}
                                  >
                                    <Trash2 size={12} />
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setIgnored((prev) => new Set(prev).add(r.key))}
                                >
                                  Ignore
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {activePair?.left && activePair?.right ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-xs font-semibold">{activePair.name}</div>
                    {isTextDiff && (
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                          {changedIndices.length} diff line{changedIndices.length === 1 ? '' : 's'}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setActiveDiffIdx((i) => Math.max(0, i - 1))}
                        >
                          <ChevronUp size={13} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setActiveDiffIdx((i) => Math.min(Math.max(0, changedIndices.length - 1), i + 1))}
                        >
                          <ChevronDown size={13} />
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          iconLeft={<Copy size={12} />}
                          onClick={() => {
                            const hunk = diffLines.filter((l) => l.changed).map((l) => `- ${l.left}\n+ ${l.right}`).join('\n');
                            navigator.clipboard?.writeText(hunk).catch(() => {});
                            toast.success('Copied diff hunk');
                          }}
                        >
                          Copy hunk
                        </Button>
                      </div>
                    )}
                  </div>

                  {isTextDiff ? (
                    <div className="border border-[var(--border-hairline)] rounded-[var(--radius-control)] overflow-hidden font-mono text-[11px]">
                      <div className="grid grid-cols-2 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] text-[10.5px] text-[var(--text-tertiary)]">
                        <div className="px-3 py-1.5 border-r border-[var(--border-hairline)] truncate">{activePair.left.path}</div>
                        <div className="px-3 py-1.5 truncate">{activePair.right.path}</div>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                        {diffLines.map((row, idx) => {
                          const isCurrent = changedIndices[activeDiffIdx] === idx;
                          return (
                            <div
                              key={row.line}
                              className={`grid grid-cols-2 ${isCurrent ? 'ring-1 ring-inset ring-[var(--accent-primary)]' : ''}`}
                            >
                              <div className={`px-2 py-1 border-r border-[var(--border-hairline)] flex gap-2 whitespace-pre-wrap ${row.changed ? 'bg-[var(--status-crit-bg)]/50' : ''}`}>
                                <span className="w-6 text-right text-[var(--text-tertiary)] select-none shrink-0">{row.line}</span>
                                <span>{row.left || ' '}</span>
                              </div>
                              <div className={`px-2 py-1 flex gap-2 whitespace-pre-wrap ${row.changed ? 'bg-[var(--status-good-bg)]/50' : ''}`}>
                                <span className="w-6 text-right text-[var(--text-tertiary)] select-none shrink-0">{row.line}</span>
                                <span>{row.right || ' '}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                      {[
                        { label: 'LEFT (BINARY)', node: activePair.left },
                        { label: 'RIGHT (BINARY)', node: activePair.right },
                      ].map(({ label, node }) => (
                        <div key={label} className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] space-y-1.5">
                          <div className="font-mono-label">{label}</div>
                          <div>Size: {formatBytes(node.size)}</div>
                          <div>Modified: {node.modified}</div>
                          <div className="truncate">Hash: {node.hash ?? 'SHA-256 unavailable'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-10 text-center text-xs text-[var(--text-tertiary)]">
                  Select a paired file from Folder compare to inspect differences.
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={syncConfirm !== null}
        onClose={() => setSyncConfirm(null)}
        onConfirm={() => { if (syncConfirm) handleBulkSync(syncConfirm); }}
        title={syncConfirm === 'both' ? 'Synchronize both folders?' : 'Sync left → right?'}
        body={
          syncConfirm === 'both'
            ? 'Newer and missing files will be copied in both directions. Existing older versions will be replaced.'
            : 'Files that exist only on the left or are newer on the left will overwrite the right folder.'
        }
        confirmLabel="Synchronize"
      />
    </>
  );
}
