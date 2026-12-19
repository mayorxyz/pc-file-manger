import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Folder,
  Plus,
  Search,
  Sparkles,
  Play,
  Pause,
  Tag,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  FolderOpen,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Pill, ProgressBar, Select, Toggle } from '../../components/ui';
import { DataTable, NavCard } from '../../components/data';
import { ConflictCompareModal } from '../../components/explorer/ExtraDialogs';
import { useVfsStore } from '../../mock/files/vfs';
import { filesApi } from '../../api/files';
import { formatBytes, formatDuration } from '../../lib/format';
import { toast } from '../../store/toasts';
import type {
  ArrangeBatch,
  ArrangePreviewItem,
  ArrangeRule,
  FileEntry,
  FileTag,
  SavedSearch,
  SmartCollection,
} from '../../types';

export { ExplorerPage } from './ExplorerPage';

export function FilesLandingPage() {
  return (
    <SectionLanding
      groupId="files"
      subtitle="Browse tabs, search instantly, organize with tags, and run safe auto-arrange rules."
      stats={[
        { label: 'INDEXED FILES', value: '412K', sublabel: '3 drives' },
        { label: 'ACTIVE RULES', value: '5', sublabel: 'Auto-arrange' },
        { label: 'ACTIVE TRANSFERS', value: '2', sublabel: '220 MB/s' },
        { label: 'SAVED SEARCHES', value: '7', sublabel: 'Instant index' },
      ]}
    />
  );
}


export function FileSearchPage() {
  const [query, setQuery] = useState('invoice');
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-3 space-y-2">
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
          <div className="lg:col-span-9 space-y-4">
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

  useEffect(() => {
    filesApi.getTags().then(setTags);
    filesApi.getCollections().then(setCols);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Collections" subtitle="Organize files across folders with color tags and live smart collections." />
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
            <div className="font-mono-label">SMART COLLECTIONS</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cols.map((c) => (
                <Card key={c.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-[14px]">
                      <Tag size={14} className="text-[var(--text-secondary)]" />
                      {c.name}
                    </div>
                    <span className="font-mono text-xs text-[var(--text-secondary)]">{formatBytes(c.sizeBytes)}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{c.ruleSummary}</p>
                  <div className="text-[11px] font-mono text-[var(--text-tertiary)] pt-1">
                    {c.count} items · Updated {c.updatedAt}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function ArrangeLandingPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Auto-arrange" subtitle="3 rules active · Always previews before moving files." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <NavCard icon={<Sparkles size={18} />} title="Rules" description="Enable, edit, and tune sorting templates" summary="3 active" to="/files/arrange/rules" />
        <NavCard icon={<Search size={18} />} title="Dry-run preview" description="Inspect every planned move before applying" summary="4 pending" to="/files/arrange/preview" />
        <NavCard icon={<Folder size={18} />} title="History & undo" description="Revert previous batch moves in one click" summary="3 batches" to="/files/arrange/history" />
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
          Example: C:\Users\alex\Downloads\report.pdf → {rule.destinationTemplate.replace('{year}', '2026').replace('{month}', '12').replace('{ext}', 'pdf')}\report.pdf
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

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AUTO-ARRANGE"
        title="Dry-run preview"
        subtitle={`${items.length} planned moves · 1 conflict flagged.`}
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
      <PageHeader kicker="AUTO-ARRANGE" title="History & undo" subtitle="Every move batch can be reversed safely." />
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

  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Transfers" subtitle="Queued copy, move, and archive jobs synced live with Explorer." />
      <PageStateBoundary>
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">No transfers in queue.</Card>
          ) : (
            jobs.map((j, idx) => {
              const pct = Math.round((j.copiedBytes / Math.max(1, j.totalBytes)) * 100);
              return (
                <Card key={j.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[14px]">{j.name}</span>
                        <Pill
                          tone={
                            j.status === 'Running'
                              ? 'running'
                              : j.status === 'Completed'
                                ? 'healthy'
                                : j.status === 'Failed'
                                  ? 'critical'
                                  : 'idle'
                          }
                        >
                          {j.status}
                        </Pill>
                        {j.conflicts && j.conflicts.length > 0 && (
                          <Pill tone="warning">{j.conflicts.length} conflict{j.conflicts.length > 1 ? 's' : ''}</Pill>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-tertiary)] mt-0.5 truncate">
                        {j.source} → {j.destination}
                      </div>
                      {j.status === 'Failed' && j.errorMessage && (
                        <div className="text-xs text-[var(--status-crit)] mt-1">{j.errorMessage}</div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="ghost" disabled={idx === 0} onClick={() => reorderTransfer(j.id, -1)} title="Move up">
                        <ArrowUp size={13} />
                      </Button>
                      <Button size="sm" variant="ghost" disabled={idx === jobs.length - 1} onClick={() => reorderTransfer(j.id, 1)} title="Move down">
                        <ArrowDown size={13} />
                      </Button>
                      {j.conflicts && j.conflicts.length > 0 && (
                        <Button size="sm" variant="secondary" onClick={() => setConflictJobId(j.id)}>
                          Resolve conflicts
                        </Button>
                      )}
                      {j.status === 'Failed' && (
                        <Button
                          size="sm"
                          variant="primary"
                          iconLeft={<RotateCcw size={13} />}
                          onClick={() => {
                            updateTransfer(j.id, { status: 'Running', errorMessage: undefined, speedMBs: 88 });
                            toast.success('Resumed transfer', j.name);
                          }}
                        >
                          Retry / Resume
                        </Button>
                      )}
                      {(j.status === 'Running' || j.status === 'Paused') && (
                        <Button
                          size="sm"
                          variant="secondary"
                          iconLeft={j.status === 'Running' ? <Pause size={13} /> : <Play size={13} />}
                          onClick={() => updateTransfer(j.id, { status: j.status === 'Running' ? 'Paused' : 'Running' })}
                        >
                          {j.status === 'Running' ? 'Pause' : 'Resume'}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" iconLeft={<FolderOpen size={13} />} onClick={() => navigate('/files/explorer')} title="Open destination">
                        Open
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { removeTransfer(j.id); toast.show('Removed job', j.name); }} title="Cancel / Remove">
                        <X size={13} />
                      </Button>
                    </div>
                  </div>
                  <ProgressBar
                    value={pct}
                    tone={j.status === 'Completed' ? 'good' : j.status === 'Failed' ? 'crit' : 'default'}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[var(--text-secondary)]">
                    <span>
                      {formatBytes(j.copiedBytes)} / {formatBytes(j.totalBytes)} ({pct}%) · {j.filesDone}/{j.filesTotal} files · {j.currentFile}
                    </span>
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-2 font-sans text-xs">
                        <span>Verify after copy</span>
                        <Toggle
                          size="sm"
                          checked={j.verifyAfterCopy}
                          onChange={(v) => updateTransfer(j.id, { verifyAfterCopy: v })}
                        />
                      </span>
                      {j.status === 'Running' && <span>{j.speedMBs} MB/s · ETA {formatDuration(j.etaSec)}</span>}
                    </div>
                  </div>
                </Card>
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
            updateTransfer(conflictJob.id, { conflicts: [] });
            toast.success('Conflict choices applied', conflictJob.name);
          }
        }}
      />
    </div>
  );
}
