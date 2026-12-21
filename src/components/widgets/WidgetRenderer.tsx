import { useEffect, useId, useRef, useState } from 'react';
import {
  FolderOpen,
  Lock,
  RefreshCw,
  Settings,
  Trash2,
  Unlock,
  X,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { SegmentedProgress } from '../explorer/SegmentedProgress';
import { storageApi } from '../../api/storage';
import { perfApi } from '../../api/perf';
import { thermalApi } from '../../api/thermal';
import { sysinfoApi } from '../../api/sysinfo';
import { filesApi } from '../../api/files';
import { networkApi } from '../../api/network';
import { securityApi } from '../../api/security';
import { automationApi } from '../../api/automation';
import { useTickerStore } from '../../store/ticker';
import { useDownloadStore } from '../../store/downloads';
import { useVfsStore } from '../../store/vfs';
import { toast } from '../../store/toasts';
import { formatBytes } from '../../lib/format';
import { cn } from '../../lib/cn';
import type {
  BatteryInfo,
  DataBundleInfo,
  DriveInfo,
  FolderSummary,
  MaintenanceConfig,
  PowerProfile,
  ProcessItem,
  RecycleItem,
  StorageCategoryBreakdown,
  ThermalSnapshot,
  UsbDevice,
  VaultFolder,
  WidgetCatalogItem,
  WidgetSize,
  WidgetVisualStyle,
} from '../../types';

interface WidgetRendererProps {
  meta: WidgetCatalogItem;
  size: WidgetSize;
  styleMode: WidgetVisualStyle;
  opacity: number;
  locked?: boolean;
  interactive?: boolean;
  showHoverControls?: boolean;
  refreshIntervalSec?: number;
  className?: string;
  onResize?: (size: WidgetSize) => void;
  onToggleLock?: () => void;
  onOpenInApp?: () => void;
  onOpenSettings?: () => void;
  onRemove?: () => void;
}

const bigNumber =
  'text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--text-primary)]';

function MiniAreaGraph({ samples, color, height = 40 }: { samples: number[]; color: string; height?: number }) {
  const uid = useId();
  if (samples.length < 2) return null;
  const max = Math.max(10, ...samples) * 1.15;
  const min = 0;
  const width = 200;
  const pts = samples.map((v, i) => [
    (i / (samples.length - 1)) * width,
    height - ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (height - 4) - 2,
  ]);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full block" style={{ height }} aria-hidden="true">
      <defs>
        <linearGradient id={`wg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#wg-${uid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

interface WidgetDataBundle {
  drive?: DriveInfo;
  breakdown?: StorageCategoryBreakdown[];
  forecastHeadline?: string;
  folders?: FolderSummary[];
  processes?: ProcessItem[];
  thermal?: ThermalSnapshot;
  battery?: BatteryInfo;
  recycle?: RecycleItem[];
  bundle?: DataBundleInfo;
  vaults?: VaultFolder[];
  usb?: UsbDevice[];
  maintenance?: MaintenanceConfig;
  profile?: PowerProfile;
  recentFiles?: { name: string; sizeBytes: number }[];
}

export function WidgetRenderer({
  meta,
  size,
  styleMode,
  opacity,
  locked = false,
  interactive = true,
  showHoverControls = true,
  refreshIntervalSec = 5,
  className,
  onResize,
  onToggleLock,
  onOpenInApp,
  onOpenSettings,
  onRemove,
}: WidgetRendererProps) {
  const [data, setData] = useState<WidgetDataBundle>({});
  const [tickCount, setTickCount] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [netSamples, setNetSamples] = useState<number[]>([]);
  const [tempSamples, setTempSamples] = useState<number[]>([]);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const cpu = useTickerStore((s) => s.cpu);
  const ramPercent = useTickerStore((s) => s.ramPercent);
  const ramUsedGB = useTickerStore((s) => s.ramUsedGB);
  const ramTotalGB = useTickerStore((s) => s.ramTotalGB);
  const netDownMbps = useTickerStore((s) => s.netDownMbps);
  const netUpMbps = useTickerStore((s) => s.netUpMbps);

  const downloads = useDownloadStore((s) => s.items);
  const downloadsLoaded = useDownloadStore((s) => s.loaded);
  const initDownloads = useDownloadStore((s) => s.init);
  const vfsTransfers = useVfsStore((s) => s.transfers);

  // Load only the real source API needed for this specific widget
  useEffect(() => {
    let active = true;
    const load = async () => {
      switch (meta.id) {
        case 'disk-space': {
          const drive = await storageApi.getDrive('c');
          if (active) setData({ drive: drive ?? undefined });
          break;
        }
        case 'storage-breakdown': {
          const breakdown = await storageApi.getStorageBreakdown();
          if (active) setData({ breakdown });
          break;
        }
        case 'disk-forecast': {
          const res = await storageApi.getForecast();
          if (active) {
            const w = res.meta.weeksRemaining;
            setData({ forecastHeadline: `Fills up in about ${w} ${w === 1 ? 'week' : 'weeks'}` });
          }
          break;
        }
        case 'largest-folders': {
          const folders = await storageApi.getLargestFolders();
          if (active) setData({ folders });
          break;
        }
        case 'memory-hogs': {
          const processes = await perfApi.getProcesses();
          if (active) setData({ processes: [...processes].sort((a, b) => b.memoryMB - a.memoryMB) });
          break;
        }
        case 'temperature-fans': {
          const thermal = await thermalApi.getSnapshot();
          if (active && thermal) {
            setData({ thermal });
            const sensors = Array.isArray(thermal.sensors) ? thermal.sensors : [];
            const cpuSpec = sensors.find(
              (s) => s.key === 'cpu' || (s as unknown as { id?: string }).id === 'cpu-pkg',
            ) ?? sensors[0];
            if (cpuSpec?.history60s && cpuSpec.history60s.length > 0) {
              setTempSamples(cpuSpec.history60s.slice(-20));
            } else if (typeof (cpuSpec as unknown as { tempC?: number })?.tempC === 'number') {
              const t = (cpuSpec as unknown as { tempC: number }).tempC;
              setTempSamples((prev) => [...prev.slice(-19), t]);
            }
          }
          break;
        }
        case 'battery-health': {
          const battery = await sysinfoApi.getBatteryInfo();
          if (active) setData({ battery });
          break;
        }
        case 'recent-files': {
          const files = await filesApi.listFiles();
          if (active) setData({ recentFiles: files.slice(0, 4).map((f) => ({ name: f.name, sizeBytes: f.sizeBytes })) });
          break;
        }
        case 'downloads-live': {
          if (!downloadsLoaded) await initDownloads();
          break;
        }
        case 'recycle-bin': {
          const recycle = await storageApi.getRecycleItems();
          if (active) setData({ recycle });
          break;
        }
        case 'network-usage': {
          const bundle = await networkApi.getDataBundle();
          if (active) setData({ bundle });
          break;
        }
        case 'vault-status': {
          const vaults = await securityApi.getVaults();
          if (active) setData({ vaults });
          break;
        }
        case 'usb-devices': {
          const usb = await securityApi.getUsbDevices();
          if (active) setData({ usb });
          break;
        }
        case 'next-maintenance': {
          const maintenance = await automationApi.getMaintenanceConfig();
          if (active) setData({ maintenance });
          break;
        }
        case 'active-profile': {
          const profiles = await automationApi.getProfiles();
          if (active) setData({ profile: profiles.find((p) => p.active) ?? profiles[0] });
          break;
        }
        default:
          break;
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [meta.id, tickCount, downloadsLoaded, initDownloads]);

  // Refresh live widgets from real IPC sources
  useEffect(() => {
    const needsTick = ['clock-date', 'network-speed', 'temperature-fans'].includes(meta.id);
    if (!needsTick) return;
    const ms = Math.max(1000, refreshIntervalSec * 1000);
    const id = window.setInterval(() => {
      if (meta.id === 'clock-date') setNow(new Date());
      if (meta.id === 'network-speed') {
        setNetSamples((prev) => [...prev.slice(-19), netDownMbps]);
      }
      if (meta.id === 'temperature-fans') {
        setTickCount((c) => c + 1);
      }
    }, meta.id === 'clock-date' ? 1000 : ms);
    return () => window.clearInterval(id);
  }, [meta.id, refreshIntervalSec, netDownMbps]);

  // Close context menu on outside click / Escape
  useEffect(() => {
    if (!menuPos) return;
    const close = () => setMenuPos(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuPos]);

  const alpha = Math.max(0.25, Math.min(1, opacity / 100));
  const surfaceStyle: React.CSSProperties =
    styleMode === 'glass'
      ? {
          background: `color-mix(in srgb, var(--bg-surface) ${Math.round(alpha * 72)}%, transparent)`,
          backdropFilter: 'blur(18px) saturate(150%)',
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
          boxShadow: 'var(--shadow-popover), inset 0 1px 0 rgba(255,255,255,0.16)',
        }
      : {
          background: `color-mix(in srgb, var(--bg-surface) ${Math.round(alpha * 100)}%, transparent)`,
          boxShadow: 'var(--shadow-popover)',
        };

  const renderBody = () => {
    switch (meta.id) {
      case 'disk-space': {
        const d = data.drive;
        const pct = d ? Math.round((d.usedBytes / Math.max(1, d.totalBytes)) * 100) : 0;
        return (
          <div className="flex flex-col justify-between h-full gap-2">
            <div className={bigNumber}>{d ? formatBytes(d.freeBytes, 0) : '—'}</div>
            <div className="space-y-1.5">
              <SegmentedProgress value={pct} segments={size === 'Small' ? 14 : 20} tone={pct > 85 ? 'warn' : 'default'} />
              <div className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                {d ? `Free on ${d.letter} · ${formatBytes(d.usedBytes, 0)} of ${formatBytes(d.totalBytes, 0)} used` : 'Loading…'}
              </div>
            </div>
          </div>
        );
      }

      case 'storage-breakdown': {
        const list = (data.breakdown ?? []).slice(0, size === 'Large' ? 4 : 3);
        const total = (data.breakdown ?? []).reduce((s, b) => s + b.bytes, 0) || 1;
        return (
          <div className="space-y-1.5">
            {list.map((b) => (
              <div key={b.id} className="space-y-0.5">
                <div className="flex justify-between text-[11px] gap-2">
                  <span className="truncate text-[var(--text-primary)]">{b.name}</span>
                  <span className="tabular-nums text-[var(--text-secondary)] shrink-0">{formatBytes(b.bytes, 0)}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface-active)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.round((b.bytes / total) * 100)}%`, backgroundColor: b.colorVar }} />
                </div>
              </div>
            ))}
          </div>
        );
      }

      case 'disk-forecast':
        return (
          <div className="flex flex-col justify-between h-full">
            <div className="text-[16px] font-medium leading-snug tracking-[-0.02em] text-[var(--text-primary)]">
              {data.forecastHeadline || 'Checking trend…'}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">Based on recent disk growth</div>
          </div>
        );

      case 'largest-folders': {
        const list = (data.folders ?? []).slice(0, size === 'Large' ? 4 : 2);
        return (
          <div className="space-y-1.5">
            {list.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="truncate text-[var(--text-primary)]">{f.name}</span>
                <span className="tabular-nums text-[var(--text-secondary)] shrink-0">{formatBytes(f.sizeBytes, 0)}</span>
              </div>
            ))}
          </div>
        );
      }

      case 'cpu-memory':
        return (
          <div className="flex flex-col justify-between h-full gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className={bigNumber}>{Math.round(cpu)}%</span>
              <span className="text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                RAM {Math.round(ramPercent)}%
              </span>
            </div>
            <div className="space-y-1.5">
              <SegmentedProgress value={cpu} segments={size === 'Small' ? 14 : 20} tone={cpu > 80 ? 'warn' : 'default'} />
              <div className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                {ramUsedGB} / {ramTotalGB} GB memory in use
              </div>
            </div>
          </div>
        );

      case 'memory-hogs': {
        const list = (data.processes ?? []).slice(0, size === 'Large' ? 4 : 3);
        return (
          <div className="space-y-1.5">
            {list.map((p) => (
              <div key={p.pid} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="truncate text-[var(--text-primary)]">{p.name}</span>
                <span className="tabular-nums text-[var(--text-secondary)] shrink-0">
                  {p.memoryMB >= 1024 ? `${(p.memoryMB / 1024).toFixed(1)} GB` : `${Math.round(p.memoryMB)} MB`}
                </span>
              </div>
            ))}
          </div>
        );
      }

      case 'temperature-fans': {
        const curTemp = tempSamples.length > 0 ? tempSamples[tempSamples.length - 1] : null;
        const fanRpm = data.thermal?.fans[0]?.rpm ?? 0;
        const color = curTemp !== null && curTemp >= 82 ? 'var(--status-crit)' : curTemp !== null && curTemp > 68 ? 'var(--status-warn)' : 'var(--status-good)';
        return (
          <div className="flex flex-col justify-between h-full gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className={bigNumber}>{curTemp !== null ? `${curTemp}°C` : '—'}</span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {fanRpm ? `${fanRpm.toLocaleString()} RPM` : 'No fan sensor'}
              </span>
            </div>
            {size !== 'Small' && <MiniAreaGraph samples={tempSamples} color={color} height={size === 'Large' ? 76 : 42} />}
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {curTemp !== null
                ? `CPU package · ${curTemp >= 82 ? 'Running hot' : curTemp > 68 ? 'Warm' : 'Running cool'}`
                : 'No thermal sensor data'}
            </div>
          </div>
        );
      }

      case 'battery-health': {
        const b = data.battery;
        return (
          <div className="flex flex-col justify-between h-full gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className={bigNumber}>{b ? `${b.currentPercent}%` : '—'}</span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {b ? `${b.healthPercent}% health` : ''}
              </span>
            </div>
            <div className="space-y-1">
              <SegmentedProgress value={b?.currentPercent ?? 0} segments={14} tone="good" />
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                {b ? `${b.chargingStatus} · ${b.cyclesUsed} cycles` : 'Loading…'}
              </div>
            </div>
          </div>
        );
      }

      case 'recent-files': {
        const list = (data.recentFiles ?? []).slice(0, size === 'Large' ? 4 : 3);
        return (
          <div className="space-y-1.5">
            {list.map((f) => (
              <div key={f.name} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="truncate text-[var(--text-primary)]">{f.name}</span>
                <span className="tabular-nums text-[var(--text-tertiary)] shrink-0">{formatBytes(f.sizeBytes, 0)}</span>
              </div>
            ))}
          </div>
        );
      }

      case 'transfers-live': {
        const active = vfsTransfers.find((t) => t.status === 'Running') ?? vfsTransfers[0];
        const pct = active ? Math.round((active.copiedBytes / Math.max(1, active.totalBytes)) * 100) : 0;
        return active ? (
          <div className="flex flex-col justify-between h-full gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className={bigNumber}>{pct}%</span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">{active.status}</span>
            </div>
            <div className="space-y-1">
              <SegmentedProgress value={pct} segments={16} tone={active.status === 'Failed' ? 'crit' : 'default'} active={active.status === 'Running'} />
              <div className="text-[11px] text-[var(--text-secondary)] truncate">{active.name}</div>
            </div>
          </div>
        ) : (
          <div className="text-[12px] text-[var(--text-secondary)]">No active transfers</div>
        );
      }

      case 'downloads-live': {
        const active = downloads.filter((d) => d.status === 'Downloading');
        const speed = active.reduce((s, d) => s + d.speedMBs, 0);
        const lead = active[0];
        const pct = lead ? Math.round((lead.downloadedBytes / Math.max(1, lead.totalBytes)) * 100) : 0;
        return (
          <div className="flex flex-col justify-between h-full gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className={bigNumber}>{active.length}</span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {speed > 0 ? `${speed.toFixed(0)} MB/s` : 'Idle'}
              </span>
            </div>
            <div className="space-y-1">
              {lead && <SegmentedProgress value={pct} segments={16} active />}
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                {lead ? lead.fileName : `${downloads.filter((d) => d.status === 'Queued').length} queued`}
              </div>
            </div>
          </div>
        );
      }

      case 'recycle-bin': {
        const total = (data.recycle ?? []).reduce((s, i) => s + i.sizeBytes, 0);
        return (
          <div className="flex flex-col justify-between h-full">
            <div className={bigNumber}>{data.recycle ? formatBytes(total, 1) : '—'}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {data.recycle ? `${data.recycle.length} items ready to empty` : 'Loading…'}
            </div>
          </div>
        );
      }

      case 'network-usage': {
        const b = data.bundle;
        const pct = b ? Math.round((b.usedGB / Math.max(1, b.capGB)) * 100) : 0;
        return (
          <div className="flex flex-col justify-between h-full gap-2">
            <div className={bigNumber}>{b ? `${b.dailyBurnGB} GB` : '—'}</div>
            <div className="space-y-1">
              <SegmentedProgress value={pct} segments={14} tone={pct > 80 ? 'warn' : 'default'} />
              <div className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                {b ? `Today · ${b.usedGB} of ${b.capGB} GB bundle` : 'Loading…'}
              </div>
            </div>
          </div>
        );
      }

      case 'network-speed':
        return (
          <div className="flex flex-col justify-between h-full gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className={bigNumber}>{netDownMbps.toFixed(0)} <span className="text-[12px] text-[var(--text-secondary)]">Mbps</span></span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">↑ {netUpMbps.toFixed(0)}</span>
            </div>
            <MiniAreaGraph samples={netSamples} color="var(--accent-primary)" height={size === 'Large' ? 76 : 42} />
            <div className="text-[11px] text-[var(--text-secondary)]">Live download speed</div>
          </div>
        );

      case 'vault-status': {
        const lockedCount = (data.vaults ?? []).filter((v) => v.locked).length;
        return (
          <div className="flex flex-col justify-between h-full">
            <div className={bigNumber}>{data.vaults ? `${lockedCount} locked` : '—'}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {data.vaults ? `${data.vaults.length} total vaults protected` : 'Loading…'}
            </div>
          </div>
        );
      }

      case 'usb-devices': {
        const count = data.usb?.length ?? 0;
        return (
          <div className="flex flex-col justify-between h-full">
            <div className={bigNumber}>{data.usb ? `${count}` : '—'}</div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {count > 0 ? data.usb?.map((d) => d.name).join(', ') : 'No removable drives connected'}
            </div>
          </div>
        );
      }

      case 'next-maintenance':
        return (
          <div className="flex flex-col justify-between h-full">
            <div className="text-[18px] font-medium leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
              {data.maintenance?.scheduleShort ?? '—'}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {data.maintenance ? `About ${data.maintenance.estimatedReclaimGB} GB to clean` : 'Loading…'}
            </div>
          </div>
        );

      case 'active-profile':
        return (
          <div className="flex flex-col justify-between h-full">
            <div className={bigNumber}>{data.profile?.name ?? '—'}</div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {data.profile?.description ?? 'Loading…'}
            </div>
          </div>
        );

      case 'quick-actions':
        return (
          <div className="grid grid-cols-3 gap-2 h-full items-center">
            {[
              {
                label: 'Clean',
                icon: Sparkles,
                action: () => {
                  storageApi
                    .getJunkCategories()
                    .then((cats) => {
                      const safeIds = cats.filter((c) => c.risk === 'Safe' && c.sizeBytes > 0).map((c) => c.id);
                      if (safeIds.length === 0) {
                        toast.show('No safe junk found');
                        return;
                      }
                      return storageApi.cleanJunk(safeIds, false).then((res) => {
                        toast.success('Cleanup finished', `Freed ${formatBytes(res.freedBytes, 1)}`);
                      });
                    })
                    .catch((err) => toast.danger('Cleanup failed', err instanceof Error ? err.message : 'Desktop app required.'));
                },
              },
              {
                label: 'Empty bin',
                icon: Trash2,
                action: () => {
                  storageApi
                    .emptyRecycleBin()
                    .then((res) => {
                      toast.success('Recycle Bin emptied', `Freed ${formatBytes(res.freedBytes, 1)}`);
                    })
                    .catch((err) => toast.danger('Failed', err instanceof Error ? err.message : 'Desktop app required.'));
                },
              },
              { label: 'Explorer', icon: FolderOpen, action: () => onOpenInApp?.() },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  btn.action();
                }}
                className="flex flex-col items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 py-2.5 px-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <btn.icon size={15} className="text-[var(--text-secondary)]" />
                <span className="truncate">{btn.label}</span>
              </button>
            ))}
          </div>
        );

      case 'clock-date':
      default: {
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
        return (
          <div className="flex flex-col justify-center h-full">
            <div className="text-[clamp(26px,3vw,34px)] font-medium leading-none tracking-[-0.04em] tabular-nums text-[var(--text-primary)]">
              {timeStr}
            </div>
            <div className="text-[12px] text-[var(--text-secondary)] mt-1.5">{dateStr}</div>
          </div>
        );
      }
    }
  };

  return (
    <div
      ref={rootRef}
      style={surfaceStyle}
      onContextMenu={(e) => {
        if (!interactive) return;
        e.preventDefault();
        e.stopPropagation();
        setMenuPos({ x: e.clientX, y: e.clientY });
      }}
      className={cn(
        'group relative flex flex-col justify-between overflow-hidden rounded-[14px] border border-[var(--border-hairline)] p-3.5 text-[var(--text-primary)] select-none w-full h-full',
        className,
      )}
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 mb-2 min-h-[16px]">
        <span className="text-[11.5px] font-medium text-[var(--text-secondary)] truncate flex items-center gap-1">
          {locked && <Lock size={10} className="text-[var(--text-tertiary)] shrink-0" />}
          {meta.name}
        </span>

        {showHoverControls && interactive && (
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              title="Refresh"
              onClick={(e) => {
                e.stopPropagation();
                setTickCount((c) => c + 1);
                toast.show('Refreshed', meta.name);
              }}
              className="p-1 rounded-[5px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <RefreshCw size={11} />
            </button>
            {onOpenSettings && (
              <button
                type="button"
                title="Settings"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSettings();
                }}
                className="p-1 rounded-[5px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <Settings size={11} />
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                title="Remove from desktop"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
                className="p-1 rounded-[5px] text-[var(--text-tertiary)] hover:text-[var(--status-crit)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <X size={11} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-hidden">{renderBody()}</div>

      {/* Right-click context menu */}
      {menuPos && (
        <div
          className="fixed z-[90] min-w-[176px] rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-[12.5px]"
          style={{
            left: Math.min(menuPos.x, window.innerWidth - 190),
            top: Math.min(menuPos.y, window.innerHeight - 210),
            boxShadow: 'var(--shadow-popover)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {onResize && meta.availableSizes.length > 1 && (
            <div className="px-2.5 py-1.5 border-b border-[var(--border-hairline)] mb-1">
              <div className="text-[11px] text-[var(--text-tertiary)] mb-1">Resize</div>
              <div className="flex gap-1">
                {meta.availableSizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      onResize(s);
                      setMenuPos(null);
                    }}
                    className={cn(
                      'px-2 py-0.5 rounded-[5px] text-[11px] cursor-pointer',
                      s === size
                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)]'
                        : 'bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    {s[0]}
                  </button>
                ))}
              </div>
            </div>
          )}
          {onToggleLock && (
            <button
              type="button"
              onClick={() => {
                onToggleLock();
                setMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-left hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              {locked ? <Unlock size={13} /> : <Lock size={13} />}
              {locked ? 'Unlock position' : 'Lock position'}
            </button>
          )}
          {onOpenInApp && (
            <button
              type="button"
              onClick={() => {
                onOpenInApp();
                setMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-left hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <ExternalLink size={13} />
              Open in app
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={() => {
                onRemove();
                setMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-left text-[var(--status-crit)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <X size={13} />
              Remove from desktop
            </button>
          )}
        </div>
      )}
    </div>
  );
}
