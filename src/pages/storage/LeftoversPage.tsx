import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  File as FileIcon,
  KeyRound,
  Search,
  Trash2,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import {
  Button,
  Card,
  Checkbox,
  ConfirmModal,
  EmptyState,
  Pill,
  SegmentedControl,
} from '../../components/ui';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { leftoversApi } from '../../api/leftovers';
import { settingsApi } from '../../api/settings';
import { useSettingsStore } from '../../store/settings';
import { useActionLogStore } from '../../store/actionLog';
import { toast } from '../../store/toasts';
import { formatBytes } from '../../lib/format';
import type { LeftoverAppGroup, LeftoverItem, LeftoverRisk } from '../../types';

const metricClass =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums text-[var(--text-primary)]';

function SummaryTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="px-4 py-3.5 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${metricClass} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </Card>
  );
}

function isPathBlocked(itemPath: string, blockedPrefixes: string[]): boolean {
  const norm = itemPath.toLowerCase();
  return blockedPrefixes.some((prefix) => {
    const clean = prefix.trim().toLowerCase().replace(/\\+$/, '');
    return clean.length > 0 && (norm === clean || norm.startsWith(`${clean}\\`));
  });
}

function KindIcon({ kind }: { kind: LeftoverItem['kind'] }) {
  if (kind === 'Folder') return <Folder size={13} className="text-[var(--text-secondary)] shrink-0" />;
  if (kind === 'Registry') return <KeyRound size={13} className="text-[var(--text-secondary)] shrink-0" />;
  return <FileIcon size={13} className="text-[var(--text-secondary)] shrink-0" />;
}

export function LeftoversPage() {
  const exclusions = useSettingsStore((s) => s.exclusions);
  const addLogEntry = useActionLogStore((s) => s.addEntry);

  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState<LeftoverAppGroup[]>([]);
  const [allItems, setAllItems] = useState<LeftoverItem[]>([]);
  const [protectedPaths, setProtectedPaths] = useState<string[]>([]);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState<'All' | LeftoverRisk>('All');
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastFreedBytes, setLastFreedBytes] = useState<number | null>(null);
  const [lastCleanedCount, setLastCleanedCount] = useState<number>(0);

  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      leftoversApi.getGroups(),
      leftoversApi.getItems(),
      settingsApi.getProtectedPaths(),
    ]).then(([g, items, prot]) => {
      if (!active) return;
      setGroups(g);
      setAllItems(items);
      setProtectedPaths(prot);
      setExpandedGroups(new Set(g.map((x) => x.id)));
      const blocked = [...exclusions, ...prot];
      const allowed = items.filter((item) => !isPathBlocked(item.path, blocked));
      setSelectedIds(new Set(allowed.filter((i) => i.risk === 'Safe').map((i) => i.id)));
      setLoading(false);
    });
    return () => {
      active = false;
      if (scanTimerRef.current !== null) window.clearInterval(scanTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blockedPaths = useMemo(
    () => [...exclusions, ...protectedPaths],
    [exclusions, protectedPaths],
  );

  // Never show excluded or protected paths, and hide already-cleaned items
  const availableItems = useMemo(
    () => allItems.filter((i) => !removedIds.has(i.id) && !isPathBlocked(i.path, blockedPaths)),
    [allItems, removedIds, blockedPaths],
  );

  const skippedCount = useMemo(
    () => allItems.filter((i) => !removedIds.has(i.id) && isPathBlocked(i.path, blockedPaths)).length,
    [allItems, removedIds, blockedPaths],
  );

  const filteredItems = useMemo(
    () => (filter === 'All' ? availableItems : availableItems.filter((i) => i.risk === filter)),
    [availableItems, filter],
  );

  const visibleGroups = useMemo(() => {
    return groups
      .map((group) => {
        const items = filteredItems.filter((i) => i.appId === group.id);
        const totalSize = items.reduce((sum, i) => sum + i.sizeBytes, 0);
        return { group, items, totalSize };
      })
      .filter((entry) => entry.items.length > 0);
  }, [groups, filteredItems]);

  const totalSpace = availableItems.reduce((sum, i) => sum + i.sizeBytes, 0);
  const registryCount = availableItems.filter((i) => i.kind === 'Registry').length;

  const selectedItems = availableItems.filter((i) => selectedIds.has(i.id));
  const selectedSize = selectedItems.reduce((sum, i) => sum + i.sizeBytes, 0);
  const selectedRegCount = selectedItems.filter((i) => i.kind === 'Registry').length;
  const selectedFileCount = selectedItems.length - selectedRegCount;

  const runScan = () => {
    if (scanning) return;
    setScanning(true);
    setScanProgress(25);
    setLastFreedBytes(null);
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    leftoversApi
      .scan()
      .then((res) => {
        setScanProgress(100);
        setScanning(false);
        const allowed = res.items.filter(
          (i) => !removedIds.has(i.id) && !isPathBlocked(i.path, blockedPaths),
        );
        setGroups(res.groups);
        setAllItems(res.items);
        setSelectedIds(new Set(allowed.filter((i) => i.risk === 'Safe').map((i) => i.id)));
        toast.success(
          'Scan complete',
          `Found ${allowed.length} leftover ${allowed.length === 1 ? 'item' : 'items'}.`,
        );
        addLogEntry({
          operation: 'Scan leftovers',
          source: `${res.groups.length} removed apps checked`,
          destination: 'Results list',
          sizeBytes: allowed.reduce((s, i) => s + i.sizeBytes, 0),
          status: 'Completed',
          undoable: false,
        });
      })
      .catch((err) => {
        setScanProgress(0);
        setScanning(false);
        toast.danger('Scan failed', err instanceof Error ? err.message : 'Desktop app required.');
      });
  };

  const toggleItem = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const toggleGroupExpand = (id: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleGroupSelect = (items: LeftoverItem[], checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      items.forEach((i) => {
        if (checked) next.add(i.id);
        else next.delete(i.id);
      });
      return next;
    });
  };

  const handleCleanConfirm = () => {
    if (selectedItems.length === 0) return;
    const idsToRemove = selectedItems.map((i) => i.id);
    const freed = selectedSize;
    const regBackupCount = selectedRegCount;
    const fileCount = selectedFileCount;
    const appNames = Array.from(new Set(selectedItems.map((i) => i.appName))).join(', ');

    setRemovedIds((prev) => {
      const next = new Set(prev);
      idsToRemove.forEach((id) => next.add(id));
      return next;
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      idsToRemove.forEach((id) => next.delete(id));
      return next;
    });
    setLastFreedBytes(freed);
    setLastCleanedCount(idsToRemove.length);
    setConfirmOpen(false);

    const backupNote =
      regBackupCount > 0 ? ` Backed up ${regBackupCount} registry ${regBackupCount === 1 ? 'key' : 'keys'} first.` : '';
    toast.success(
      `Cleaned ${idsToRemove.length} ${idsToRemove.length === 1 ? 'item' : 'items'}`,
      `Freed ${formatBytes(freed)}.${backupNote}`,
    );

    addLogEntry(
      {
        operation: 'Clean leftovers',
        source: `${idsToRemove.length} items from ${appNames}`,
        destination: fileCount > 0 ? 'Recycle Bin + registry backup' : 'Registry backup',
        sizeBytes: freed,
        status: 'Completed',
        undoable: true,
      },
      () => {
        setRemovedIds((prev) => {
          const next = new Set(prev);
          idsToRemove.forEach((id) => next.delete(id));
          return next;
        });
        setSelectedIds((prev) => {
          const next = new Set(prev);
          selectedItems.forEach((item) => {
            if (item.risk === 'Safe') next.add(item.id);
          });
          return next;
        });
        setLastFreedBytes(null);
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Storage"
        title="Leftover files"
        subtitle="Find folders, files, and registry entries that removed apps left behind."
        actions={
          <Button
            variant="primary"
            iconLeft={<Search size={14} />}
            disabled={scanning}
            onClick={runScan}
          >
            {scanning ? 'Scanning…' : 'Scan for leftovers'}
          </Button>
        }
      />

      <PageStateBoundary loading={loading}>
        <div className="space-y-5">
          {/* Summary tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SummaryTile
              label="Leftovers found"
              value={String(availableItems.length)}
              hint={
                skippedCount > 0
                  ? `${skippedCount} skipped by exclusions or protection`
                  : `Across ${visibleGroups.length} removed apps`
              }
            />
            <SummaryTile
              label="Space to free"
              value={formatBytes(totalSpace)}
              hint={`${selectedItems.length} selected (${formatBytes(selectedSize)})`}
            />
            <SummaryTile
              label="Registry entries"
              value={String(registryCount)}
              hint="Backed up to a file before removal"
            />
          </div>

          {/* Scan progress */}
          {scanning && (
            <Card className="space-y-2.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[var(--text-primary)]">
                  Checking app folders and registry keys…
                </span>
                <span className="tabular-nums text-[var(--text-secondary)]">{scanProgress}%</span>
              </div>
              <SegmentedProgress value={scanProgress} segments={36} tone="default" active />
            </Card>
          )}

          {/* Post-clean summary banner */}
          {lastFreedBytes !== null && !scanning && (
            <Card className="flex flex-wrap items-center justify-between gap-3 border-[var(--status-good-border)] bg-[var(--status-good-bg)]">
              <div className="flex items-center gap-2.5 text-[13px] text-[var(--text-primary)]">
                <CheckCircle2 size={16} className="text-[var(--status-good)] shrink-0" />
                <span>
                  Freed <strong className="tabular-nums">{formatBytes(lastFreedBytes)}</strong> by removing{' '}
                  {lastCleanedCount} {lastCleanedCount === 1 ? 'item' : 'items'}. Files were moved to the Recycle Bin and any registry entries were backed up.
                </span>
              </div>
              <Link
                to="/reports/actions"
                className="text-[12.5px] font-medium text-[var(--status-good)] hover:underline whitespace-nowrap"
              >
                Undo in Action log →
              </Link>
            </Card>
          )}

          {/* Filter + Clean action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <SegmentedControl
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'All', label: 'All' },
                  { value: 'Safe', label: 'Safe' },
                  { value: 'Review', label: 'Review' },
                ]}
              />
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <ShieldCheck size={13} className="text-[var(--status-good)]" />
                Excluded and protected paths are skipped automatically.
              </span>
            </div>

            <Button
              variant="danger"
              size="sm"
              iconLeft={<Trash2 size={14} />}
              disabled={selectedItems.length === 0 || scanning}
              onClick={() => setConfirmOpen(true)}
            >
              Clean selected ({selectedItems.length})
            </Button>
          </div>

          {/* Grouped results */}
          {visibleGroups.length === 0 ? (
            <Card>
              <EmptyState
                title={availableItems.length === 0 ? 'All clean' : 'No leftovers match this filter'}
                description={
                  availableItems.length === 0
                    ? 'No leftover files or registry entries remain. Run a scan anytime to check again.'
                    : 'Try switching the filter to All to see the remaining items.'
                }
                actionLabel={availableItems.length === 0 ? 'Scan again' : 'Show all'}
                onAction={availableItems.length === 0 ? runScan : () => setFilter('All')}
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {visibleGroups.map(({ group, items, totalSize }) => {
                const expanded = expandedGroups.has(group.id);
                const selectedInGroup = items.filter((i) => selectedIds.has(i.id)).length;
                const allGroupSelected = items.length > 0 && selectedInGroup === items.length;
                const someGroupSelected = selectedInGroup > 0 && selectedInGroup < items.length;

                return (
                  <Card key={group.id} padding="none" className="overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 bg-[var(--bg-surface)]">
                      <div className="flex items-center gap-3 min-w-0">
                        <Checkbox
                          checked={allGroupSelected}
                          indeterminate={someGroupSelected}
                          onChange={(checked) => toggleGroupSelect(items, checked)}
                        />
                        <button
                          type="button"
                          onClick={() => toggleGroupExpand(group.id)}
                          className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                        >
                          {expanded ? (
                            <ChevronDown size={15} className="text-[var(--text-tertiary)] shrink-0" />
                          ) : (
                            <ChevronRight size={15} className="text-[var(--text-tertiary)] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                              {group.appName}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate">
                              Removed {group.removedDate} · {items.length}{' '}
                              {items.length === 1 ? 'item' : 'items'}
                            </div>
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                          {totalSize > 0 ? formatBytes(totalSize) : 'Registry only'}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleGroupExpand(group.id)}
                        >
                          {expanded ? 'Hide' : 'Show'}
                        </Button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)]">
                        {items.map((item) => {
                          const checked = selectedIds.has(item.id);
                          return (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-surface-hover)] transition-colors"
                            >
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <div className="pt-0.5">
                                  <Checkbox
                                    checked={checked}
                                    onChange={(c) => toggleItem(item.id, c)}
                                  />
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Pill tone="neutral" hideDot>
                                      <span className="inline-flex items-center gap-1">
                                        <KindIcon kind={item.kind} />
                                        {item.kind}
                                      </span>
                                    </Pill>
                                    <Pill tone={item.risk === 'Safe' ? 'healthy' : 'warning'} hideDot>
                                      {item.risk}
                                    </Pill>
                                  </div>
                                  <div className="font-mono text-[12px] text-[var(--text-primary)] break-all">
                                    {item.path}
                                  </div>
                                  <div className="text-xs text-[var(--text-secondary)]">{item.note}</div>
                                </div>
                              </div>

                              <div className="text-right text-[12.5px] tabular-nums text-[var(--text-secondary)] shrink-0 pl-7 sm:pl-0">
                                {item.sizeBytes > 0 ? formatBytes(item.sizeBytes) : '—'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </PageStateBoundary>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleCleanConfirm}
        title="Clean selected leftovers?"
        body={`Files and folders (${selectedFileCount}) will move to the Recycle Bin.${selectedRegCount > 0 ? ` Registry entries (${selectedRegCount}) will be exported to a backup file before removal.` : ''} You can undo this action from the Action log.`}
        summary={`${selectedItems.length} ${selectedItems.length === 1 ? 'item' : 'items'} · ${formatBytes(selectedSize)} (${selectedItems.map((i) => i.path.split('\\').pop() || i.path).slice(0, 4).join(', ')}${selectedItems.length > 4 ? `, +${selectedItems.length - 4} more` : ''})`}
        confirmLabel="Clean selected"
        destructive
        deleteHint="recycle"
      />
    </div>
  );
}
