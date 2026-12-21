import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronDown,
  Folder,
  Plus,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Pill, Select, Toggle } from '../../components/ui';
import { DataTable, NavCard } from '../../components/data';
import { ConflictCompareModal } from '../../components/explorer/ExtraDialogs';
import { TransferCard } from '../../components/explorer/TransferCard';
import { useVfsStore } from '../../store/vfs';
import { useTransferStore } from '../../store/transfers';
import { getDesktopApi } from '../../lib/desktop';
import { filesApi } from '../../api/files';
import { storageApi } from '../../api/storage';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type {
  ArrangeBatch,
  ArrangePreviewItem,
  ArrangeRule,
  DriveInfo,
  FileEntry,
  FileTag,
  SavedSearch,
  SmartCollection,
} from '../../types';

export { ExplorerPage } from './ExplorerPage';

export function FilesLandingPage() {
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [rules, setRules] = useState<ArrangeRule[]>([]);
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loaded, setLoaded] = useState(false);
  const transfers = useVfsStore((s) => s.transfers);
  const vfsNodes = useVfsStore((s) => s.nodes);

  useEffect(() => {
    Promise.all([
      storageApi.getDrives(),
      filesApi.getArrangeRules(),
      filesApi.getSavedSearches(),
    ]).then(([d, r, s]) => {
      setDrives(d);
      setRules(r);
      setSearches(s);
      setLoaded(true);
    });
  }, []);

  const activeRules = rules.filter((r) => r.enabled).length;
  const runningTransfers = transfers.filter((t) => t.status === 'Running');
  const totalSpeed = runningTransfers.reduce((sum, t) => sum + t.speedMBs, 0);

  return (
    <SectionLanding
      groupId="files"
      cardLayout="list"
      subtitle="Tabbed browser, search, tags, and sorting rules"
      stats={
        loaded
          ? [
              { label: 'INDEXED FILES', value: vfsNodes.length.toLocaleString(), sublabel: `${drives.length} drives` },
              { label: 'ACTIVE RULES', value: String(activeRules), sublabel: 'Sort by type' },
              { label: 'ACTIVE TRANSFERS', value: String(runningTransfers.length), sublabel: runningTransfers.length ? `${Math.round(totalSpeed)} MB/s` : 'Idle' },
              { label: 'SAVED SEARCHES', value: String(searches.length), sublabel: 'Indexed' },
            ]
          : [
              { label: 'INDEXED FILES', value: '—' },
              { label: 'ACTIVE RULES', value: '—' },
              { label: 'ACTIVE TRANSFERS', value: '—' },
              { label: 'SAVED SEARCHES', value: '—' },
            ]
      }
    />
  );
}


export function FileSearchPage() {
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<SavedSearch[]>([]);
  const [files, setFiles] = useState<FileEntry[]>([]);

  useEffect(() => {
    filesApi.getSavedSearches().then(setSaved);
    filesApi.listFiles().then(setFiles);
  }, []);

  const matches = files.filter((f) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    if (q === 'locked') return !!f.lockedBy;
    return (
      f.name.toLowerCase().includes(q) ||
      f.path.toLowerCase().includes(q) ||
      f.ext.toLowerCase().includes(q) ||
      f.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Search" subtitle="Search names, paths, and saved filter queries across indexed drives." />
      <PageStateBoundary>
        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
          <Card className="w-full lg:w-[220px] lg:shrink-0 space-y-2 lg:sticky lg:top-[100px] max-h-[360px] overflow-y-auto">
            <div className="font-mono-label mb-2">SAVED SEARCHES</div>
            {saved.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setQuery(s.query)}
                className="w-full text-left p-2.5 rounded-[var(--radius-control)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <div className="text-[13px] font-medium text-[var(--text-primary)]">{s.name}</div>
                <div className="font-mono text-[10px] text-[var(--text-tertiary)] truncate">{s.query} · {s.matchCount}</div>
              </button>
            ))}
          </Card>
          <div className="w-full lg:flex-1 min-w-0 space-y-4">
            <Card padding="sm" className="flex flex-wrap items-center gap-2">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                iconLeft={<Search size={14} />}
                placeholder="Search filenames or paths…"
                className="flex-1 min-w-[220px]"
              />
              <Button variant="secondary" size="sm" onClick={() => toast.success('Search saved', query || 'All files')}>
                Save search
              </Button>
            </Card>
            <DataTable
              rows={matches}
              getRowId={(r) => r.id}
              columns={[
                { id: 'name', header: 'Name', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="font-mono text-[11px] text-[var(--text-tertiary)]">{r.path}</div></div> },
                { id: 'type', header: 'Type', cell: (r) => r.type },
                { id: 'size', header: 'Size', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
              ]}
            />
          </div>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function CollectionsPage() {
  const [tags, setTags] = useState<FileTag[]>([]);
  const [cols, setCols] = useState<SmartCollection[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const nodes = useVfsStore((s) => s.nodes);

  useEffect(() => {
    filesApi.getTags().then(setTags);
    filesApi.getCollections().then(setCols);
  }, []);

  const itemsFor = (col: SmartCollection) => filesApi.getCollectionItems(col.id, nodes);

  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Collections" subtitle="Color tags and saved rule collections" />
      <PageStateBoundary>
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="font-mono-label">TAGS</div>
            <div className="flex flex-wrap gap-2.5">
              {tags.map((t) => (
                <Card key={t.id} padding="sm" className="inline-flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                  <span className="text-[13px] font-medium">{t.name}</span>
                  <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">{t.count}</span>
                </Card>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="font-mono-label">Rule collections</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {cols.map((c) => {
                const open = expandedId === c.id;
                const items = open ? itemsFor(c) : [];
                return (
                  <Card key={c.id} className="space-y-2">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setExpandedId((prev) => (prev === c.id ? null : c.id))}
                      className="w-full text-left cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-[14px]">
                          <Tag size={14} className="text-[var(--text-secondary)]" />
                          {c.name}
                        </div>
                        <span className="font-mono text-xs text-[var(--text-secondary)]">{formatBytes(c.sizeBytes)}</span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-2">{c.ruleSummary}</p>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-tertiary)] pt-2">
                        <span>{c.count} items · Updated {c.updatedAt}</span>
                        <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                          {open ? 'Hide items' : 'View items'}
                          <ChevronDown size={13} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                        </span>
                      </div>
                    </button>
                    {open && (
                      <div className="pt-2 border-t border-[var(--border-hairline)]">
                        {items.length === 0 ? (
                          <div className="text-xs text-[var(--text-tertiary)] py-2">No indexed files match this collection right now.</div>
                        ) : (
                          <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
                            <div className="font-mono text-[10px] text-[var(--text-tertiary)] pb-1">
                              {items.length} matching file{items.length === 1 ? '' : 's'} in index
                            </div>
                            {items.map((n) => (
                              <div
                                key={n.id}
                                className="flex items-center justify-between gap-3 rounded-[6px] px-2 py-1.5 hover:bg-[var(--bg-surface-hover)]"
                              >
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-medium text-[var(--text-primary)]">{n.name}</div>
                                  <div className="truncate font-mono text-[10px] text-[var(--text-tertiary)]">{n.path}</div>
                                </div>
                                <div className="shrink-0 text-right font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                                  <div>{formatBytes(n.size)}</div>
                                  {n.lockedBy && <div className="text-[var(--status-warn)]">locked</div>}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function ArrangeLandingPage() {
  const [rules, setRules] = useState<ArrangeRule[]>([]);
  const [preview, setPreview] = useState<ArrangePreviewItem[]>([]);
  const [history, setHistory] = useState<ArrangeBatch[]>([]);

  useEffect(() => {
    Promise.all([
      filesApi.getArrangeRules(),
      filesApi.getArrangePreview(),
      filesApi.getArrangeHistory(),
    ]).then(([r, p, h]) => {
      setRules(r);
      setPreview(p);
      setHistory(h);
    });
  }, []);

  const activeCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Sort by type" subtitle={`${activeCount} rules active · Previews before moving files`} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <NavCard icon={<Sparkles size={18} />} title="Rules" description="Enable, edit, and tune sorting templates" summary={`${activeCount} active`} to="/files/arrange/rules" />
        <NavCard icon={<Search size={18} />} title="Dry-run preview" description="Inspect every planned move before applying" summary={`${preview.length} pending`} to="/files/arrange/preview" />
        <NavCard icon={<Folder size={18} />} title="History & undo" description="Revert previous batch moves in one click" summary={`${history.length} batches`} to="/files/arrange/history" />
      </div>
    </div>
  );
}

export function ArrangeRulesPage() {
  const [rules, setRules] = useState<ArrangeRule[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    filesApi.getArrangeRules().then(setRules);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AUTO-ARRANGE"
        title="Rules"
        subtitle="Manage automated sorting workflows."
        actions={<Button variant="primary" onClick={() => navigate('/files/arrange/preview')}>Dry run all</Button>}
      />
      <div className="space-y-3">
        {rules.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Link to={`/files/arrange/rules/${r.id}`} className="font-semibold text-[14px] hover:underline">{r.name}</Link>
                <Pill tone={r.enabled ? 'healthy' : 'idle'}>{r.enabled ? 'Active' : 'Paused'}</Pill>
              </div>
              <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">
                {r.sourceFolder} → {r.destinationTemplate}
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right text-xs">
                <div className="font-mono tabular-nums">{r.filesMoved} moved</div>
                <div className="text-[var(--text-tertiary)]">Last run: {r.lastRun}</div>
              </div>
              <Toggle
                checked={r.enabled}
                onChange={(v) => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))}
                label={`Toggle ${r.name}`}
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ArrangeRuleEditorPage() {
  const { ruleId = 'ar-1' } = useParams();
  const navigate = useNavigate();
  const [rule, setRule] = useState<ArrangeRule | null>(null);

  useEffect(() => {
    filesApi.getArrangeRule(ruleId).then(setRule);
  }, [ruleId]);

  if (!rule) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="RULE EDITOR"
        title={rule.name}
        subtitle={`Source: ${rule.sourceFolder}`}
        actions={
          <Button variant="primary" onClick={() => { toast.success('Rule saved', rule.name); navigate('/files/arrange/preview'); }}>
            Save & preview
          </Button>
        }
      />
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-label">CONDITIONS</span>
          <Button
            size="sm"
            variant="secondary"
            iconLeft={<Plus size={13} />}
            onClick={() =>
              setRule({
                ...rule,
                conditions: [
                  ...rule.conditions,
                  { id: `cond_${Date.now()}`, field: 'extension', operator: 'is', value: 'zip' },
                ],
              })
            }
          >
            Add condition
          </Button>
        </div>
        {rule.conditions.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2">
            <Select
              value={c.field}
              onChange={(e) =>
                setRule({
                  ...rule,
                  conditions: rule.conditions.map((x) =>
                    x.id === c.id ? { ...x, field: e.target.value as typeof c.field } : x,
                  ),
                })
              }
            >
              <option value="extension">Extension</option>
              <option value="size">Size</option>
              <option value="name">File name</option>
              <option value="ageDays">Age (days)</option>
            </Select>
            <Select
              value={c.operator}
              onChange={(e) =>
                setRule({
                  ...rule,
                  conditions: rule.conditions.map((x) =>
                    x.id === c.id ? { ...x, operator: e.target.value as typeof c.operator } : x,
                  ),
                })
              }
            >
              <option value="is">is</option>
              <option value="contains">contains</option>
              <option value="gt">greater than</option>
              <option value="lt">less than</option>
            </Select>
            <Input
              value={c.value}
              onChange={(e) =>
                setRule({
                  ...rule,
                  conditions: rule.conditions.map((x) =>
                    x.id === c.id ? { ...x, value: e.target.value } : x,
                  ),
                })
              }
              mono
              className="w-48"
            />
            {rule.conditions.length > 1 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  setRule({ ...rule, conditions: rule.conditions.filter((x) => x.id !== c.id) })
                }
              >
                Remove
              </Button>
            )}
          </div>
        ))}
      </Card>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-label">ACTION & CONFLICT POLICY</span>
          <Select
            value={rule.conflictPolicy}
            onChange={(e) =>
              setRule({ ...rule, conflictPolicy: e.target.value as typeof rule.conflictPolicy })
            }
          >
            <option value="rename">Rename new copy</option>
            <option value="skip">Skip existing</option>
            <option value="overwrite_older">Overwrite older</option>
          </Select>
        </div>
        <Input
          value={rule.destinationTemplate}
          onChange={(e) => setRule({ ...rule, destinationTemplate: e.target.value })}
          mono
        />
        <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-secondary)]">
          <span>Tokens:</span>
          {['{year}', '{month}', '{ext}', '{drive}'].map((tok) => (
            <button
              key={tok}
              type="button"
              onClick={() => setRule({ ...rule, destinationTemplate: `${rule.destinationTemplate}\\${tok}` })}
              className="font-mono px-2 py-0.5 rounded bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {tok}
            </button>
          ))}
        </div>
        <div className="text-xs font-mono text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)]">
          Example: {rule.sourceFolder}\sample.pdf → {rule.destinationTemplate.replace('{year}', String(new Date().getFullYear())).replace('{month}', String(new Date().getMonth() + 1).padStart(2, '0')).replace('{ext}', 'pdf')}\sample.pdf
        </div>
      </Card>
    </div>
  );
}

export function ArrangePreviewPage() {
  const [items, setItems] = useState<ArrangePreviewItem[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    filesApi.getArrangePreview().then(setItems);
  }, []);

  const conflicts = items.filter((i) => i.conflict).length;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AUTO-ARRANGE"
        title="Dry-run preview"
        subtitle={`${items.length} planned moves · ${conflicts} conflict${conflicts === 1 ? '' : 's'} flagged.`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/files/arrange/rules')}>Cancel</Button>
            <Button variant="primary" onClick={() => { toast.success('Batch applied', `Moved ${items.length} files (undoable).`); navigate('/files/arrange/history'); }}>
              Apply moves
            </Button>
          </>
        }
      />
      <DataTable
        rows={items}
        getRowId={(r) => r.id}
        columns={[
          { id: 'src', header: 'Source', cell: (r) => <span className="font-mono text-xs">{r.source}</span> },
          { id: 'dst', header: 'Destination', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.destination}</span> },
          { id: 'status', header: 'Status', cell: (r) => <Pill tone={r.conflict ? 'warning' : 'healthy'}>{r.conflict ? 'Conflict' : 'Ready'}</Pill> },
          { id: 'size', header: 'Size', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
        ]}
      />
    </div>
  );
}

export function ArrangeHistoryPage() {
  const [batches, setBatches] = useState<ArrangeBatch[]>([]);

  useEffect(() => {
    filesApi.getArrangeHistory().then(setBatches);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="Sort by type" title="History & undo" subtitle="Previous move batches that can be reversed" />
      <DataTable
        rows={batches}
        getRowId={(r) => r.id}
        columns={[
          { id: 'run', header: 'Run time', cell: (r) => <span className="font-mono text-xs">{r.runAt}</span> },
          { id: 'rule', header: 'Rule', cell: (r) => <span className="font-medium">{r.ruleName}</span> },
          { id: 'files', header: 'Files', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.filesMoved}</span> },
          { id: 'status', header: 'Status', cell: (r) => <Pill tone={r.undone ? 'idle' : 'healthy'}>{r.undone ? 'Undone' : 'Applied'}</Pill> },
          {
            id: 'act',
            header: '',
            align: 'right',
            cell: (r) => (
              <Button
                size="sm"
                variant="secondary"
                disabled={r.undone}
                onClick={() => {
                  setBatches((p) => p.map((x) => (x.id === r.id ? { ...x, undone: true } : x)));
                  toast.success('Batch reverted', `${r.filesMoved} files restored.`);
                }}
              >
                Undo
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function TransfersPage() {
  const navigate = useNavigate();
  const jobs = useVfsStore((s) => s.transfers);
  const updateTransfer = useVfsStore((s) => s.updateTransfer);
  const reorderTransfer = useVfsStore((s) => s.reorderTransfer);
  const removeTransfer = useVfsStore((s) => s.removeTransfer);
  const tickTransfers = useVfsStore((s) => s.tickTransfers);
  const resolveTransferConflicts = useVfsStore((s) => s.resolveTransferConflicts);
  const [conflictJobId, setConflictJobId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => tickTransfers(), 1000);
    return () => window.clearInterval(id);
  }, [tickTransfers]);

  const conflictJob = jobs.find((j) => j.id === conflictJobId) ?? null;
  const autoOpenedConflicts = useRef<Set<string>>(new Set());

  // Surface conflicts automatically before a transfer can complete.
  useEffect(() => {
    if (conflictJobId) return;
    const pending = jobs.find(
      (j) =>
        (j.conflicts?.length ?? 0) > 0 &&
        j.status !== 'Completed' &&
        j.status !== 'Cancelled' &&
        !autoOpenedConflicts.current.has(j.id),
    );
    if (pending) {
      autoOpenedConflicts.current.add(pending.id);
      setConflictJobId(pending.id);
    }
  }, [jobs, conflictJobId]);

  const openTransferPicker = useTransferStore((s) => s.openPicker);
  const pauseReal = useTransferStore((s) => s.pauseTransfer);
  const resumeReal = useTransferStore((s) => s.resumeTransfer);
  const cancelReal = useTransferStore((s) => s.cancelTransfer);
  const dismissReal = useTransferStore((s) => s.dismissJob);
  const isRealJob = useTransferStore((s) => s.isRealJob);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="FILES"
        title="Transfers"
        subtitle="Copy, move, and archive queue synced with Explorer"
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              iconLeft={<Plus size={14} />}
              onClick={() => openTransferPicker('copy')}
            >
              Transfer files…
            </Button>
          </div>
        }
      />
      <PageStateBoundary>
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <Card className="py-12 text-center space-y-3">
              <div className="text-xs text-[var(--text-tertiary)]">
                No transfers in queue. Start a real copy or move using DiskPilot's transfer popup.
              </div>
              <div className="flex justify-center">
                <Button size="sm" variant="secondary" iconLeft={<Plus size={13} />} onClick={() => openTransferPicker('copy')}>
                  Transfer files…
                </Button>
              </div>
            </Card>
          ) : (
            jobs.map((j, idx) => {
              const real = isRealJob(j.id);
              return (
                <TransferCard
                  key={j.id}
                  job={j}
                  isFirst={idx === 0}
                  isLast={idx === jobs.length - 1}
                  onToggle={() => {
                    if (j.status !== 'Running' && (j.conflicts?.length ?? 0) > 0) {
                      setConflictJobId(j.id);
                      return;
                    }
                    if (real) {
                      void (j.status === 'Running' ? pauseReal(j.id) : resumeReal(j.id));
                      return;
                    }
                    updateTransfer(j.id, { status: j.status === 'Running' ? 'Paused' : 'Running' });
                  }}
                  onRetry={() => {
                    if (real) {
                      void resumeReal(j.id);
                      return;
                    }
                    updateTransfer(j.id, { status: 'Running', errorMessage: undefined, speedMBs: j.speedMBs });
                    toast.success('Resumed transfer', j.name);
                  }}
                  onMove={(direction) => reorderTransfer(j.id, direction)}
                  onRemove={() => {
                    if (real) {
                      if (j.status === 'Running' || j.status === 'Paused') {
                        void cancelReal(j.id);
                      }
                      dismissReal(j.id);
                    }
                    removeTransfer(j.id);
                    toast.show('Removed job', j.name);
                  }}
                  onOpen={() => {
                    const api = getDesktopApi();
                    if (real && api) {
                      void api.files.openPath(j.destination).catch(() => navigate('/files/explorer'));
                    } else {
                      navigate('/files/explorer');
                    }
                  }}
                  onResolve={() => setConflictJobId(j.id)}
                  onVerify={(enabled) => updateTransfer(j.id, { verifyAfterCopy: enabled })}
                />
              );
            })
          )}
        </div>
      </PageStateBoundary>

      <ConflictCompareModal
        open={conflictJob !== null}
        onClose={() => setConflictJobId(null)}
        title={`Resolve conflicts — ${conflictJob?.name ?? ''}`}
        conflicts={conflictJob?.conflicts ?? []}
        onApply={(decisions) => {
          if (conflictJob) {
            resolveTransferConflicts(conflictJob.id, decisions);
            updateTransfer(conflictJob.id, {
              conflicts: [],
              status: conflictJob.status === 'Paused' || conflictJob.status === 'Running' ? 'Running' : conflictJob.status,
            });
            toast.success('Conflict choices applied', conflictJob.name);
          }
        }}
      />
    </div>
  );
}
