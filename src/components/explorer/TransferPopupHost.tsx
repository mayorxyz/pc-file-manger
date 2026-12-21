import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  ChevronDown,
  FolderOpen,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Button, Modal, Pill, Toggle } from '../ui';
import { SegmentedProgress } from './SegmentedProgress';
import { SpeedGraph } from './SpeedGraph';
import { useTransferStore } from '../../store/transfers';
import { getDesktopApi, isDesktopApp } from '../../lib/desktop';
import { formatBytes, formatDuration } from '../../lib/format';
import { toast } from '../../store/toasts';

const STATUS_TONE = {
  Running: 'running',
  Completed: 'healthy',
  Error: 'critical',
  Paused: 'idle',
  Cancelled: 'idle',
} as const;

function baseLabel(p: string): string {
  const parts = p.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? p;
}

function TransferPickerModal() {
  const pickerOpen = useTransferStore((s) => s.pickerOpen);
  const pickerDefaultMode = useTransferStore((s) => s.pickerDefaultMode);
  const closePicker = useTransferStore((s) => s.closePicker);
  const startTransfer = useTransferStore((s) => s.startTransfer);

  const [mode, setMode] = useState<'copy' | 'move'>(pickerDefaultMode);
  const [sources, setSources] = useState<string[]>([]);
  const [destinationDir, setDestinationDir] = useState('');
  const [verify, setVerify] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (pickerOpen) {
      setMode(pickerDefaultMode);
    }
  }, [pickerOpen, pickerDefaultMode]);

  const handlePickFiles = async () => {
    const api = getDesktopApi();
    if (!api) {
      toast.danger('Desktop app required', 'File picking requires the DiskPilot desktop app.');
      return;
    }
    const res = await api.files.pickFiles('Select files to transfer');
    if (res.ok && res.data && res.data.length > 0) {
      setSources((prev) => Array.from(new Set([...prev, ...res.data!])));
    }
  };

  const handlePickSourceFolder = async () => {
    const api = getDesktopApi();
    if (!api) {
      toast.danger('Desktop app required', 'Folder picking requires the DiskPilot desktop app.');
      return;
    }
    const res = await api.files.pickFolder('Select folder to transfer');
    if (res.ok && res.data) {
      setSources((prev) => Array.from(new Set([...prev, res.data!])));
    }
  };

  const handlePickDestination = async () => {
    const api = getDesktopApi();
    if (!api) {
      toast.danger('Desktop app required', 'Folder picking requires the DiskPilot desktop app.');
      return;
    }
    const res = await api.files.pickFolder('Select destination folder');
    if (res.ok && res.data) {
      setDestinationDir(res.data);
    }
  };

  const handleStart = async () => {
    if (sources.length === 0 || !destinationDir) return;
    setStarting(true);
    try {
      const id = await startTransfer({ mode, sources, destinationDir, verify });
      if (id) {
        setSources([]);
        setDestinationDir('');
        closePicker();
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <Modal
      open={pickerOpen}
      onClose={closePicker}
      title="Transfer files"
      subtitle="Use DiskPilot's live transfer queue instead of the default system copy dialog."
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="text-[11px] text-[var(--text-tertiary)]">
            {isDesktopApp() ? 'Runs in a background worker with pause/resume.' : 'Desktop app required for real disk transfers.'}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={closePicker}>Cancel</Button>
            <Button
              variant="primary"
              disabled={sources.length === 0 || !destinationDir || starting || !isDesktopApp()}
              onClick={handleStart}
              iconLeft={<ArrowRightLeft size={14} />}
            >
              {starting ? 'Starting…' : mode === 'copy' ? 'Start copy' : 'Start move'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={mode === 'copy' ? 'primary' : 'secondary'}
            onClick={() => setMode('copy')}
          >
            Copy
          </Button>
          <Button
            size="sm"
            variant={mode === 'move' ? 'primary' : 'secondary'}
            onClick={() => setMode('move')}
          >
            Move
          </Button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Sources ({sources.length})
            </span>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="secondary" iconLeft={<Plus size={12} />} onClick={handlePickFiles}>
                Add files
              </Button>
              <Button size="sm" variant="secondary" iconLeft={<FolderOpen size={12} />} onClick={handlePickSourceFolder}>
                Add folder
              </Button>
            </div>
          </div>

          <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 space-y-1">
            {sources.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--text-tertiary)]">
                No files or folders selected yet.
              </div>
            ) : (
              sources.map((src) => (
                <div key={src} className="flex items-center justify-between gap-2 rounded-md bg-[var(--bg-surface)] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">{baseLabel(src)}</div>
                    <div className="truncate font-mono text-[10px] text-[var(--text-tertiary)]">{src}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${baseLabel(src)}`}
                    onClick={() => setSources((prev) => prev.filter((x) => x !== src))}
                    className="shrink-0 rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Destination folder</span>
            <Button size="sm" variant="secondary" iconLeft={<FolderOpen size={12} />} onClick={handlePickDestination}>
              Browse…
            </Button>
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] truncate">
            {destinationDir || <span className="text-[var(--text-tertiary)] font-sans">Select where to {mode} these items…</span>}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-[var(--accent-primary)]" />
            <div>
              <div className="text-xs font-medium text-[var(--text-primary)]">Verify checksum after transfer</div>
              <div className="text-[11px] text-[var(--text-tertiary)]">Compares SHA-256 hashes to guarantee integrity.</div>
            </div>
          </div>
          <Toggle size="sm" checked={verify} onChange={setVerify} />
        </div>
      </div>
    </Modal>
  );
}

export function TransferPopupHost() {
  const navigate = useNavigate();
  const jobs = useTransferStore((s) => s.jobs);
  const jobOrder = useTransferStore((s) => s.jobOrder);
  const popupOpen = useTransferStore((s) => s.popupOpen);
  const minimized = useTransferStore((s) => s.minimized);
  const activeJobId = useTransferStore((s) => s.activeJobId);
  const pauseTransfer = useTransferStore((s) => s.pauseTransfer);
  const resumeTransfer = useTransferStore((s) => s.resumeTransfer);
  const cancelTransfer = useTransferStore((s) => s.cancelTransfer);
  const dismissJob = useTransferStore((s) => s.dismissJob);
  const setMinimized = useTransferStore((s) => s.setMinimized);
  const setPopupOpen = useTransferStore((s) => s.setPopupOpen);
  const setActiveJobId = useTransferStore((s) => s.setActiveJobId);

  const [detailsOpen, setDetailsOpen] = useState(false);

  const orderedJobs = jobOrder.map((id) => jobs[id]).filter(Boolean);
  const activeJob =
    (activeJobId && jobs[activeJobId]) ||
    orderedJobs.find((j) => j.status === 'Running' || j.status === 'Paused') ||
    orderedJobs[0] ||
    null;

  const runningCount = orderedJobs.filter((j) => j.status === 'Running').length;

  const handleOpenDestination = (destDir: string) => {
    const api = getDesktopApi();
    if (api) {
      void api.files.openPath(destDir).catch((e) => {
        toast.danger('Could not open folder', e instanceof Error ? e.message : String(e));
      });
    } else {
      navigate('/files/transfers');
    }
  };

  return (
    <>
      <TransferPickerModal />

      {popupOpen && activeJob && minimized && (
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xl transition hover:border-[var(--accent-primary)]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--accent-primary)]">
            <ArrowRightLeft size={14} />
          </div>
          <div className="text-left">
            <div className="text-xs font-medium text-[var(--text-primary)] tabular-nums">
              {activeJob.status === 'Running'
                ? `${Math.max(0, Math.min(100, Math.round((activeJob.copiedBytes / Math.max(1, activeJob.totalBytes)) * 100)))}% · ${activeJob.speedMBs} MB/s`
                : `${activeJob.status} · ${baseLabel(activeJob.name)}`}
            </div>
            <div className="text-[10px] text-[var(--text-tertiary)]">
              {runningCount > 1 ? `${runningCount} active transfers` : 'Click to expand transfer'}
            </div>
          </div>
          <Maximize2 size={13} className="text-[var(--text-tertiary)]" />
        </button>
      )}

      {popupOpen && activeJob && !minimized && (() => {
        const running = activeJob.status === 'Running';
        const paused = activeJob.status === 'Paused';
        const done = activeJob.status === 'Completed' || activeJob.status === 'Cancelled' || activeJob.status === 'Error';
        const percent = activeJob.totalBytes > 0
          ? Math.max(0, Math.min(100, Math.round((activeJob.copiedBytes / activeJob.totalBytes) * 100)))
          : activeJob.status === 'Completed' ? 100 : 0;
        const tone = activeJob.status === 'Completed' ? 'good' : activeJob.status === 'Error' ? 'crit' : 'default';
        const graphColor = tone === 'crit'
          ? 'var(--status-crit)'
          : tone === 'good'
            ? 'var(--status-good)'
            : 'var(--accent-primary)';

        return (
          <div
            role="dialog"
            aria-label="File transfer progress"
            className="fixed bottom-5 right-5 z-50 w-[420px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-2xl space-y-3.5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                    {activeJob.name}
                  </span>
                  <Pill tone={STATUS_TONE[activeJob.status]}>{activeJob.status}</Pill>
                </div>
                <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-tertiary)]">
                  → {activeJob.destinationDir}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  title="Minimize"
                  onClick={() => setMinimized(true)}
                  className="rounded-md p-1.5 text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <Minimize2 size={13} />
                </button>
                <button
                  type="button"
                  title={done ? 'Close' : 'Hide popup'}
                  onClick={() => (done ? dismissJob(activeJob.id) : setPopupOpen(false))}
                  className="rounded-md p-1.5 text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Multiple jobs switcher */}
            {orderedJobs.length > 1 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {orderedJobs.slice(0, 4).map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => setActiveJobId(j.id)}
                    className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-medium transition ${
                      j.id === activeJob.id
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                        : 'text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {baseLabel(j.name)}
                  </button>
                ))}
              </div>
            )}

            {/* Progress */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[22px] font-medium leading-none tracking-[-0.03em] tabular-nums">
                  {percent}<span className="text-[0.65em] text-[var(--text-secondary)]">%</span>
                </span>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {formatBytes(activeJob.copiedBytes)} of {formatBytes(activeJob.totalBytes)}
                </span>
              </div>
              <SegmentedProgress value={percent} tone={tone} active={running} />
            </div>

            {activeJob.status === 'Error' && activeJob.error && (
              <div className="rounded-lg border border-[var(--status-crit)]/30 bg-[var(--status-crit)]/10 px-3 py-2 text-xs text-[var(--status-crit)]">
                {activeJob.error}
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-[10px] text-[var(--text-tertiary)]">Items</div>
                <div className="font-medium tabular-nums">{activeJob.filesDone} / {activeJob.filesTotal}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--text-tertiary)]">Speed</div>
                <div className="font-medium tabular-nums">{running ? `${activeJob.speedMBs} MB/s` : '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--text-tertiary)]">Time left</div>
                <div className="font-medium tabular-nums">{running ? formatDuration(activeJob.etaSec) : '—'}</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
              <span className="min-w-0 truncate font-mono">{activeJob.currentFile || 'Preparing…'}</span>
              <button
                type="button"
                onClick={() => setDetailsOpen((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 text-[11px] hover:text-[var(--text-primary)]"
              >
                {detailsOpen ? 'Hide graph' : 'Speed graph'}
                <ChevronDown size={12} className={`transition-transform ${detailsOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {detailsOpen && (
              <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2">
                <SpeedGraph samples={activeJob.samples} color={graphColor} />
                {activeJob.verify && (
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-tertiary)]">
                    <ShieldCheck size={12} className="text-[var(--accent-primary)]" />
                    SHA-256 checksum verification enabled
                  </div>
                )}
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
              <button
                type="button"
                onClick={() => navigate('/files/transfers')}
                className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Open queue
              </button>

              <div className="flex items-center gap-1.5">
                {(running || paused) && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      iconLeft={running ? <Pause size={12} /> : <Play size={12} />}
                      onClick={() => (running ? pauseTransfer(activeJob.id) : resumeTransfer(activeJob.id))}
                    >
                      {running ? 'Pause' : 'Resume'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => cancelTransfer(activeJob.id)}
                    >
                      Cancel
                    </Button>
                  </>
                )}
                {done && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      iconLeft={<FolderOpen size={12} />}
                      onClick={() => handleOpenDestination(activeJob.destinationDir)}
                    >
                      Open folder
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => dismissJob(activeJob.id)}>
                      Done
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
