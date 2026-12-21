import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ScanSearch, Trash2, Copy, Power, ArrowUpRight, ChevronRight } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { Button, Card, Pill } from '../../components/ui';
import { GaugeArc, SegmentBars, StatTile } from '../../components/data';
import { storageApi } from '../../api/storage';
import { automationApi } from '../../api/automation';
import { networkApi } from '../../api/network';
import { sysinfoApi } from '../../api/sysinfo';
import { useTickerStore } from '../../store/ticker';
import { toast } from '../../store/toasts';
import { formatBytes } from '../../lib/format';
import type { AlertItem, BatteryInfo, DataBundleInfo, DriveInfo, FolderSummary, StorageDayPoint, SystemOverview } from '../../types';

const STORAGE_CATEGORY_COLORS = {
  apps: 'var(--storage-apps)',
  media: 'var(--storage-media)',
  system: 'var(--storage-system)',
  other: 'var(--storage-other)',
};

function getFolderCategoryColor(folder: FolderSummary) {
  const folderPath = `${folder.name} ${folder.path}`.toLowerCase();
  if (/videos?|pictures?|music|media/.test(folderPath)) return STORAGE_CATEGORY_COLORS.media;
  if (/appdata|program files|programdata/.test(folderPath)) return STORAGE_CATEGORY_COLORS.apps;
  if (/windows|winsxs|system32/.test(folderPath)) return STORAGE_CATEGORY_COLORS.system;
  return STORAGE_CATEGORY_COLORS.other;
}

export function HomePage() {
  const navigate = useNavigate();
  const [days, setDays] = useState<StorageDayPoint[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [drive, setDrive] = useState<DriveInfo | null>(null);
  const [cleanupOv, setCleanupOv] = useState<{ reclaimableBytes: number; freeDeltaWeekGB: number; reclaimDeltaGB: number } | null>(null);
  const [bundle, setBundle] = useState<DataBundleInfo | null>(null);
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [battery, setBattery] = useState<BatteryInfo | null>(null);

  const cpu = useTickerStore((s) => s.cpu);
  const ramPercent = useTickerStore((s) => s.ramPercent);
  const ramUsedGB = useTickerStore((s) => s.ramUsedGB);
  const ramTotalGB = useTickerStore((s) => s.ramTotalGB);
  const diskActive = useTickerStore((s) => s.diskActive);
  const diskReadMBs = useTickerStore((s) => s.diskReadMBs);
  const netDownMbps = useTickerStore((s) => s.netDownMbps);

  const [initialLoaded, setInitialLoaded] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      storageApi.getStorage30Days().then(setDays),
      storageApi.getLargestFolders().then(setFolders),
      storageApi.getDrive('c').then(setDrive),
      storageApi.getCleanupOverview().then(setCleanupOv),
      networkApi.getDataBundle().then(setBundle),
      sysinfoApi.getOverview().then(setOverview),
      sysinfoApi.getBatteryInfo().then(setBattery),
      automationApi.getAlerts().then((list) => setAlerts(list.slice(0, 3))),
    ]).finally(() => setInitialLoaded(true));
  }, []);

  const batteryWh = battery ? (battery.fullChargeMWh / 1000).toFixed(1) : '';
  const kicker = overview ? `${overview.deviceName} · ${overview.osShort}` : 'System';
  const driveLetter = drive?.letter ?? '—';

  const segmentData = days.map((d) => ({
    label: d.label,
    total: d.totalGB,
    segments: [
      { key: 'apps', label: 'Apps', value: d.appsGB, color: STORAGE_CATEGORY_COLORS.apps },
      { key: 'media', label: 'Media', value: d.mediaGB, color: STORAGE_CATEGORY_COLORS.media },
      { key: 'system', label: 'System', value: d.systemGB, color: STORAGE_CATEGORY_COLORS.system },
      { key: 'other', label: 'Other', value: d.otherGB, color: STORAGE_CATEGORY_COLORS.other },
    ],
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={kicker}
        title="Home"
        subtitle="Disk capacity, current load, and items to review"
      />

      <PageStateBoundary loading={!initialLoaded}>
        <div className="space-y-6">
          {/* Row 1: Headline KPI tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile
              label="FREE SPACE"
              value={drive ? formatBytes(drive.freeBytes, 0) : '—'}
              sublabel={drive ? `of ${formatBytes(drive.totalBytes, 0)}` : undefined}
              delta={cleanupOv ? `${cleanupOv.freeDeltaWeekGB} GB` : undefined}
              deltaTone="bad"
              deltaCaption="vs last week"
            />
            <StatTile
              label="RECLAIMABLE"
              value={cleanupOv ? formatBytes(cleanupOv.reclaimableBytes, 1) : '—'}
              sublabel="ready"
              delta={cleanupOv ? `+${cleanupOv.reclaimDeltaGB} GB` : undefined}
              deltaTone="good"
              deltaCaption="since last clean"
            />
            <StatTile
              label="DATA TODAY"
              value={bundle ? `${bundle.dailyBurnGB} GB` : '—'}
              sublabel={bundle?.planName || 'Network'}
              delta={bundle && bundle.capGB > 0 ? `${Math.round((bundle.usedGB / bundle.capGB) * 100)}% cap` : undefined}
              deltaTone="neutral"
              deltaCaption="of monthly bundle"
            />
            <StatTile
              label="BATTERY HEALTH"
              value={overview ? `${overview.batteryHealth}%` : '—'}
              sublabel={batteryWh ? `${batteryWh} Wh` : undefined}
              delta={overview ? `${overview.batteryCycles} cycles` : undefined}
              deltaTone="neutral"
              deltaCaption="charge history"
            />
          </div>

          {/* Row 2: Segmented storage chart + Live gauge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <Link
              to="/storage/breakdown"
              className="group lg:col-span-8 block rounded-[var(--radius-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
            >
              <Card interactive className="h-full flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <div className="font-mono-label flex items-center gap-1">
                      STORAGE · LAST 30 DAYS
                      <ChevronRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <div className="text-[15px] font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
                      {drive ? `${formatBytes(drive.usedBytes, 1)} used on ${drive.letter}` : '—'}
                      <span className="ml-2 text-xs font-normal text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                        View breakdown 
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                    {[
                      { label: 'Apps', color: STORAGE_CATEGORY_COLORS.apps },
                      { label: 'Media', color: STORAGE_CATEGORY_COLORS.media },
                      { label: 'System', color: STORAGE_CATEGORY_COLORS.system },
                      { label: 'Other', color: STORAGE_CATEGORY_COLORS.other },
                    ].map((item) => (
                      <span key={item.label} className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-[2px]" style={{ backgroundColor: item.color }} />
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
                {segmentData.length > 0 && <SegmentBars data={segmentData} height={184} blockRows={16} />}
              </Card>
            </Link>

            <Card className="lg:col-span-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">      
              </div>
              <div className="my-2 flex justify-center">
                <GaugeArc value={cpu} label="CPU LOAD" size={208} />
              </div>
              <div className="divide-y divide-[var(--border-hairline)] text-[13px]">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">RAM</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {ramUsedGB} / {ramTotalGB} GB ({ramPercent}%)
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">Disk {driveLetter}</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {diskActive}% · {diskReadMBs} MB/s
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">Network</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {netDownMbps} Mbps down
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Row 3: Largest folders + Needs attention */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <Card padding="none" className="lg:col-span-7 overflow-hidden flex flex-col">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
                <span className="font-mono-label">LARGEST FOLDERS</span>
                <button
                  type="button"
                  onClick={() => navigate('/storage/analyzer')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open analyzer <ArrowUpRight size={13} />
                </button>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-[13px] border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] h-9">
                      <th className="px-5 text-left font-mono-label">Folder</th>
                      <th className="px-3 text-right font-mono-label">Size</th>
                      <th className="px-3 text-right font-mono-label hidden sm:table-cell">30d growth</th>
                      <th className="px-5 text-right font-mono-label">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {folders.map((f) => {
                      const color = getFolderCategoryColor(f);
                      const growth = f.growth30d.length > 0 ? f.growth30d : [0];
                      const minGrowth = Math.min(...growth);
                      const growthRange = Math.max(...growth) - minGrowth;
                      const growthBars = growth.map((value, index) => {
                        const relativeGrowth = growthRange > 0
                          ? 1 + ((value - minGrowth) / growthRange) * 4
                          : 3;

                        return {
                          label: `Day ${index + 1}`,
                          total: relativeGrowth,
                          segments: [{ key: 'growth', label: 'Growth', value, color }],
                        };
                      });

                      return (
                        <tr
                          key={f.id}
                          style={{ height: 'var(--row-height)' }}
                          className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-surface-hover)] transition-colors"
                        >
                        <td className="px-5 min-w-0">
                          <div className="font-medium text-[var(--text-primary)] truncate">{f.name}</div>
                          <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{f.path}</div>
                        </td>
                        <td className="px-3 text-right font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {formatBytes(f.sizeBytes)}
                        </td>
                        <td className="px-3 text-right hidden sm:table-cell">
                          <div className="flex justify-end">
                            <SegmentBars
                              data={growthBars}
                              maxVal={5.5}
                              height={22}
                              blockRows={5}
                              dotCols={1}
                              animate={false}
                              compact
                              className="w-[76px]"
                            />
                          </div>
                        </td>
                        <td className="px-5 text-right">
                          <Button size="sm" variant="secondary" onClick={() => navigate('/storage/analyzer')}>
                            Review
                          </Button>
                        </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card padding="none" className="lg:col-span-5 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
                <span className="font-mono-label">NEEDS ATTENTION</span>
                <button
                  type="button"
                  onClick={() => {
                    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
                    toast.show('All alerts marked read');
                  }}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-[var(--border-hairline)] flex-1">
                {alerts.map((al) => (
                  <div key={al.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Pill tone={al.tone === 'critical' ? 'critical' : al.tone === 'warning' ? 'warning' : 'healthy'}>
                          {al.tone === 'critical' ? 'Action' : al.tone === 'warning' ? 'Warning' : 'OK'}
                        </Pill>
                        <span className="font-mono text-[10px] text-[var(--text-tertiary)]">{al.time}</span>
                      </div>
                      <div className="text-[13.5px] font-medium text-[var(--text-primary)]">{al.title}</div>
                      <p className="text-[12px] text-[var(--text-secondary)] leading-snug">{al.detail}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => navigate(al.actionPath)}>
                      {al.actionLabel}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Row 4: Quick actions strip */}
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-label px-2">QUICK ACTIONS</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                iconLeft={<ScanSearch size={14} />}
                onClick={() => navigate('/storage/drives/c')}
              >
                Scan {driveLetter}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                iconLeft={<Trash2 size={14} />}
                onClick={() => navigate('/storage/cleanup/junk')}
              >
                Clean junk
              </Button>
              <Button
                variant="secondary"
                size="sm"
                iconLeft={<Copy size={14} />}
                onClick={() => navigate('/storage/cleanup/duplicates')}
              >
                Find duplicates
              </Button>
              <Button
                variant="secondary"
                size="sm"
                iconLeft={<Power size={14} />}
                onClick={() => navigate('/system/firmware')}
              >
                Restart to firmware
              </Button>
            </div>
          </Card>
        </div>
      </PageStateBoundary>
    </div>
  );
}
