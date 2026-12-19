import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Folder,
  FileText,
  Plus,
  X,
  Columns2,
  Search,
  Sparkles,
  Play,
  Pause,
  Tag,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, ProgressBar, SegmentedControl, Select, Tabs, Toggle } from '../../components/ui';
import { DataTable, KeyValueList, NavCard } from '../../components/data';
import { filesApi } from '../../api/files';
import { formatBytes, formatDuration } from '../../lib/format';
import { toast } from '../../store/toasts';
import { cn } from '../../lib/cn';
import type {
  ArrangeBatch,
  ArrangePreviewItem,
  ArrangeRule,
  FileEntry,
  FileTag,
  SavedSearch,
  SmartCollection,
  TransferJob,
} from '../../types';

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

export function ExplorerPage() {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [tabs, setTabs] = useState([{ id: 't1', label: 'Documents', path: 'C:\\Users\\alex\\Documents' }, { id: 't2', label: 'Downloads', path: 'C:\\Users\\alex\\Downloads' }]);
  const [activeTab, setActiveTab] = useState('t1');
  const [dualPane, setDualPane] = useState(false);
  const [viewMode, setViewMode] = useState<'details' | 'grid'>('details');
  const [selected, setSelected] = useState<FileEntry | null>(null);
  const [previewTab, setPreviewTab] = useState('preview');

  useEffect(() => {
    filesApi.listFiles().then((list) => {
      setFiles(list);
      setSelected(list.find((f) => f.previewText) ?? list[0] ?? null);
    });
  }, []);

  const currentTab = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const visibleFiles = files.filter((f) => f.parentPath === currentTab.path);
  const displayFiles = visibleFiles.length > 0 ? visibleFiles : files;
  const openInCurrentTab = (label: string, path: string) => {
    setTabs((prev) => prev.map((t) => (t.id === activeTab ? { ...t, label, path } : t)));
    const next = files.filter((f) => f.parentPath === path);
    if (next.length > 0) setSelected(next[0]);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        kicker="FILES"
        title="Explorer"
        subtitle="Tabbed dual-pane browser with inline preview and lock inspection."
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={dualPane ? 'primary' : 'secondary'}
              iconLeft={<Columns2 size={14} />}
              onClick={() => setDualPane((d) => !d)}
            >
              {dualPane ? 'Dual pane' : 'Single pane'}
            </Button>
            <SegmentedControl
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'details', label: 'Details' },
                { value: 'grid', label: 'Thumbnails' },
              ]}
            />
          </div>
        }
      />
      <PageStateBoundary>
        <div className="space-y-3">
          {/* Tab strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((t) => (
              <div
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  'inline-flex items-center gap-2 h-8 px-3 rounded-[var(--radius-control)] border text-xs font-medium cursor-pointer shrink-0',
                  t.id === activeTab
                    ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)]',
                )}
              >
                <Folder size={13} />
                <span>{t.label}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${t.label} tab`}
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = tabs.filter((x) => x.id !== t.id);
                      setTabs(next);
                      if (activeTab === t.id) setActiveTab(next[0].id);
                    }}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              aria-label="New tab"
              onClick={() => {
                const presets = [
                  { label: 'Videos', path: 'C:\\Users\\alex\\Videos' },
                  { label: 'Projects', path: 'C:\\Users\\alex\\Projects' },
                  { label: 'Pictures', path: 'C:\\Users\\alex\\Pictures' },
                  { label: 'Backups', path: 'D:\\Backups' },
                ];
                const pick = presets[tabs.length % presets.length];
                const id = `t_${Date.now()}`;
                setTabs((p) => [...p, { id, ...pick }]);
                setActiveTab(id);
              }}
              className="h-8 w-8 rounded-[var(--radius-control)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
            >
              <Plus size={14} />
            </button>
          </div>

          {/* Address + toolbar */}
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2">
            <Input
              value={currentTab.path}
              onChange={(e) => setTabs((prev) => prev.map((t) => (t.id === activeTab ? { ...t, path: e.target.value } : t)))}
              mono
              className="flex-1 min-w-[220px]"
            />
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button size="sm" variant="secondary" onClick={() => toast.show('New folder created (simulated)', currentTab.path)}>New</Button>
              <Button size="sm" variant="secondary" onClick={() => toast.show('Opened terminal at path', currentTab.path)}>Terminal</Button>
              <Button size="sm" variant="secondary" onClick={() => toast.show('Lock check', selected?.lockedBy ? `Locked by ${selected.lockedBy}` : 'No active process holds this file.')}>Lock check</Button>
            </div>
          </Card>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Folder tree */}
            <Card padding="sm" className="xl:col-span-2 space-y-3">
              <div>
                <div className="font-mono-label px-2 mb-1">PINNED</div>
                {[
                  { label: 'Documents', path: 'C:\\Users\\alex\\Documents' },
                  { label: 'Downloads', path: 'C:\\Users\\alex\\Downloads' },
                  { label: 'Videos', path: 'C:\\Users\\alex\\Videos' },
                  { label: 'Projects', path: 'C:\\Users\\alex\\Projects' },
                  { label: 'Pictures', path: 'C:\\Users\\alex\\Pictures' },
                ].map((folder) => (
                  <button
                    key={folder.path}
                    type="button"
                    onClick={() => openInCurrentTab(folder.label, folder.path)}
                    className={cn(
                      'w-full flex items-center gap-2 px-2 py-1.5 rounded-[6px] text-xs cursor-pointer',
                      currentTab.path === folder.path
                        ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                    )}
                  >
                    <Folder size={13} />
                    <span>{folder.label}</span>
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)]">
                <div className="font-mono-label px-2 mb-1">DRIVES</div>
                {[
                  { label: 'C:\\ Windows', path: 'C:\\Users\\alex' },
                  { label: 'D:\\ Backups', path: 'D:\\Backups' },
                  { label: 'E:\\ USB', path: 'E:\\USB' },
                ].map((drive) => (
                  <button
                    key={drive.path}
                    type="button"
                    onClick={() => openInCurrentTab(drive.label, drive.path)}
                    className={cn(
                      'w-full flex items-center gap-2 px-2 py-1.5 rounded-[6px] text-xs font-mono cursor-pointer',
                      currentTab.path === drive.path
                        ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                    )}
                  >
                    <span className="truncate">{drive.label}</span>
                  </button>
                ))}
              </div>
            </Card>

            {/* Main file pane(s) */}
            <div className={cn('min-w-0', dualPane ? 'xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3' : 'xl:col-span-7')}>
              {viewMode === 'details' ? (
                <DataTable
                  rows={displayFiles}
                  getRowId={(r) => r.id}
                  selectedId={selected?.id}
                  onRowClick={(r) => {
                    if (r.isDir && selected?.id === r.id) {
                      openInCurrentTab(r.name, r.path);
                    } else {
                      setSelected(r);
                    }
                  }}
                  columns={[
                    {
                      id: 'name',
                      header: 'Name',
                      sortValue: (r) => r.name,
                      cell: (r) => (
                        <div className="flex items-center gap-2">
                          {r.isDir ? <Folder size={14} className="text-[var(--text-secondary)] shrink-0" /> : <FileText size={14} className="text-[var(--text-tertiary)] shrink-0" />}
                          <span className="font-medium truncate">{r.name}</span>
                        </div>
                      ),
                    },
                    { id: 'mod', header: 'Modified', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.modified}</span> },
                    { id: 'size', header: 'Size', align: 'right', sortValue: (r) => r.sizeBytes, cell: (r) => <span className="font-mono text-xs">{r.isDir ? '—' : formatBytes(r.sizeBytes)}</span> },
                  ]}
                />
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {displayFiles.map((f) => (
                    <Card
                      key={f.id}
                      interactive
                      padding="sm"
                      onClick={() => setSelected(f)}
                      className={cn(selected?.id === f.id && 'border-[var(--border-strong)] bg-[var(--bg-surface-subtle)]')}
                    >
                      <div className="h-20 rounded-[6px] bg-[var(--bg-surface-hover)] flex items-center justify-center mb-2 text-[var(--text-secondary)]">
                        {f.isDir ? <Folder size={26} /> : <FileText size={26} />}
                      </div>
                      <div className="text-xs font-medium truncate">{f.name}</div>
                      <div className="font-mono text-[10px] text-[var(--text-tertiary)] mt-0.5">
                        {f.isDir ? 'Folder' : formatBytes(f.sizeBytes)}
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {dualPane && (
                <Card padding="sm" className="space-y-2">
                  <div className="font-mono-label">SECONDARY PANE · D:\\BACKUPS</div>
                  <div className="divide-y divide-[var(--border-hairline)] text-xs">
                    {files.filter((f) => f.parentPath === 'D:\\Backups' || f.parentPath === 'E:\\USB').map((f) => (
                      <div key={f.id} onClick={() => setSelected(f)} className="py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--bg-surface-hover)] px-1 rounded-[4px]">
                        <span className="truncate">{f.name}</span>
                        <span className="font-mono text-[var(--text-tertiary)] shrink-0">{f.isDir ? 'Dir' : formatBytes(f.sizeBytes)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Right preview pane */}
            <Card className="xl:col-span-3 space-y-3">
              <div className="font-mono-label">PREVIEW</div>
              {selected ? (
                <>
                  <div className="font-medium text-sm break-all">{selected.name}</div>
                  <Tabs
                    activeId={previewTab}
                    onChange={setPreviewTab}
                    items={[
                      { id: 'preview', label: 'Preview' },
                      { id: 'props', label: 'Properties' },
                      { id: 'hash', label: 'Hash' },
                    ]}
                  />
                  {previewTab === 'preview' && (
                    selected.previewText ? (
                      <pre className="p-3 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] font-mono text-[11px] overflow-x-auto whitespace-pre-wrap text-[var(--text-secondary)]">
                        {selected.previewText}
                      </pre>
                    ) : (
                      <div className="py-10 text-center text-xs text-[var(--text-tertiary)]">
                        {selected.isDir ? 'Folder summary available in Analyzer.' : `No inline text preview for .${selected.ext || 'file'}.`}
                      </div>
                    )
                  )}
                  {previewTab === 'props' && (
                    <KeyValueList
                      items={[
                        { key: 'Type', value: selected.type },
                        { key: 'Size', value: formatBytes(selected.sizeBytes), mono: true },
                        { key: 'Modified', value: selected.modified, mono: true },
                        { key: 'Locked by', value: selected.lockedBy ?? 'None' },
                      ]}
                    />
                  )}
                  {previewTab === 'hash' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-[var(--text-secondary)]">SHA-256</div>
                      <div className="p-2.5 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] font-mono text-[10px] break-all">
                        {selected.sha256 ?? 'Not computed for directory.'}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">Select an item to preview.</p>
              )}
            </Card>
          </div>
          <div className="flex items-center justify-between px-3 py-2 text-[11px] font-mono text-[var(--text-tertiary)] border-t border-[var(--border-hairline)]">
            <span>{displayFiles.length} items in {currentTab.label}</span>
            <span>Selected: {selected ? selected.name : 'None'}</span>
          </div>
        </div>
      </PageStateBoundary>
    </div>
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
  const [jobs, setJobs] = useState<TransferJob[]>([]);
  const [conflictJobId, setConflictJobId] = useState<string | null>(null);

  useEffect(() => {
    filesApi.getTransfers().then(setJobs);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setJobs((prev) =>
        prev.map((job) => {
          if (job.status !== 'Running') return job;
          const speed = Math.max(42, Number((job.speedMBs + (Math.random() - 0.48) * 14).toFixed(1)));
          const addedBytes = speed * 1000 * 1000;
          const nextCopied = Math.min(job.totalBytes, job.copiedBytes + addedBytes);
          const remainingBytes = Math.max(0, job.totalBytes - nextCopied);
          const nextEta = remainingBytes > 0 ? Math.ceil(remainingBytes / (speed * 1000 * 1000)) : 0;
          if (nextCopied >= job.totalBytes) {
            return { ...job, copiedBytes: job.totalBytes, speedMBs: 0, etaSec: 0, status: 'Completed' };
          }
          return { ...job, copiedBytes: nextCopied, speedMBs: speed, etaSec: nextEta };
        }),
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const conflictJob = jobs.find((j) => j.id === conflictJobId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader kicker="FILES" title="Transfers" subtitle="Queued copy operations with pause, resume, and checksum verification." />
      <PageStateBoundary>
        <div className="space-y-4">
          {jobs.map((j) => {
            const pct = Math.round((j.copiedBytes / j.totalBytes) * 100);
            return (
              <Card key={j.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[14px]">{j.name}</span>
                      <Pill tone={j.status === 'Running' ? 'running' : j.status === 'Completed' ? 'healthy' : 'idle'}>
                        {j.status}
                      </Pill>
                      {j.conflicts && j.conflicts.length > 0 && (
                        <Pill tone="warning">{j.conflicts.length} conflicts</Pill>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-tertiary)] mt-0.5">
                      {j.source} → {j.destination}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {j.conflicts && j.conflicts.length > 0 && (
                      <Button size="sm" variant="secondary" onClick={() => setConflictJobId(j.id)}>
                        Resolve conflicts
                      </Button>
                    )}
                    {j.status !== 'Completed' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        iconLeft={j.status === 'Running' ? <Pause size={13} /> : <Play size={13} />}
                        onClick={() =>
                          setJobs((prev) =>
                            prev.map((x) =>
                              x.id === j.id ? { ...x, status: x.status === 'Running' ? 'Paused' : 'Running' } : x,
                            ),
                          )
                        }
                      >
                        {j.status === 'Running' ? 'Pause' : 'Resume'}
                      </Button>
                    )}
                  </div>
                </div>
                <ProgressBar value={pct} tone={j.status === 'Completed' ? 'good' : 'default'} />
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[var(--text-secondary)]">
                  <span>{formatBytes(j.copiedBytes)} / {formatBytes(j.totalBytes)} ({pct}%)</span>
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-2 font-sans text-xs">
                      <span>Verify checksum</span>
                      <Toggle
                        size="sm"
                        checked={j.verifyAfterCopy}
                        onChange={(v) => setJobs((prev) => prev.map((x) => (x.id === j.id ? { ...x, verifyAfterCopy: v } : x)))}
                      />
                    </span>
                    {j.status === 'Running' && <span>{j.speedMBs} MB/s · ETA {formatDuration(j.etaSec)}</span>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </PageStateBoundary>
      <Modal
        open={conflictJob !== null}
        onClose={() => setConflictJobId(null)}
        title="Resolve transfer conflicts"
        subtitle={conflictJob?.name}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConflictJobId(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setJobs((prev) => prev.map((x) => (x.id === conflictJob?.id ? { ...x, conflicts: [] } : x)));
                setConflictJobId(null);
                toast.success('Conflict decisions applied');
              }}
            >
              Apply choices
            </Button>
          </>
        }
      >
        <div className="divide-y divide-[var(--border-hairline)]">
          {conflictJob?.conflicts?.map((cf) => (
            <div key={cf.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-medium">{cf.fileName}</div>
                <div className="font-mono text-[10px] text-[var(--text-tertiary)]">
                  Src {cf.sourceDate} · Dst {cf.destDate}
                </div>
              </div>
              <Select
                value={cf.resolution}
                onChange={(e) => {
                  const res = e.target.value as 'replace' | 'skip' | 'keep_both';
                  setJobs((prev) =>
                    prev.map((j) =>
                      j.id === conflictJob.id
                        ? { ...j, conflicts: j.conflicts?.map((item) => (item.id === cf.id ? { ...item, resolution: res } : item)) }
                        : j,
                    ),
                  );
                }}
              >
                <option value="replace">Replace destination</option>
                <option value="skip">Skip file</option>
                <option value="keep_both">Keep both</option>
              </Select>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
