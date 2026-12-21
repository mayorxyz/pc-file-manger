import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, FolderOpen, Pause, Play, RotateCcw, X } from 'lucide-react';
import { Button, Card, Pill, Toggle } from '../ui';
import { formatBytes, formatDuration } from '../../lib/format';
import type { VfsTransferJob } from '../../types/vfs';
import { SegmentedProgress } from './SegmentedProgress';
import { SpeedGraph } from './SpeedGraph';

interface TransferCardProps {
  job: VfsTransferJob;
  isFirst: boolean;
  isLast: boolean;
  onToggle: () => void;
  onRetry: () => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onOpen: () => void;
  onResolve: () => void;
  onVerify: (enabled: boolean) => void;
}

const STATUS_TONE = {
  Running: 'running',
  Completed: 'healthy',
  Failed: 'critical',
  Paused: 'idle',
  Cancelled: 'idle',
} as const;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
      <div className="truncate text-[13px] font-medium tabular-nums">{value}</div>
    </div>
  );
}

export function TransferCard({
  job,
  isFirst,
  isLast,
  onToggle,
  onRetry,
  onMove,
  onRemove,
  onOpen,
  onResolve,
  onVerify,
}: TransferCardProps) {
  const [open, setOpen] = useState(false);
  const [samples, setSamples] = useState<number[]>([]);
  const live = useRef({ speed: 0, running: false });
  const running = job.status === 'Running';
  live.current = { speed: job.speedMBs, running };

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setSamples((current) => [...current.slice(-59), live.current.running ? live.current.speed : 0]);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const percent = Math.max(0, Math.min(100, Math.round((job.copiedBytes / Math.max(1, job.totalBytes)) * 100)));
  const tone = job.status === 'Completed' ? 'good' : job.status === 'Failed' ? 'crit' : 'default';
  const activeSamples = samples.filter((sample) => sample > 0);
  const average = activeSamples.length
    ? activeSamples.reduce((sum, sample) => sum + sample, 0) / activeSamples.length
    : 0;
  const peak = Math.max(0, ...samples);
  const conflictCount = job.conflicts?.length ?? 0;
  const graphColor = tone === 'crit'
    ? 'var(--status-crit)'
    : tone === 'good'
      ? 'var(--status-good)'
      : 'var(--accent-primary)';

  return (
    <Card className="space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold">{job.name}</span>
            <Pill tone={STATUS_TONE[job.status]}>{job.status}</Pill>
            {conflictCount > 0 && (
              <Pill tone="warning">{conflictCount} conflict{conflictCount === 1 ? '' : 's'}</Pill>
            )}
          </div>
          <div className="mt-1 truncate font-mono text-[11px] text-[var(--text-tertiary)]">
            {job.source} → {job.destination}
          </div>
          {job.status === 'Failed' && job.errorMessage && (
            <div className="mt-1 text-xs text-[var(--status-crit)]">{job.errorMessage}</div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {conflictCount > 0 && (
            <Button size="sm" variant="secondary" onClick={onResolve}>Resolve conflicts</Button>
          )}
          {job.status === 'Failed' && (
            <Button size="sm" variant="primary" iconLeft={<RotateCcw size={13} />} onClick={onRetry}>Retry</Button>
          )}
          {(running || job.status === 'Paused') && (
            <Button
              size="sm"
              variant="secondary"
              iconLeft={running ? <Pause size={13} /> : <Play size={13} />}
              onClick={onToggle}
            >
              {running ? 'Pause' : 'Resume'}
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={isFirst} onClick={() => onMove(-1)} title="Move up">
            <ArrowUp size={13} />
          </Button>
          <Button size="sm" variant="ghost" disabled={isLast} onClick={() => onMove(1)} title="Move down">
            <ArrowDown size={13} />
          </Button>
          <Button size="sm" variant="ghost" iconLeft={<FolderOpen size={13} />} onClick={onOpen} title="Open destination">
            Open
          </Button>
          <Button size="sm" variant="ghost" onClick={onRemove} title="Cancel / Remove">
            <X size={13} />
          </Button>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums">
            {percent}<span className="text-[0.65em] text-[var(--text-secondary)]">%</span>
          </span>
          <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">
            {formatBytes(job.copiedBytes)} of {formatBytes(job.totalBytes)}
          </span>
        </div>
        <SegmentedProgress value={percent} tone={tone} active={running} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid grid-cols-3 gap-6">
          <Stat label="Files" value={`${job.filesDone} / ${job.filesTotal}`} />
          <Stat label="Speed" value={running ? `${job.speedMBs} MB/s` : '—'} />
          <Stat label="Time left" value={running ? formatDuration(job.etaSec) : '—'} />
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          {open ? 'Hide details' : 'Show details'}
          <ChevronDown size={14} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium">Transfer speed</span>
              <div className="flex gap-4 text-xs tabular-nums text-[var(--text-secondary)]">
                <span>Now <b className="font-medium text-[var(--text-primary)]">{running ? job.speedMBs : 0} MB/s</b></span>
                <span>Average <b className="font-medium text-[var(--text-primary)]">{average.toFixed(0)} MB/s</b></span>
                <span>Peak <b className="font-medium text-[var(--text-primary)]">{peak.toFixed(0)} MB/s</b></span>
              </div>
            </div>

            <SpeedGraph samples={samples} color={graphColor} />

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
              <span className="min-w-0 truncate">
                Copying: <span className="font-mono text-[var(--text-primary)]">{job.currentFile}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span>Verify after copy</span>
                <Toggle size="sm" checked={job.verifyAfterCopy} onChange={onVerify} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
