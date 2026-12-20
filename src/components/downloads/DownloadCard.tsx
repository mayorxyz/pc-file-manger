import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button, Card, Pill } from '../ui';
import { SegmentedProgress } from '../explorer/SegmentedProgress';
import { SpeedGraph } from '../explorer/SpeedGraph';
import { formatBytes, formatDuration } from '../../lib/format';
import type { DownloadItem } from '../../types';

interface DownloadCardProps {
  item: DownloadItem;
  isFirst: boolean;
  isLast: boolean;
  onTogglePause: () => void;
  onRetry: () => void;
  onMove: (direction: -1 | 1) => void;
  onOpenFolder: () => void;
  onRemove: () => void;
}

const STATUS_TONE = {
  Downloading: 'running',
  Completed: 'healthy',
  Failed: 'critical',
  Paused: 'idle',
  Queued: 'neutral',
  Scheduled: 'warning',
} as const;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
      <div className="truncate text-[13px] font-medium tabular-nums">{value}</div>
    </div>
  );
}

export function DownloadCard({
  item,
  isFirst,
  isLast,
  onTogglePause,
  onRetry,
  onMove,
  onOpenFolder,
  onRemove,
}: DownloadCardProps) {
  const [open, setOpen] = useState(false);

  const downloading = item.status === 'Downloading';
  const percent = Math.max(
    0,
    Math.min(100, Math.round((item.downloadedBytes / Math.max(1, item.totalBytes)) * 100)),
  );
  const tone =
    item.status === 'Completed'
      ? 'good'
      : item.status === 'Failed'
        ? 'crit'
        : item.status === 'Scheduled'
          ? 'warn'
          : 'default';

  const graphColor =
    tone === 'crit'
      ? 'var(--status-crit)'
      : tone === 'good'
        ? 'var(--status-good)'
        : 'var(--accent-primary)';

  const fullPath = `${item.destination.replace(/\\+$/, '')}\\${item.fileName}`;
  const integrityHref = `/security/integrity?file=${encodeURIComponent(item.fileName)}&path=${encodeURIComponent(fullPath)}&size=${item.totalBytes}`;

  return (
    <Card className="space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-[var(--text-primary)] break-all">
              {item.fileName}
            </span>
            <Pill tone={STATUS_TONE[item.status]}>{item.status}</Pill>
          </div>
          <div className="mt-1 truncate text-[12px] text-[var(--text-secondary)]">
            {item.sourceSite} <span className="text-[var(--text-tertiary)]">→</span>{' '}
            <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
              {item.destination}
            </span>
          </div>
          {!item.supportsMultiPart && (
            <div className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
              This server only allows one connection
            </div>
          )}
          {item.status === 'Failed' && item.errorMessage && (
            <div className="mt-1 text-xs text-[var(--status-crit)]">{item.errorMessage}</div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {item.status === 'Completed' && (
            <Link to={integrityHref}>
              <Button size="sm" variant="secondary" iconLeft={<ShieldCheck size={13} />}>
                Check integrity
              </Button>
            </Link>
          )}
          {item.status === 'Failed' && (
            <Button size="sm" variant="primary" iconLeft={<RotateCcw size={13} />} onClick={onRetry}>
              Retry
            </Button>
          )}
          {(downloading || item.status === 'Paused' || item.status === 'Queued' || item.status === 'Scheduled') && (
            <Button
              size="sm"
              variant="secondary"
              iconLeft={item.status === 'Paused' ? <Play size={13} /> : <Pause size={13} />}
              onClick={onTogglePause}
            >
              {item.status === 'Paused' ? 'Resume' : 'Pause'}
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={isFirst} onClick={() => onMove(-1)} title="Move up">
            <ArrowUp size={13} />
          </Button>
          <Button size="sm" variant="ghost" disabled={isLast} onClick={() => onMove(1)} title="Move down">
            <ArrowDown size={13} />
          </Button>
          <Button size="sm" variant="ghost" iconLeft={<FolderOpen size={13} />} onClick={onOpenFolder}>
            Open
          </Button>
          <Button size="sm" variant="ghost" onClick={onRemove} title="Remove">
            <X size={13} />
          </Button>
        </div>
      </div>

      {/* Overall progress */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums">
            {percent}
            <span className="text-[0.65em] text-[var(--text-secondary)]">%</span>
          </span>
          <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">
            {formatBytes(item.downloadedBytes)} of {formatBytes(item.totalBytes)}
          </span>
        </div>
        <SegmentedProgress value={percent} tone={tone} active={downloading} />
      </div>

      {/* Stats + Show details toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <Stat label="Size" value={formatBytes(item.totalBytes)} />
          <Stat label="Speed" value={downloading ? `${item.speedMBs} MB/s` : '—'} />
          <Stat label="Time left" value={downloading ? formatDuration(item.etaSec) : '—'} />
          <Stat
            label="Connections"
            value={`${item.supportsMultiPart ? item.connections : 1} ${item.supportsMultiPart && item.connections > 1 ? 'parts' : 'part'}`}
          />
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          {open ? 'Hide details' : 'Show details'}
          <ChevronDown
            size={14}
            className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Expandable details */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4">
            {/* Per-connection parts */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[var(--text-primary)]">
                  Download parts ({item.partPercents.length})
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {item.supportsMultiPart
                    ? 'File is fetched in parallel pieces.'
                    : 'This server only allows one connection.'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
                {item.partPercents.map((partPct, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <span className="w-12 text-[11px] text-[var(--text-tertiary)] tabular-nums shrink-0">
                      Part {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <SegmentedProgress
                        value={partPct}
                        segments={16}
                        tone={partPct >= 100 ? 'good' : tone}
                        active={downloading && partPct < 100}
                      />
                    </div>
                    <span className="w-9 text-right text-[11px] text-[var(--text-secondary)] tabular-nums shrink-0">
                      {Math.round(partPct)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Speed graph */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-medium">Download speed</span>
                <div className="flex gap-4 text-xs tabular-nums text-[var(--text-secondary)]">
                  <span>
                    Now{' '}
                    <b className="font-medium text-[var(--text-primary)]">
                      {downloading ? item.speedMBs : 0} MB/s
                    </b>
                  </span>
                  <span>
                    Average{' '}
                    <b className="font-medium text-[var(--text-primary)]">
                      {item.avgSpeedMBs} MB/s
                    </b>
                  </span>
                  <span>
                    Peak{' '}
                    <b className="font-medium text-[var(--text-primary)]">
                      {item.peakSpeedMBs} MB/s
                    </b>
                  </span>
                </div>
              </div>
              <SpeedGraph samples={item.speedHistory} color={graphColor} />
            </div>

            {/* Integrity row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-2">
                <span className="font-medium text-[var(--text-primary)]">Integrity</span>
                <Pill
                  tone={
                    item.integrityStatus === 'Verified'
                      ? 'healthy'
                      : item.integrityStatus === 'Mismatch'
                        ? 'critical'
                        : 'neutral'
                  }
                  hideDot
                >
                  {item.integrityStatus}
                </Pill>
              </div>
              {item.status === 'Completed' && (
                <Link
                  to={integrityHref}
                  className="text-[12px] font-medium text-[var(--text-primary)] hover:underline"
                >
                  Verify in File integrity →
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
