import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Link2, Plus, Settings2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  SegmentedControl,
  Select,
  Toggle,
} from '../../components/ui';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { DownloadCard } from '../../components/downloads/DownloadCard';
import { isValidDownloadUrl, useDownloadStore } from '../../store/downloads';
import { useSettingsStore } from '../../store/settings';
import { useToastStore, toast } from '../../store/toasts';
import type {
  DownloadAfterFinishAction,
  DownloadConnectionCount,
  DownloadItem,
} from '../../types';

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

type FilterKey = 'All' | 'Active' | 'Queued' | 'Completed' | 'Failed';

export function DownloadsPage() {
  const navigate = useNavigate();
  const confirmLevel = useSettingsStore((s) => s.confirmLevel);

  const items = useDownloadStore((s) => s.items);
  const settings = useDownloadStore((s) => s.settings);
  const loading = useDownloadStore((s) => s.loading);
  const loaded = useDownloadStore((s) => s.loaded);
  const init = useDownloadStore((s) => s.init);
  const tick = useDownloadStore((s) => s.tick);
  const addDownload = useDownloadStore((s) => s.addDownload);
  const togglePause = useDownloadStore((s) => s.togglePause);
  const retryDownload = useDownloadStore((s) => s.retryDownload);
  const moveQueue = useDownloadStore((s) => s.moveQueue);
  const removeDownload = useDownloadStore((s) => s.removeDownload);
  const updateSettings = useDownloadStore((s) => s.updateSettings);
  const updateSortRuleFolder = useDownloadStore((s) => s.updateSortRuleFolder);

  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');
  const [destInput, setDestInput] = useState('');
  const [connections, setConnections] = useState<DownloadConnectionCount>(8);
  const [startMode, setStartMode] = useState<'now' | 'queue'>('now');
  const [filter, setFilter] = useState<FilterKey>('All');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draggingLink, setDraggingLink] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<DownloadItem | null>(null);
  const [alsoDeleteFile, setAlsoDeleteFile] = useState(false);

  const clipboardNotifiedRef = useRef(false);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (settings && !destInput) setDestInput(settings.defaultDestination);
  }, [settings, destInput]);

  // 1-second simulated download progress tick
  useEffect(() => {
    if (!loaded) return;
    const id = window.setInterval(() => tick(), 1000);
    return () => window.clearInterval(id);
  }, [loaded, tick]);

  // Page-wide paste URL handler (ignores pastes inside text inputs/textareas)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const pasted = e.clipboardData?.getData('text/plain')?.trim() ?? '';
      if (isValidDownloadUrl(pasted)) {
        e.preventDefault();
        addDownload({ url: pasted, destination: destInput || undefined, connections, startNow: startMode === 'now' });
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addDownload, destInput, connections, startMode]);

  // Simulated clipboard detection toast when Watch clipboard is toggled on
  useEffect(() => {
    if (!settings?.watchClipboard) {
      clipboardNotifiedRef.current = false;
      return;
    }
    if (clipboardNotifiedRef.current) return;
    clipboardNotifiedRef.current = true;
    const sampleUrl = settings.clipboardSampleUrl;
    const timer = window.setTimeout(() => {
      useToastStore.getState().push({
        title: 'Link detected, download it?',
        description: sampleUrl,
        tone: 'default',
        action: {
          label: 'Download',
          onClick: () => {
            addDownload({ url: sampleUrl, startNow: true });
          },
        },
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [settings?.watchClipboard, settings?.clipboardSampleUrl, addDownload]);

  const activeCount = items.filter((d) => d.status === 'Downloading').length;
  const totalSpeed = items
    .filter((d) => d.status === 'Downloading')
    .reduce((sum, d) => sum + d.speedMBs, 0);
  const queuedCount = items.filter((d) => d.status === 'Queued' || d.status === 'Scheduled').length;
  const finishedToday = items.filter((d) => d.status === 'Completed' && d.completedToday).length;

  const filteredItems = useMemo(() => {
    if (filter === 'All') return items;
    if (filter === 'Active') return items.filter((d) => d.status === 'Downloading' || d.status === 'Paused');
    if (filter === 'Queued') return items.filter((d) => d.status === 'Queued' || d.status === 'Scheduled');
    return items.filter((d) => d.status === filter);
  }, [items, filter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDownloadUrl(urlInput)) {
      setUrlError('Enter a valid link starting with http://, https://, or ftp://');
      return;
    }
    setUrlError('');
    addDownload({
      url: urlInput,
      destination: destInput || undefined,
      connections,
      startNow: startMode === 'now',
    });
    setUrlInput('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggingLink(false);
    const dropped =
      e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    const firstLine = dropped.split(/\r?\n/).find((l) => l.trim() && !l.startsWith('#')) ?? '';
    if (isValidDownloadUrl(firstLine)) {
      addDownload({
        url: firstLine,
        destination: destInput || undefined,
        connections,
        startNow: startMode === 'now',
      });
    } else if (firstLine.trim()) {
      toast.warning('Not a valid link', 'Drop an http://, https://, or ftp:// URL to download.');
    }
  };

  const requestRemove = (item: DownloadItem) => {
    const partial =
      item.status !== 'Completed' && item.downloadedBytes > 0 && item.downloadedBytes < item.totalBytes;
    const mustConfirm =
      confirmLevel === 'all' ||
      (confirmLevel === 'destructive' && (partial || item.status === 'Completed'));

    if (!mustConfirm) {
      removeDownload(item.id, false);
      return;
    }
    setAlsoDeleteFile(false);
    setRemoveTarget(item);
  };

  const confirmRemove = () => {
    if (!removeTarget) return;
    removeDownload(removeTarget.id, alsoDeleteFile);
    setRemoveTarget(null);
  };

  const openFolder = (item: DownloadItem) => {
    toast.show('Opening folder', item.destination);
    navigate('/files/explorer');
  };

  const speedLimitPct =
    settings && settings.topSpeedMBs > 0
      ? Math.round((settings.speedLimitMBs / settings.topSpeedMBs) * 100)
      : 0;

  return (
    <div
      className="space-y-6"
      onDragOver={(e) => {
        e.preventDefault();
        if (!draggingLink) setDraggingLink(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDraggingLink(false);
      }}
      onDrop={handleDrop}
    >
      <PageHeader
        kicker="Files"
        title="Downloads"
        subtitle="Download files faster, pause and resume them, and keep them organized."
      />

      {draggingLink && (
        <Card className="border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] py-6 text-center text-[13px] font-medium text-[var(--text-primary)]">
          Drop link anywhere to add it to Downloads
        </Card>
      )}

      <PageStateBoundary loading={loading || !loaded || !settings}>
        {settings && (
          <div className="space-y-5">
            {/* 1) Summary tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <SummaryTile
                label="Active downloads"
                value={String(activeCount)}
                hint={`Max ${settings.maxSimultaneous} at once`}
              />
              <SummaryTile
                label="Total speed"
                value={`${totalSpeed.toFixed(totalSpeed % 1 === 0 ? 0 : 1)} MB/s`}
                hint={
                  settings.speedLimitEnabled
                    ? `Limited to ${settings.speedLimitMBs} MB/s`
                    : `Up to ${settings.topSpeedMBs} MB/s`
                }
              />
              <SummaryTile
                label="Queued"
                value={String(queuedCount)}
                hint={settings.scheduleEnabled ? `Window ${settings.scheduleStart}–${settings.scheduleEnd}` : 'Waiting for slot'}
              />
              <SummaryTile
                label="Finished today"
                value={String(finishedToday)}
                hint={settings.autoSortEnabled ? 'Auto-sort enabled' : 'Saved to destination'}
              />
            </div>

            {/* 2) Add download card */}
            <Card>
              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-semibold">Add download</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Paste or drop any link on this page to start or queue a download.
                    </div>
                  </div>
                  <SegmentedControl
                    size="sm"
                    value={startMode}
                    onChange={setStartMode}
                    options={[
                      { value: 'now', label: 'Start now' },
                      { value: 'queue', label: 'Add to queue' },
                    ]}
                  />
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-7 space-y-1 min-w-0">
                      <Input
                        value={urlInput}
                        onChange={(e) => {
                          setUrlInput(e.target.value);
                          if (urlError) setUrlError('');
                        }}
                        placeholder="https://example.com/file.zip"
                        iconLeft={<Link2 size={14} />}
                        aria-invalid={Boolean(urlError)}
                      />
                      {urlError && (
                        <div className="text-[11.5px] text-[var(--status-crit)]">{urlError}</div>
                      )}
                    </div>
                    <div className="md:col-span-5 min-w-0">
                      <Input
                        value={destInput}
                        onChange={(e) => setDestInput(e.target.value)}
                        placeholder="Destination folder"
                        mono
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-[var(--text-secondary)]">Connections</span>
                      <Select
                        value={String(connections)}
                        onChange={(e) =>
                          setConnections(Number(e.target.value) as DownloadConnectionCount)
                        }
                        aria-label="Connections"
                      >
                        <option value="1">1 connection</option>
                        <option value="4">4 connections</option>
                        <option value="8">8 connections</option>
                        <option value="16">16 connections</option>
                      </Select>
                    </div>
                    <Button type="submit" variant="primary" iconLeft={<Plus size={14} />}>
                      Add download
                    </Button>
                  </div>
                </div>
              </form>
            </Card>

            {/* 4) Filter chips + Collapsible Settings */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'All', label: 'All' },
                  { value: 'Active', label: 'Active' },
                  { value: 'Queued', label: 'Queued' },
                  { value: 'Completed', label: 'Completed' },
                  { value: 'Failed', label: 'Failed' },
                ]}
              />
              <Button
                size="sm"
                variant="secondary"
                iconLeft={<Settings2 size={13} />}
                iconRight={settingsOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                onClick={() => setSettingsOpen((v) => !v)}
              >
                Download settings
              </Button>
            </div>

            {settingsOpen && (
              <Card className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Max simultaneous */}
                  <div className="space-y-2">
                    <div className="text-[13px] font-medium">Max simultaneous downloads</div>
                    <div className="flex items-center gap-3">
                      <Select
                        value={String(settings.maxSimultaneous)}
                        onChange={(e) =>
                          updateSettings({ maxSimultaneous: Number(e.target.value) })
                        }
                        aria-label="Max simultaneous downloads"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={String(n)}>
                            {n} {n === 1 ? 'download' : 'downloads'}
                          </option>
                        ))}
                      </Select>
                      <span className="text-xs text-[var(--text-secondary)]">
                        Extra items stay queued automatically.
                      </span>
                    </div>
                  </div>

                  {/* After finishing */}
                  <div className="space-y-2">
                    <div className="text-[13px] font-medium">After finishing all downloads</div>
                    <Select
                      value={settings.afterFinish}
                      onChange={(e) =>
                        updateSettings({ afterFinish: e.target.value as DownloadAfterFinishAction })
                      }
                      aria-label="After finishing action"
                    >
                      <option value="none">Do nothing</option>
                      <option value="open_folder">Open folder</option>
                      <option value="sleep">Sleep</option>
                      <option value="shutdown">Shut down</option>
                    </Select>
                  </div>

                  {/* Speed limit */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[13px] font-medium">Speed limit</div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          Cap total bandwidth shared across active downloads.
                        </div>
                      </div>
                      <Toggle
                        checked={settings.speedLimitEnabled}
                        onChange={(v) => updateSettings({ speedLimitEnabled: v })}
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <Input
                        type="number"
                        min={1}
                        max={settings.topSpeedMBs}
                        value={String(settings.speedLimitMBs)}
                        disabled={!settings.speedLimitEnabled}
                        onChange={(e) => {
                          const val = Math.max(
                            1,
                            Math.min(settings.topSpeedMBs, Number(e.target.value) || 1),
                          );
                          updateSettings({ speedLimitMBs: val });
                        }}
                        className="w-24"
                      />
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                        MB/s of {settings.topSpeedMBs} MB/s
                      </span>
                    </div>
                    <SegmentedProgress
                      value={settings.speedLimitEnabled ? speedLimitPct : 100}
                      segments={28}
                      tone={settings.speedLimitEnabled ? 'warn' : 'good'}
                    />
                  </div>

                  {/* Schedule + Watch clipboard */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[13px] font-medium">Schedule</div>
                          <div className="text-xs text-[var(--text-secondary)]">
                            Download only during this time window.
                          </div>
                        </div>
                        <Toggle
                          checked={settings.scheduleEnabled}
                          onChange={(v) => updateSettings({ scheduleEnabled: v })}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={settings.scheduleStart}
                          disabled={!settings.scheduleEnabled}
                          onChange={(e) => updateSettings({ scheduleStart: e.target.value })}
                          className="w-32"
                        />
                        <span className="text-xs text-[var(--text-tertiary)]">to</span>
                        <Input
                          type="time"
                          value={settings.scheduleEnd}
                          disabled={!settings.scheduleEnabled}
                          onChange={(e) => updateSettings({ scheduleEnd: e.target.value })}
                          className="w-32"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                      <div>
                        <div className="text-[13px] font-medium">Watch clipboard for links</div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          Prompt to download when a link is copied.
                        </div>
                      </div>
                      <Toggle
                        checked={settings.watchClipboard}
                        onChange={(v) => updateSettings({ watchClipboard: v })}
                      />
                    </div>
                  </div>
                </div>

                {/* Auto-sort table */}
                <div className="space-y-3 pt-4 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-medium">
                        Auto-sort finished files into folders by type
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Choose where each file category is moved when a download finishes.
                      </div>
                    </div>
                    <Toggle
                      checked={settings.autoSortEnabled}
                      onChange={(v) => updateSettings({ autoSortEnabled: v })}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {settings.sortRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
                      >
                        <div className="w-24 shrink-0">
                          <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
                            {rule.category}
                          </div>
                          {rule.extensions.length > 0 && (
                            <div className="text-[10.5px] text-[var(--text-tertiary)] truncate">
                              {rule.extensions.join(', ')}
                            </div>
                          )}
                        </div>
                        <Input
                          value={rule.folder}
                          disabled={!settings.autoSortEnabled}
                          onChange={(e) => updateSortRuleFolder(rule.id, e.target.value)}
                          mono
                          className="flex-1 min-w-0"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            )}

            {/* 3) Download list */}
            {filteredItems.length === 0 ? (
              <Card>
                <EmptyState
                  title={items.length === 0 ? 'No downloads yet' : 'No downloads match this filter'}
                  description={
                    items.length === 0
                      ? 'Paste a link above or drop one anywhere on the page to get started.'
                      : 'Switch the filter chip to All to see your other downloads.'
                  }
                  actionLabel={items.length === 0 ? undefined : 'Show all'}
                  onAction={items.length === 0 ? undefined : () => setFilter('All')}
                />
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredItems.map((item) => {
                  const fullIdx = items.findIndex((x) => x.id === item.id);
                  return (
                    <DownloadCard
                      key={item.id}
                      item={item}
                      isFirst={fullIdx <= 0}
                      isLast={fullIdx === items.length - 1}
                      onTogglePause={() => togglePause(item.id)}
                      onRetry={() => retryDownload(item.id)}
                      onMove={(dir) => moveQueue(item.id, dir)}
                      onOpenFolder={() => openFolder(item)}
                      onRemove={() => requestRemove(item)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}
      </PageStateBoundary>

      {/* Remove confirmation modal (respects Settings > Safety) */}
      <Modal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove download?"
        subtitle={removeTarget?.fileName}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoveTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmRemove}>
              Remove
            </Button>
          </>
        }
      >
        {removeTarget && (
          <div className="space-y-4 text-[13px] text-[var(--text-secondary)]">
            {removeTarget.status === 'Completed' ? (
              <>
                <p>
                  This removes the item from your downloads list. By default, the finished file stays safely on disk.
                </p>
                <Checkbox
                  checked={alsoDeleteFile}
                  onChange={setAlsoDeleteFile}
                  label="Also delete file (move to Recycle Bin)"
                />
              </>
            ) : (
              <p>
                This download is not finished yet. Removing it stops progress and removes it from your list.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
