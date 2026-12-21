import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HardDrive, FolderOpen, ScanSearch, Trash2, Copy, FileArchive, RotateCcw, Code2, ChevronRight, ArrowUpRight } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Checkbox, ConfirmModal, GlassRange, Input, Pill, ProgressBar, SegmentedControl, Select } from '../../components/ui';
import { DataTable, KeyValueList, NavCard, StatTile, TreeTable, Treemap, TrendLineChart, UsageBar } from '../../components/data';
import { storageApi } from '../../api/storage';
import { formatBytes, formatNumber } from '../../lib/format';
import { toast } from '../../store/toasts';
import type {
  AnalyzedFileRow,
  DevCacheProject,
  DriveInfo,
  DuplicateGroup,
  FolderSummary,
  JunkCategory,
  RecycleItem,
  StorageCategoryBreakdown,
  StorageForecastMeta,
  StorageForecastPoint,
} from '../../types';

export function StorageLandingPage() {
  const [categories, setCategories] = useState<StorageCategoryBreakdown[]>([]);
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [cleanupOv, setCleanupOv] = useState<{
    reclaimableBytes: number;
    freeDeltaWeekGB: number;
    dailyGrowthShortGB: number;
  } | null>(null);
  const [forecastMeta, setForecastMeta] = useState<StorageForecastMeta | null>(null);

  useEffect(() => {
    storageApi.getStorageBreakdown().then(setCategories);
    storageApi.getDrives().then(setDrives);
    storageApi.getCleanupOverview().then(setCleanupOv);
    storageApi.getForecast().then((f) => setForecastMeta(f.meta));
  }, []);

  const totalUsed = categories.reduce((sum, c) => sum + c.bytes, 0);
  const primaryDrive = drives.find((d) => d.id === 'c') ?? drives[0];
  const totalCapacity = drives.reduce((sum, d) => sum + d.totalBytes, 0);

  return (
    <SectionLanding
      groupId="storage"
      subtitle="Inspect drives, visualize folder weight, clean safe junk, and forecast free space."
      cardLayout="list"
      hero={
        categories.length > 0 && primaryDrive ? (
          <Link
            to="/storage/breakdown"
            className="group block bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)] p-5 transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono-label flex items-center gap-1">
                WHAT'S USING YOUR STORAGE
                <ChevronRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </div>
              <span className="text-[11px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                View storage breakdown →
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-1.5">
              <span className="text-[clamp(20px,2.1vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
                {formatBytes(totalUsed)}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                used on {primaryDrive.letter} of {formatBytes(primaryDrive.totalBytes, 0)}
              </span>
            </div>
            <div className="mt-4">
              <UsageBar
                total={totalUsed}
                showLegend={false}
                formatValue={(v) => formatBytes(v)}
                segments={categories.map((c) => ({ label: c.name, value: c.bytes, color: c.colorVar }))}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-secondary)]">
              {categories.slice(0, 4).map((c) => (
                <span key={c.id} className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-[2px]" style={{ backgroundColor: c.colorVar }} />
                  {c.name}
                  <span className="font-mono text-[var(--text-primary)] tabular-nums">{formatBytes(c.bytes)}</span>
                </span>
              ))}
            </div>
          </Link>
        ) : undefined
      }
      stats={[
        { label: 'TOTAL CAPACITY', value: totalCapacity > 0 ? formatBytes(totalCapacity, 1) : '—', sublabel: drives.length > 0 ? `${drives.length} drives` : undefined },
        { label: primaryDrive ? `FREE ON ${primaryDrive.letter}` : 'FREE SPACE', value: primaryDrive ? formatBytes(primaryDrive.freeBytes, 0) : '—', delta: cleanupOv ? `${cleanupOv.freeDeltaWeekGB} GB` : undefined, deltaTone: 'bad', deltaCaption: 'vs last week' },
        { label: 'RECLAIMABLE', value: cleanupOv ? formatBytes(cleanupOv.reclaimableBytes, 1) : '—', delta: 'Safe', deltaTone: 'good', deltaCaption: 'junk + caches' },
        { label: 'FORECAST', value: forecastMeta ? `~${forecastMeta.weeksRemaining} wks` : '—', sublabel: primaryDrive ? `until ${primaryDrive.letter} full` : undefined, delta: cleanupOv ? `+${cleanupOv.dailyGrowthShortGB} GB/d` : undefined, deltaTone: 'neutral' },
      ]}
    />
  );
}

export function StorageBreakdownPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<StorageCategoryBreakdown[]>([]);
  const [topFolders, setTopFolders] = useState<FolderSummary[]>([]);
  const [drive, setDrive] = useState<DriveInfo | null>(null);
  const [oldUnusedBytes, setOldUnusedBytes] = useState(0);

  useEffect(() => {
    storageApi.getStorageBreakdown().then(setCategories);
    storageApi.getLargestFolders().then(setTopFolders);
    storageApi.getDrive('c').then(setDrive);
    storageApi.getCleanupOverview().then((ov) => setOldUnusedBytes(ov.oldUnusedBytes));
  }, []);

  const totalUsed = categories.reduce((sum, c) => sum + c.bytes, 0);
  const totalItems = categories.reduce((sum, c) => sum + c.itemCount, 0);
  const totalBytes = drive?.totalBytes ?? 0;
  const freeBytes = Math.max(0, totalBytes - totalUsed);
  const usedPercent = totalBytes > 0 ? (totalUsed / totalBytes) * 100 : 0;
  const freePercent = Math.max(0, 100 - usedPercent);
  const reclaimable = categories.filter((c) => c.reclaimable).reduce((sum, c) => sum + c.bytes, 0);
  const tempBytes = categories.find((c) => c.id === 'temp')?.bytes ?? 0;
  const recycleBytes = categories.find((c) => c.id === 'recycle')?.bytes ?? 0;
  const letter = drive?.letter ?? '—';

  const cleanupLinks = [
    { title: 'Temporary files', description: 'Windows temp, update cache, browser cache', bytes: tempBytes, to: '/storage/cleanup/junk', Icon: Trash2 },
    { title: 'Recycle Bin', description: 'Recoverable deleted files', bytes: recycleBytes, to: '/storage/cleanup/recycle', Icon: RotateCcw },
    { title: 'Old & unused', description: 'Files untouched for over 180 days', bytes: oldUnusedBytes, to: '/storage/cleanup/old', Icon: FileArchive },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={drive ? `STORAGE · ${letter}` : 'STORAGE'}
        title="Storage breakdown"
        subtitle={drive ? `What's occupying space on ${letter} — by file type, apps, temporary files, and Recycle Bin.` : 'Storage usage breakdown by category.'}
        actions={
          <>
            <Button variant="secondary" size="sm" iconLeft={<Trash2 size={13} />} onClick={() => navigate('/storage/cleanup/junk')}>
              Clean temp files
            </Button>
            <Button variant="primary" size="sm" iconLeft={<ScanSearch size={13} />} onClick={() => navigate('/storage/analyzer')}>
              Open analyzer
            </Button>
          </>
        }
      />
      <PageStateBoundary loading={!drive || categories.length === 0}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile
              label={drive ? `USED ON ${letter}` : 'USED'}
              value={formatBytes(totalUsed)}
              sublabel={totalBytes > 0 ? `of ${formatBytes(totalBytes, 0)}` : undefined}
              delta={`${usedPercent.toFixed(0)}% full`}
              deltaTone="bad"
              deltaCaption="low space"
            />
            <StatTile
              label="FREE SPACE"
              value={formatBytes(freeBytes, 0)}
              sublabel="available"
              delta={`${freePercent.toFixed(0)}% free`}
              deltaTone="neutral"
              deltaCaption="on system drive"
            />
            <StatTile
              label="RECLAIMABLE"
              value={formatBytes(reclaimable)}
              sublabel="temp + bin"
              delta="Safe to review"
              deltaTone="good"
              deltaCaption="temporary files + Recycle Bin"
            />
          </div>

          <Card className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="font-mono-label">USED SPACE BY CATEGORY</div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Largest first — select a category to inspect it or clean it up.
                </p>
              </div>
              <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                {formatNumber(totalItems)} items · {formatBytes(totalUsed)}
              </span>
            </div>
            <UsageBar
              total={totalUsed}
              showLegend={false}
              formatValue={(v) => formatBytes(v)}
              segments={categories.map((c) => ({ label: c.name, value: c.bytes, color: c.colorVar }))}
            />
            <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] -mx-5">
              {categories.map((c) => {
                const pct = totalUsed > 0 ? (c.bytes / totalUsed) * 100 : 0;
                return (
                  <Link
                    key={c.id}
                    to={c.to}
                    className="group flex flex-wrap items-center gap-3 sm:gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--bg-surface-hover)]"
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.colorVar }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold text-[var(--text-primary)]">{c.name}</span>
                        {c.reclaimable && <Pill tone="warning">Reclaimable</Pill>}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">{c.description}</p>
                      <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate mt-0.5">
                        {c.locations.join('  ·  ')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-medium tabular-nums text-[var(--text-primary)]">
                        {formatBytes(c.bytes)}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                        {pct.toFixed(1)}% · {formatNumber(c.itemCount)} items
                      </div>
                    </div>
                    <ChevronRight
                      size={15}
                      className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors shrink-0"
                    />
                  </Link>
                );
              })}
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <Card className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono-label">LARGEST FOLDERS</div>
                <Link
                  to="/storage/analyzer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Open analyzer <ArrowUpRight size={13} />
                </Link>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {topFolders.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{f.name}</div>
                      <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{f.path}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                        {formatBytes(f.sizeBytes)}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                        {formatNumber(f.itemCount)} items
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-5 space-y-3">
              <div className="font-mono-label">QUICK CLEANUP</div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {cleanupLinks.map((item) => (
                  <Link key={item.to} to={item.to} className="group flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                        <item.Icon size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--text-primary)] group-hover:underline">{item.title}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{item.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                        {formatBytes(item.bytes)}
                      </span>
                      <ChevronRight
                        size={14}
                        className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function DrivesOverviewPage() {
  const navigate = useNavigate();
  const [drives, setDrives] = useState<DriveInfo[]>([]);

  useEffect(() => {
    storageApi.getDrives().then(setDrives);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="STORAGE"
        title="Drives"
        subtitle="Health, throughput, and capacity across connected disks."
      />
      <PageStateBoundary>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {drives.map((d) => {
            const pct = Math.round((d.usedBytes / d.totalBytes) * 100);
            return (
              <Card key={d.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center">
                        <HardDrive size={18} />
                      </div>
                      <div>
                        <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                          {d.letter} {d.label}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-tertiary)]">
                          {d.bus} · {d.fileSystem}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Pill tone="neutral" hideDot>{d.type}</Pill>
                    <Pill tone={d.health}>{d.healthLabel}</Pill>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono tabular-nums">
                      <span className="text-[var(--text-primary)]">{formatBytes(d.usedBytes, 0)} used</span>
                      <span className="text-[var(--text-secondary)]">{formatBytes(d.freeBytes, 0)} free</span>
                    </div>
                    <ProgressBar value={pct} tone={pct > 80 ? 'warn' : 'default'} segmented />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-hairline)] text-xs">
                    <div>
                      <div className="text-[var(--text-tertiary)]">Temp</div>
                      <div className="font-mono tabular-nums">{d.temperatureC} °C</div>
                    </div>
                    <div>
                      <div className="text-[var(--text-tertiary)]">Last scan</div>
                      <div className="font-mono truncate">{d.lastScan}</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    iconLeft={<ScanSearch size={14} />}
                    onClick={() => navigate(`/storage/drives/${d.id}`)}
                  >
                    Scan
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    iconLeft={<FolderOpen size={14} />}
                    onClick={() => navigate('/files/explorer')}
                  >
                    Explorer
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function DriveDetailPage() {
  const { driveId = 'c' } = useParams();
  const [drive, setDrive] = useState<DriveInfo | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  useEffect(() => {
    storageApi.getDrive(driveId).then(setDrive);
  }, [driveId]);

  useEffect(() => {
    if (!scanning) return;
    const totalFiles = drive?.scanHistory[0]?.files ?? 0;
    const t = window.setInterval(() => {
      setScanProgress((p) => {
        if (p >= 100) {
          setScanning(false);
          toast.success(
            `Scan finished on ${drive?.letter ?? 'drive'}`,
            `${formatNumber(totalFiles)} files indexed.`,
          );
          return 0;
        }
        return p + 12;
      });
    }, 240);
    return () => window.clearInterval(t);
  }, [scanning, drive]);

  if (!drive) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`DRIVE ${drive.letter} · ${drive.bus}`}
        title={`${drive.letter} ${drive.label}`}
        subtitle={`${formatBytes(drive.freeBytes, 0)} free of ${formatBytes(drive.totalBytes, 0)} · ${drive.fileSystem}`}
        actions={
          <Button variant="primary" iconLeft={<ScanSearch size={14} />} onClick={() => { setScanProgress(8); setScanning(true); }}>
            Scan drive
          </Button>
        }
      />
      <PageStateBoundary>
        <div className="space-y-6">
          {scanning && (
            <Card className="space-y-2.5 border-[var(--border-strong)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono-label">SCANNING {drive.letter} · {scanProgress}%</span>
                <Button size="sm" variant="ghost" onClick={() => { setScanning(false); setScanProgress(0); }}>
                  Cancel
                </Button>
              </div>
              <ProgressBar value={scanProgress} segmented />
              <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-secondary)]">
                <span className="truncate">{drive.topFolders[0]?.path ?? `${drive.letter}\\`}</span>
                <span className="tabular-nums shrink-0 ml-4">
                  {Math.round(((drive.scanHistory[0]?.files ?? 0) * scanProgress) / 100).toLocaleString()} files
                </span>
              </div>
            </Card>
          )}

          <Card className="space-y-3">
            <div className="font-mono-label">USAGE BREAKDOWN</div>
            <UsageBar
              total={drive.totalBytes}
              formatValue={(v) => formatBytes(v, 1)}
              segments={drive.categories.map((c) => ({ label: c.name, value: c.bytes, color: c.colorVar }))}
            />
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-label">HEALTH & SMART</span>
                <Pill tone={drive.health}>{drive.healthLabel}</Pill>
              </div>
              <KeyValueList
                items={[
                  { key: 'Temperature', value: `${drive.temperatureC} °C`, mono: true },
                  { key: 'Power-on hours', value: `${formatNumber(drive.powerOnHours)} h`, mono: true },
                  { key: 'Wear level', value: `${drive.wearPercent}%`, mono: true },
                  { key: 'Data written', value: `${drive.tbwUsed} TB / ${drive.tbwRated} TB`, mono: true },
                  { key: 'Seq. read / write', value: `${drive.readSpeedMBs} / ${drive.writeSpeedMBs} MB/s`, mono: true },
                ]}
              />
            </Card>

            <Card className="lg:col-span-7 space-y-3">
              <div className="font-mono-label">SCAN HISTORY</div>
              <DataTable
                rows={drive.scanHistory}
                getRowId={(r) => r.date}
                columns={[
                  { id: 'date', header: 'Timestamp', cell: (r) => <span className="font-mono text-xs">{r.date}</span> },
                  { id: 'files', header: 'Files', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatNumber(r.files)}</span> },
                  { id: 'used', header: 'Used', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatBytes(r.usedBytes, 0)}</span> },
                  { id: 'dur', header: 'Duration', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.durationSec}s</span> },
                ]}
              />
            </Card>
          </div>

          <div className="space-y-3">
            <div className="font-mono-label">TOP FOLDERS</div>
            <DataTable
              rows={drive.topFolders}
              getRowId={(r) => r.id}
              columns={[
                { id: 'name', header: 'Folder', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="font-mono text-[11px] text-[var(--text-tertiary)]">{r.path}</div></div> },
                { id: 'size', header: 'Size', align: 'right', sortValue: (r) => r.sizeBytes, cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
                { id: 'items', header: 'Items', align: 'right', sortValue: (r) => r.itemCount, cell: (r) => <span className="font-mono text-xs">{formatNumber(r.itemCount)}</span> },
              ]}
            />
          </div>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function AnalyzerPage() {
  const [view, setView] = useState<'tree' | 'treemap' | 'top'>('treemap');
  const [tree, setTree] = useState<FolderSummary | null>(null);
  const [files, setFiles] = useState<AnalyzedFileRow[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [ageFilter, setAgeFilter] = useState<'all' | '90' | '180' | '365'>('all');
  const [minSizeMB, setMinSizeMB] = useState<number>(0);
  const [selectedFolder, setSelectedFolder] = useState<FolderSummary | null>(null);
  const [selectedFile, setSelectedFile] = useState<AnalyzedFileRow | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    storageApi.getFolderTree().then((t) => { setTree(t); setSelectedFolder(t); });
    storageApi.getTopFiles().then(setFiles);
  }, []);

  const filteredFiles = useMemo(() => {
    return files.filter((f) => {
      if (typeFilter !== 'All' && f.type !== typeFilter) return false;
      if (ageFilter !== 'all' && f.modifiedDaysAgo < Number(ageFilter)) return false;
      if (minSizeMB > 0 && f.sizeBytes < minSizeMB * 1000 * 1000) return false;
      return true;
    });
  }, [files, typeFilter, ageFilter, minSizeMB]);

  const checkedList = useMemo(
    () => files.filter((f) => checkedIds[f.id]),
    [files, checkedIds],
  );
  const checkedBytes = checkedList.reduce((sum, f) => sum + f.sizeBytes, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={files.length > 0 ? `STORAGE · ${formatNumber(files.length)} INDEXED FILES` : 'STORAGE'}
        title="Analyzer"
        subtitle="Explore space consumption via folder tree, squarified treemap, or virtualized top files."
        actions={
          <SegmentedControl
            value={view}
            onChange={setView}
            options={[
              { value: 'tree', label: 'Tree' },
              { value: 'treemap', label: 'Treemap' },
              { value: 'top', label: 'Top files' },
            ]}
          />
        }
      />
      <PageStateBoundary loading={!tree}>
        <div className="space-y-4">
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
              <Input key={tree?.path ?? 'root'} defaultValue={tree?.path ?? ''} mono className="flex-1 max-w-sm" />
              <Button variant="secondary" size="sm" onClick={() => toast.show('Folder picker (simulated)')}>
                Browse
              </Button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="All">All types</option>
                <option value="Video">Video</option>
                <option value="Archive">Archive</option>
                <option value="Installer">Installer</option>
                <option value="Document">Document</option>
              </Select>
              <Select value={ageFilter} onChange={(e) => setAgeFilter(e.target.value as typeof ageFilter)}>
                <option value="all">Any age</option>
                <option value="90">&gt; 90 days</option>
                <option value="180">&gt; 180 days</option>
                <option value="365">&gt; 1 year</option>
              </Select>
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] px-2">
                <span className="font-mono whitespace-nowrap">≥ {minSizeMB} MB</span>
                <GlassRange
                  min={0}
                  max={1000}
                  step={50}
                  value={minSizeMB}
                  onChange={setMinSizeMB}
                  className="w-20"
                  aria-label="Minimum file size in megabytes"
                />
              </label>
            </div>
          </Card>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="xl:col-span-9 min-w-0 space-y-3">
              {view === 'tree' && tree && (
                <TreeTable root={tree} onSelect={(n) => { setSelectedFolder(n); setSelectedFile(null); }} selectedId={selectedFolder?.id} />
              )}
              {view === 'treemap' && tree && (
                <Card>
                  <Treemap root={tree} onSelect={(n) => { setSelectedFolder(n); setSelectedFile(null); }} />
                </Card>
              )}
              {view === 'top' && (
                <>
                  {checkedList.length > 0 && (
                    <Card padding="sm" className="sticky top-[92px] z-10 flex flex-wrap items-center justify-between gap-2 border-[var(--border-strong)]">
                      <span className="font-mono text-xs tabular-nums">
                        {checkedList.length} selected · {formatBytes(checkedBytes)}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setCheckedIds({})}>Clear</Button>
                        <Button size="sm" variant="secondary" onClick={() => toast.show('Copied paths', `${checkedList.length} file paths copied.`)}>Copy path</Button>
                        <Button size="sm" variant="danger" iconLeft={<Trash2 size={13} />} onClick={() => setConfirmOpen(true)}>Move to Recycle Bin</Button>
                      </div>
                    </Card>
                  )}
                  <DataTable
                    virtualized
                    height={480}
                    rows={filteredFiles}
                    getRowId={(r) => r.id}
                    selectedId={selectedFile?.id}
                    onRowClick={(r) => { setSelectedFile(r); setSelectedFolder(null); }}
                    columns={[
                      {
                        id: 'sel',
                        header: '',
                        width: '36px',
                        cell: (r) => (
                          <Checkbox
                            checked={!!checkedIds[r.id]}
                            label={`Select ${r.name}`}
                            onChange={(v) => setCheckedIds((prev) => ({ ...prev, [r.id]: v }))}
                          />
                        ),
                      },
                      { id: 'name', header: 'Name', width: '1.5fr', sortValue: (r) => r.name, cell: (r) => <span className="font-medium">{r.name}</span> },
                      { id: 'path', header: 'Path', width: '1.7fr', cell: (r) => <span className="font-mono text-[11px] text-[var(--text-tertiary)]">{r.path}</span> },
                      { id: 'type', header: 'Type', width: '92px', sortValue: (r) => r.type, cell: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.type}</span> },
                      { id: 'size', header: 'Size', width: '96px', align: 'right', sortValue: (r) => r.sizeBytes, cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
                      { id: 'mod', header: 'Modified', width: '104px', align: 'right', sortValue: (r) => r.modified, cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.modified}</span> },
                    ]}
                  />
                </>
              )}
            </div>

            <Card className="xl:col-span-3 space-y-4">
              <div className="font-mono-label">INSPECTOR</div>
              {selectedFile ? (
                <>
                  <div>
                    <div className="text-[14px] font-semibold break-all">{selectedFile.name}</div>
                    <div className="font-mono text-[11px] text-[var(--text-tertiary)] break-all mt-1">{selectedFile.path}</div>
                  </div>
                  <KeyValueList
                    items={[
                      { key: 'Size', value: formatBytes(selectedFile.sizeBytes), mono: true },
                      { key: 'Type', value: selectedFile.type },
                      { key: 'Modified', value: selectedFile.modified, mono: true },
                      { key: 'Locked by', value: selectedFile.lockedBy ?? 'None' },
                    ]}
                  />
                  <div className="space-y-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      iconLeft={<Copy size={13} />}
                      onClick={() => toast.show('SHA-256 copied', selectedFile.sha256.slice(0, 24) + '…')}
                    >
                      Compute SHA-256
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="w-full"
                      onClick={() => toast.show('Process handle check', selectedFile.lockedBy ? `Locked by ${selectedFile.lockedBy}` : 'No active process is locking this file.')}
                    >
                      What is using this file?
                    </Button>
                  </div>
                </>
              ) : selectedFolder ? (
                <>
                  <div>
                    <div className="text-[14px] font-semibold">{selectedFolder.name}</div>
                    <div className="font-mono text-[11px] text-[var(--text-tertiary)] break-all mt-1">{selectedFolder.path}</div>
                  </div>
                  <KeyValueList
                    items={[
                      { key: 'Size', value: formatBytes(selectedFolder.sizeBytes), mono: true },
                      { key: 'Items', value: formatNumber(selectedFolder.itemCount), mono: true },
                      { key: 'Share', value: `${selectedFolder.percentOfParent}%`, mono: true },
                      { key: 'Modified', value: selectedFolder.modified, mono: true },
                    ]}
                  />
                </>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">Select a folder or file to inspect details.</p>
              )}
            </Card>
          </div>
        </div>
      </PageStateBoundary>
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          const count = checkedList.length || 1;
          const bytes = checkedList.length > 0 ? checkedBytes : (selectedFile?.sizeBytes ?? 0);
          setCheckedIds({});
          toast.success('Moved to Recycle Bin', `${count} item(s) · ${formatBytes(bytes)} (simulated).`);
        }}
        title={checkedList.length > 1 ? `Move ${checkedList.length} files to Recycle Bin?` : 'Move selected file to Recycle Bin?'}
        body="This action uses your configured safe deletion mode."
        summary={
          checkedList.length > 0
            ? `${checkedList.length} files · ${formatBytes(checkedBytes)}`
            : selectedFile
              ? `${selectedFile.name} · ${formatBytes(selectedFile.sizeBytes)}`
              : '1 file selected'
        }
        confirmLabel="Move to Recycle Bin"
        destructive
        deleteHint="recycle"
      />
    </div>
  );
}

export function CleanupLandingPage() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ov, setOv] = useState<{
    reclaimableBytes: number;
    candidateFiles: number;
    safeQuickCleanBytes: number;
    safeQuickCleanFiles: number;
    oldUnusedBytes: number;
    largeFilesCount: number;
    segments: { label: string; value: number; color: string }[];
  } | null>(null);
  const [junkBytes, setJunkBytes] = useState(0);
  const [dupBytes, setDupBytes] = useState(0);
  const [devBytes, setDevBytes] = useState(0);
  const [recycleBytes, setRecycleBytes] = useState(0);

  useEffect(() => {
    storageApi.getCleanupOverview().then(setOv);
    storageApi.getJunkCategories().then((c) => setJunkBytes(c.reduce((s, x) => s + x.sizeBytes, 0)));
    storageApi.getDuplicateGroups().then((g) => setDupBytes(g.reduce((s, x) => s + x.wastedBytes, 0)));
    storageApi.getDevCaches().then((d) => setDevBytes(d.reduce((s, x) => s + x.sizeBytes, 0)));
    storageApi.getRecycleItems().then((r) => setRecycleBytes(r.reduce((s, x) => s + x.sizeBytes, 0)));
  }, []);

  const safeLabel = ov ? formatBytes(ov.safeQuickCleanBytes, 1) : '—';

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="STORAGE"
        title="Cleanup"
        subtitle="Safe reclaimable space across junk, duplicates, old media, and developer caches."
        actions={
          <Button variant="primary" disabled={!ov} iconLeft={<Trash2 size={14} />} onClick={() => setConfirmOpen(true)}>
            Clean selected ({safeLabel})
          </Button>
        }
      />
      <PageStateBoundary loading={!ov}>
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="font-mono-label">RECLAIMABLE SPACE</div>
                <div className="text-[36px] font-medium tracking-[-0.03em] tabular-nums">
                  {ov ? formatBytes(ov.reclaimableBytes, 1) : '—'}
                </div>
              </div>
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {ov ? `${formatNumber(ov.candidateFiles)} candidate files` : ''}
              </span>
            </div>
            {ov && (
              <UsageBar
                total={ov.reclaimableBytes}
                formatValue={(v) => formatBytes(v, 1)}
                segments={ov.segments}
              />
            )}
          </Card>

          <div className="flex flex-col gap-3">
            <NavCard icon={<Trash2 size={18} />} title="Junk categories" description="Windows temp, update cache, browsers, thumbnails" summary={formatBytes(junkBytes, 1)} to="/storage/cleanup/junk" />
            <NavCard icon={<Copy size={18} />} title="Duplicates" description="Exact SHA-256 matches across drives" summary={formatBytes(dupBytes, 1)} to="/storage/cleanup/duplicates" />
            <NavCard icon={<FileArchive size={18} />} title="Large files" description="Files exceeding 500 MB sorted by size" summary={ov ? `${ov.largeFilesCount} files` : '—'} to="/storage/cleanup/large" />
            <NavCard icon={<RotateCcw size={18} />} title="Old & unused" description="Items untouched for over 180 days" summary={ov ? formatBytes(ov.oldUnusedBytes, 1) : '—'} to="/storage/cleanup/old" />
            <NavCard icon={<Code2 size={18} />} title="Developer caches" description="node_modules, target, .venv, Docker buildkit" summary={formatBytes(devBytes, 1)} to="/storage/cleanup/dev" />
            <NavCard icon={<Trash2 size={18} />} title="Recycle Bin" description="Review recoverable deleted files" summary={formatBytes(recycleBytes, 1)} to="/storage/cleanup/recycle" />
          </div>
        </div>
      </PageStateBoundary>
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => toast.success(`Freed ${safeLabel}`, 'Safe junk categories cleaned (simulated).')}
        title="Clean selected categories?"
        body="Only categories marked Safe are included in this quick cleanup."
        summary={ov ? `${formatNumber(ov.safeQuickCleanFiles)} files · ${safeLabel}` : safeLabel}
        confirmLabel={`Clean ${safeLabel}`}
        deleteHint="recycle"
      />
    </div>
  );
}

export function JunkPage() {
  const [cats, setCats] = useState<JunkCategory[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    storageApi.getJunkCategories().then(setCats);
  }, []);

  const selectedBytes = cats.filter((c) => c.selected).reduce((a, b) => a + b.sizeBytes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="CLEANUP"
        title="Junk categories"
        subtitle="Select temporary artifacts to remove safely."
        actions={
          <Button variant="primary" disabled={selectedBytes === 0} onClick={() => setConfirmOpen(true)}>
            Clean {formatBytes(selectedBytes)}
          </Button>
        }
      />
      <PageStateBoundary>
        <div className="space-y-3">
          {cats.map((c) => (
            <Card key={c.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <Checkbox
                  checked={c.selected}
                  onChange={(next) => setCats((prev) => prev.map((x) => (x.id === c.id ? { ...x, selected: next } : x)))}
                  label={`Select ${c.name}`}
                  className="mt-1"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link to={`/storage/cleanup/junk/${c.id}`} className="text-[14px] font-semibold hover:underline">
                      {c.name}
                    </Link>
                    <Pill tone={c.risk === 'Safe' ? 'healthy' : 'warning'}>{c.risk}</Pill>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{c.description}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-sm font-medium tabular-nums">{formatBytes(c.sizeBytes)}</div>
                <div className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                  {formatNumber(c.fileCount)} files
                </div>
              </div>
            </Card>
          ))}
        </div>
      </PageStateBoundary>
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => toast.success(`Freed ${formatBytes(selectedBytes)}`, 'Selected junk cleaned.')}
        title="Clean selected junk?"
        body="Removes only cached temporary files; logins and personal documents stay untouched."
        summary={`${formatBytes(selectedBytes)} across ${cats.filter((c) => c.selected).length} categories`}
        confirmLabel={`Clean ${formatBytes(selectedBytes)}`}
        deleteHint="recycle"
      />
    </div>
  );
}

export function JunkDetailPage() {
  const { ruleId = 'win-temp' } = useParams();
  const [cat, setCat] = useState<JunkCategory | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    storageApi.getJunkCategory(ruleId).then(setCat);
  }, [ruleId]);

  if (!cat) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="JUNK CATEGORY"
        title={cat.name}
        subtitle={cat.description}
        actions={
          <Button variant="primary" onClick={() => setConfirmOpen(true)}>
            Clean {formatBytes(cat.sizeBytes)}
          </Button>
        }
      />
      <DataTable
        rows={cat.files}
        getRowId={(r) => r.id}
        columns={[
          { id: 'path', header: 'File path', cell: (r) => <span className="font-mono text-xs">{r.path}</span> },
          { id: 'mod', header: 'Modified', align: 'right', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.modified}</span> },
          { id: 'size', header: 'Size', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
        ]}
      />
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => toast.success(`Freed ${formatBytes(cat.sizeBytes)}`, cat.name)}
        title={`Clean ${cat.name}?`}
        body="Moves listed temporary artifacts out of the cache directory."
        summary={`${formatNumber(cat.fileCount)} files · ${formatBytes(cat.sizeBytes)}`}
        confirmLabel={`Clean ${formatBytes(cat.sizeBytes)}`}
        deleteHint="recycle"
      />
    </div>
  );
}

export function DuplicatesPage() {
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);

  useEffect(() => {
    storageApi.getDuplicateGroups().then(setGroups);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="CLEANUP" title="Duplicates" subtitle="Identical files grouped by SHA-256 content hash." />
      <PageStateBoundary>
        <DataTable
          rows={groups}
          getRowId={(r) => r.id}
          columns={[
            {
              id: 'name',
              header: 'File',
              cell: (r) => (
                <div>
                  <Link to={`/storage/cleanup/duplicates/${r.id}`} className="font-medium hover:underline">
                    {r.name}
                  </Link>
                  <div className="font-mono text-[10px] text-[var(--text-tertiary)]">{r.sha256.slice(0, 20)}…</div>
                </div>
              ),
            },
            { id: 'copies', header: 'Copies', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.copies.length}</span> },
            { id: 'wasted', header: 'Wasted', align: 'right', sortValue: (r) => r.wastedBytes, cell: (r) => <span className="font-mono text-xs font-medium">{formatBytes(r.wastedBytes)}</span> },
            { id: 'open', header: '', align: 'right', cell: (r) => <Link to={`/storage/cleanup/duplicates/${r.id}`} className="text-xs font-medium hover:underline">Review</Link> },
          ]}
        />
      </PageStateBoundary>
    </div>
  );
}

export function DuplicateDetailPage() {
  const { groupId = 'dup-1' } = useParams();
  const [group, setGroup] = useState<DuplicateGroup | null>(null);

  useEffect(() => {
    storageApi.getDuplicateGroup(groupId).then(setGroup);
  }, [groupId]);

  if (!group) return null;

  const autoSelect = (mode: 'newest' | 'oldest' | 'shortest') => {
    const copies = [...group.copies];
    let keepId = copies[0].id;
    if (mode === 'newest') keepId = copies.sort((a, b) => b.modified.localeCompare(a.modified))[0].id;
    else if (mode === 'oldest') keepId = copies.sort((a, b) => a.modified.localeCompare(b.modified))[0].id;
    else keepId = copies.sort((a, b) => a.path.length - b.path.length)[0].id;
    setGroup({ ...group, copies: group.copies.map((c) => ({ ...c, keep: c.id === keepId })) });
    toast.show(`Auto-selected: keep ${mode}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="DUPLICATE GROUP"
        title={group.name}
        subtitle={`SHA-256 ${group.sha256.slice(0, 24)}… · At least one copy is always kept.`}
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => autoSelect('newest')}>Keep newest</Button>
            <Button size="sm" variant="secondary" onClick={() => autoSelect('shortest')}>Keep shortest path</Button>
            <Button size="sm" variant="danger" onClick={() => toast.success('Removed extra copies', `Freed ${formatBytes(group.wastedBytes)}`)}>
              Remove unselected
            </Button>
          </div>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {group.copies.map((c) => {
          const keptCount = group.copies.filter((x) => x.keep).length;
          return (
            <Card key={c.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <Pill tone={c.keep ? 'healthy' : 'warning'}>{c.keep ? 'Keep' : 'Remove'}</Pill>
                <span className="font-mono text-xs text-[var(--text-secondary)]">{c.drive}</span>
              </div>
              <div className="font-mono text-xs break-all text-[var(--text-primary)]">{c.path}</div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)]">
                <span className="font-mono">{c.modified}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (c.keep && keptCount <= 1) {
                      toast.warning('Cannot remove last copy', 'At least one copy must remain kept.');
                      return;
                    }
                    setGroup({ ...group, copies: group.copies.map((x) => (x.id === c.id ? { ...x, keep: !x.keep } : x)) });
                  }}
                >
                  {c.keep ? 'Mark remove' : 'Keep copy'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function LargeOrOldFilesPage({ mode }: { mode: 'large' | 'old' }) {
  const [files, setFiles] = useState<AnalyzedFileRow[]>([]);

  useEffect(() => {
    storageApi.getTopFiles().then((list) => {
      const filtered = mode === 'large'
        ? list.filter((f) => f.sizeBytes > 400 * 1000 * 1000).slice(0, 60)
        : list.filter((f) => f.modifiedDaysAgo > 180).slice(0, 60);
      setFiles(filtered);
    });
  }, [mode]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="CLEANUP"
        title={mode === 'large' ? 'Large files' : 'Old & unused files'}
        subtitle={mode === 'large' ? 'Files exceeding 400 MB across indexed drives.' : 'Files untouched for more than 180 days.'}
      />
      <PageStateBoundary>
        <DataTable
          rows={files}
          getRowId={(r) => r.id}
          columns={[
            { id: 'name', header: 'Name', sortValue: (r) => r.name, cell: (r) => <div><div className="font-medium">{r.name}</div><div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate max-w-md">{r.path}</div></div> },
            { id: 'type', header: 'Type', cell: (r) => r.type },
            { id: 'age', header: 'Age', align: 'right', sortValue: (r) => r.modifiedDaysAgo, cell: (r) => <span className="font-mono text-xs">{r.modifiedDaysAgo}d</span> },
            { id: 'size', header: 'Size', align: 'right', sortValue: (r) => r.sizeBytes, cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
          ]}
        />
      </PageStateBoundary>
    </div>
  );
}

export function DevCachesPage() {
  const [items, setItems] = useState<DevCacheProject[]>([]);

  useEffect(() => {
    storageApi.getDevCaches().then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="CLEANUP"
        title="Developer caches"
        subtitle="Rebuildable artifacts from Cargo, Node, Python, Gradle, and Docker."
      />
      <PageStateBoundary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((p) => (
            <Card key={p.id} className="flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold truncate">{p.name}</span>
                  <Pill tone="neutral" hideDot>{p.kind}</Pill>
                </div>
                <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{p.path}</div>
                <div className="text-xs text-[var(--text-secondary)]">Last modified {p.lastModified}</div>
              </div>
              <div className="text-right space-y-2 shrink-0">
                <div className="font-mono text-sm font-medium tabular-nums">{p.cleaned ? '0 B' : formatBytes(p.sizeBytes)}</div>
                <Button
                  size="sm"
                  variant={p.cleaned ? 'ghost' : 'secondary'}
                  disabled={p.cleaned}
                  onClick={() => {
                    setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, cleaned: true } : x)));
                    toast.success(`Cleaned ${p.kind}`, `Freed ${formatBytes(p.sizeBytes)}`);
                  }}
                >
                  {p.cleaned ? 'Cleaned' : 'Clean'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function RecycleBinPage() {
  const [items, setItems] = useState<RecycleItem[]>([]);

  useEffect(() => {
    storageApi.getRecycleItems().then(setItems);
  }, []);

  const total = items.reduce((a, b) => a + b.sizeBytes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="CLEANUP"
        title="Recycle Bin"
        subtitle={`${items.length} recoverable items · ${formatBytes(total)}`}
        actions={
          <Button
            variant="danger"
            disabled={items.length === 0}
            onClick={() => {
              setItems([]);
              toast.success('Recycle Bin emptied', `Freed ${formatBytes(total)} permanently.`);
            }}
          >
            Empty Recycle Bin
          </Button>
        }
      />
      <PageStateBoundary empty={items.length === 0} emptyTitle="Recycle Bin is empty" emptyDescription="Deleted items moved safely to the Recycle Bin appear here.">
        <DataTable
          rows={items}
          getRowId={(r) => r.id}
          columns={[
            { id: 'name', header: 'Item', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="font-mono text-[11px] text-[var(--text-tertiary)]">{r.originalPath}</div></div> },
            { id: 'del', header: 'Deleted', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.deletedAt}</span> },
            { id: 'size', header: 'Size', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
            {
              id: 'actions',
              header: 'Actions',
              align: 'right',
              cell: (r) => (
                <div className="inline-flex items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => { setItems((p) => p.filter((x) => x.id !== r.id)); toast.success('Restored', r.name); }}>Restore</Button>
                  <Button size="sm" variant="danger" onClick={() => { setItems((p) => p.filter((x) => x.id !== r.id)); toast.warning('Deleted permanently', r.name); }}>Delete</Button>
                </div>
              ),
            },
          ]}
        />
      </PageStateBoundary>
    </div>
  );
}

export function ForecastPage() {
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [forecast, setForecast] = useState<{ points: StorageForecastPoint[]; meta: StorageForecastMeta } | null>(null);
  const [drive, setDrive] = useState<DriveInfo | null>(null);

  useEffect(() => {
    storageApi.getLargestFolders().then(setFolders);
    storageApi.getForecast().then((res) => {
      setForecast(res);
      storageApi.getDrive(res.meta.driveId).then(setDrive);
    });
  }, []);

  const limitGB = drive ? Math.round(drive.totalBytes / 1000 / 1000 / 1000) : 0;
  const freePct = drive && drive.totalBytes > 0 ? Math.round((drive.freeBytes / drive.totalBytes) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader kicker="STORAGE" title="Growth & forecast" subtitle="Projected capacity trajectory based on the past 30 days of writes." />
      <PageStateBoundary loading={!forecast || !drive}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatTile
              label="PROJECTED FULL"
              value={forecast ? `~${forecast.meta.weeksRemaining} wks` : '—'}
              sublabel={forecast?.meta.projectedFullDate}
              delta={forecast ? `+${forecast.meta.dailyGrowthGB} GB/d` : undefined}
              deltaTone="bad"
              deltaCaption="recent rate"
            />
            <StatTile
              label="FREE NOW"
              value={drive ? formatBytes(drive.freeBytes, 0) : '—'}
              sublabel={drive ? `${freePct}% free` : undefined}
            />
            <StatTile
              label="IF CLEANED"
              value={forecast ? `+${forecast.meta.scenarioExtraWeeks} wks` : '—'}
              sublabel="runway gained"
              delta={forecast ? `+${forecast.meta.reclaimableTargetGB} GB` : undefined}
              deltaTone="good"
              deltaCaption="reclaimable"
            />
          </div>
          {forecast && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-label">USED SPACE & PROJECTION ({drive?.letter ?? '—'})</span>
                <span className="font-mono-label">Full in about {forecast.meta.weeksRemaining} weeks</span>
              </div>
              <TrendLineChart data={forecast.points} limitValue={limitGB} limitLabel={`${limitGB} GB limit`} unit="GB" height={200} />
            </Card>
          )}
          <div className="space-y-3">
            <div className="font-mono-label">FASTEST-GROWING FOLDERS</div>
            <DataTable
              rows={folders}
              getRowId={(r) => r.id}
              columns={[
                { id: 'name', header: 'Folder', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="font-mono text-[11px] text-[var(--text-tertiary)]">{r.path}</div></div> },
                { id: 'size', header: 'Current', align: 'right', cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
                { id: 'rate', header: '30d delta', align: 'right', cell: (r) => <span className="font-mono text-xs text-[var(--status-warn)]">+{(r.growth30d[r.growth30d.length - 1] - r.growth30d[0]).toFixed(1)} GB</span> },
              ]}
            />
          </div>
        </div>
      </PageStateBoundary>
    </div>
  );
}
