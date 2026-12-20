import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Power,
  AlertTriangle,
  Copy,
  Download,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  MemoryStick,
  HardDrive,
  BatteryFull,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, ConfirmModal, Pill } from '../../components/ui';
import { DataTable, GaugeArc, KeyValueList, SegmentBars, StatTile, TrendLineChart, UsageBar } from '../../components/data';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { sysinfoApi } from '../../api/sysinfo';
import { perfApi } from '../../api/perf';
import { useTickerStore } from '../../store/ticker';
import { toast } from '../../store/toasts';
import { formatMB } from '../../lib/format';
import type {
  BatteryCyclePoint,
  BatteryInfo,
  BiosSettingItem,
  BiosVendorKey,
  DisplayDevice,
  DriveInfo,
  HardwareLogEvent,
  MemorySlotInfo,
  ProcessItem,
  SystemOverview,
  UpgradeItem,
  Win11CheckItem,
} from '../../types';

export function SystemLandingPage() {
  const [overview, setOverview] = useState<SystemOverview | null>(null);

  useEffect(() => {
    sysinfoApi.getOverview().then(setOverview);
  }, []);

  return (
    <SectionLanding
      groupId="system"
      cardLayout="list"
      subtitle="Hardware specifications, UEFI/BIOS tools, SMART diagnostics, and upgrade headroom."
      hero={
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label">MY PC</div>
            {overview ? (
              <>
                <div className="text-[20px] font-semibold mt-1">
                  {overview.deviceName} · {overview.model}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {overview.os} (Build {overview.build}) · Uptime {overview.uptime}
                </div>
              </>
            ) : (
              <div className="text-sm text-[var(--text-tertiary)] mt-1">Loading hardware summary…</div>
            )}
          </div>
          <Pill tone="healthy">All hardware nominal</Pill>
        </Card>
      }
      stats={
        overview
          ? [
              { label: 'BATTERY', value: `${overview.batteryHealth}%`, sublabel: `${overview.batteryCycles} cycles` },
              { label: 'SSD WEAR', value: `${overview.ssdWear}%`, sublabel: `${overview.ssdTbwWritten} TB written` },
              { label: 'MEMORY', value: `${overview.memoryInstalledGB} GB`, sublabel: overview.memoryShort },
              { label: 'TEMPS', value: `${overview.tempsC} °C`, delta: overview.tempsStatus, deltaTone: 'good' },
            ]
          : [
              { label: 'BATTERY', value: '—' },
              { label: 'SSD WEAR', value: '—' },
              { label: 'MEMORY', value: '—' },
              { label: 'TEMPS', value: '—' },
            ]
      }
    />
  );
}

export function SystemOverviewPage() {
  const [overview, setOverview] = useState<SystemOverview | null>(null);

  useEffect(() => {
    sysinfoApi.getOverview().then(setOverview);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SYSTEM REPORT"
        title="My PC"
        subtitle={overview ? `Exportable specification sheet for ${overview.deviceName}.` : 'Exportable specification sheet.'}
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" iconLeft={<Copy size={13} />} onClick={() => toast.success('Copied spec sheet')}>Copy</Button>
            <Button size="sm" variant="secondary" iconLeft={<Download size={13} />} onClick={() => toast.success('Exported PDF report')}>Export PDF</Button>
            <Button size="sm" variant="secondary" onClick={() => toast.success('Exported TXT report')}>Export TXT</Button>
          </div>
        }
      />
      <PageStateBoundary>
        {!overview ? (
          <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">Loading specifications…</Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <div className="font-mono-label">SYSTEM & OS</div>
              <KeyValueList items={[{ key: 'Device name', value: overview.deviceName, mono: true }, { key: 'Model', value: overview.model }, { key: 'OS', value: overview.os }, { key: 'Build', value: overview.build, mono: true }]} />
            </Card>
            <Card className="space-y-3">
              <div className="font-mono-label">PROCESSOR & MEMORY</div>
              <KeyValueList items={[{ key: 'CPU', value: overview.cpu }, { key: 'Cores / Threads', value: overview.cpuCoresLabel, mono: true }, { key: 'Installed RAM', value: overview.memory, mono: true }, { key: 'Max supported', value: `${overview.memoryMaxGB} GB`, mono: true }]} />
            </Card>
            <Card className="space-y-3">
              <div className="font-mono-label">GRAPHICS & DISPLAY</div>
              <KeyValueList items={[{ key: 'GPU', value: overview.gpu }, { key: 'Driver', value: overview.gpuDriver, mono: true }, { key: 'Primary panel', value: overview.primaryPanel, mono: true }]} />
            </Card>
            <Card className="space-y-3">
              <div className="font-mono-label">FIRMWARE & SECURITY</div>
              <KeyValueList items={[{ key: 'BIOS version', value: overview.biosVersion, mono: true }, { key: 'Boot mode', value: overview.bootMode, mono: true }, { key: 'Secure Boot', value: overview.secureBoot }, { key: 'TPM', value: overview.tpmVersion, mono: true }]} />
            </Card>
          </div>
        )}
      </PageStateBoundary>
    </div>
  );
}

export function FirmwarePage() {
  const [confirmMode, setConfirmMode] = useState<'bios' | 'boot' | null>(null);
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [biosSettings, setBiosSettings] = useState<BiosSettingItem[]>([]);
  const [vendorKeys, setVendorKeys] = useState<BiosVendorKey[]>([]);

  useEffect(() => {
    Promise.all([
      sysinfoApi.getOverview(),
      sysinfoApi.getBiosSettings(),
      sysinfoApi.getBiosVendorKeys(),
    ]).then(([ov, settings, keys]) => {
      setOverview(ov);
      setBiosSettings(settings);
      setVendorKeys(keys);
    });
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="BIOS & firmware" subtitle="Platform firmware status, key shortcuts, and safe reboot actions." />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-6 space-y-3">
          <div className="font-mono-label">FIRMWARE DETAILS</div>
          {overview ? (
            <KeyValueList
            items={[
              { key: 'Vendor', value: overview.biosVendor },
              { key: 'Version', value: overview.biosVersion, mono: true },
              { key: 'Release date', value: overview.biosReleaseDate, mono: true },
              { key: 'SMBIOS', value: overview.smbiosVersion, mono: true },
              { key: 'Boot mode', value: overview.bootMode, mono: true },
              { key: 'Secure Boot', value: overview.secureBoot },
              { key: 'TPM version', value: overview.tpmVersion, mono: true },
              { key: 'Virtualization (VT-x)', value: overview.vtX },
            ]}
          />
          ) : (
            <div className="py-8 text-center text-xs text-[var(--text-tertiary)]">Loading firmware details…</div>
          )}
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <div className="font-mono-label">RESTART TO FIRMWARE</div>
          <p className="text-[13px] text-[var(--text-secondary)]">
            Queues a one-time UEFI boot flag so the next restart opens BIOS Setup directly without hammering function keys.
          </p>
          <div className="flex items-start gap-2.5 p-3 rounded-[var(--radius-control)] bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] text-xs text-[var(--status-warn)]">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
            <span>Unsaved work in open apps will be lost when restarting.</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" iconLeft={<Power size={14} />} onClick={() => setConfirmMode('bios')}>
              Restart to BIOS setup
            </Button>
            <Button variant="secondary" onClick={() => setConfirmMode('boot')}>
              Restart to boot menu
            </Button>
          </div>
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="font-mono-label">RECOMMENDED BIOS SETTINGS</div>
        <div className="divide-y divide-[var(--border-hairline)]">
          {biosSettings.map((item) => (
            <div key={item.name} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2 size={15} className={item.ok ? 'text-[var(--status-good)] shrink-0 mt-0.5' : 'text-[var(--text-tertiary)] shrink-0 mt-0.5'} />
                <div>
                  <div className="text-sm font-medium">{item.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{item.note}</div>
                </div>
              </div>
              <Pill tone={item.ok ? 'healthy' : 'idle'}>{item.state}</Pill>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="font-mono-label">MANUFACTURER KEY CHEAT SHEET</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 text-xs">
          {vendorKeys.map((b) => (
            <div key={b.brand} className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
              <div className="text-[var(--text-secondary)]">{b.brand}</div>
              <div className="font-mono font-medium mt-1">{b.key}</div>
            </div>
          ))}
        </div>
      </Card>

      <ConfirmModal
        open={confirmMode !== null}
        onClose={() => setConfirmMode(null)}
        onConfirm={() => toast.warning(confirmMode === 'bios' ? 'Simulated reboot to BIOS setup' : 'Simulated reboot to boot menu')}
        title={confirmMode === 'bios' ? 'Restart to BIOS setup?' : 'Restart to boot menu?'}
        body="No real reboot occurs in this front-end preview."
        confirmLabel="Confirm simulated restart"
      />
    </div>
  );
}

export function CpuInfoPage() {
  const [overview, setOverview] = useState<SystemOverview | null>(null);

  useEffect(() => {
    sysinfoApi.getOverview().then(setOverview);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Processor" subtitle={overview?.cpu ?? 'Loading processor info…'} />
      <Card>
        {overview ? (
          <KeyValueList
            columns={2}
            items={[
              { key: 'Cores / Threads', value: overview.cpuCoresLabel, mono: true },
              { key: 'Base / Boost', value: overview.cpuBaseBoost, mono: true },
              { key: 'L1 / L2 / L3 cache', value: overview.cpuCache, mono: true },
              { key: 'Socket', value: overview.cpuSocket, mono: true },
              { key: 'TDP', value: overview.cpuTdp, mono: true },
              { key: 'Virtualization', value: overview.cpuVirt },
            ]}
          />
        ) : (
          <div className="py-8 text-center text-xs text-[var(--text-tertiary)]">Loading processor specs…</div>
        )}
      </Card>
    </div>
  );
}

export function MemoryInfoPage() {
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [slots, setSlots] = useState<MemorySlotInfo[]>([]);

  useEffect(() => {
    Promise.all([sysinfoApi.getOverview(), sysinfoApi.getMemorySlots()]).then(([ov, sl]) => {
      setOverview(ov);
      setSlots(sl);
    });
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SYSTEM"
        title="Memory"
        subtitle={overview?.memorySlotsSummary ?? 'Loading memory slot status…'}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {slots.map((slot) => (
          <Link
            key={slot.id}
            to={`/system/memory/${slot.id}`}
            className={`group block bg-[var(--bg-surface)] border ${
              slot.filled ? 'border-[var(--border-hairline)]' : 'border-dashed border-[var(--border-hairline)]'
            } rounded-[var(--radius-card)] p-5 space-y-3 transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label">{slot.slot} (SODIMM)</span>
              <div className="flex items-center gap-2">
                <Pill tone={slot.filled ? 'healthy' : 'idle'}>{slot.filled ? 'Filled' : 'Empty'}</Pill>
                <ChevronRight
                  size={15}
                  className="text-[var(--text-tertiary)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
                />
              </div>
            </div>
            <div className={`text-[22px] font-medium tabular-nums ${slot.filled ? '' : 'text-[var(--text-tertiary)]'}`}>
              {slot.specLabel}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`${slot.filled ? 'font-mono ' : ''}text-xs text-[var(--text-secondary)]`}>
                {slot.vendorSummary}
              </div>
              <span className="text-[11px] text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-primary)]">
                {slot.actionLabel}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function MemorySlotDetailPage() {
  const { slotId = 'slot-a' } = useParams();
  const navigate = useNavigate();

  const [slots, setSlots] = useState<MemorySlotInfo[]>([]);
  const [processes, setProcesses] = useState<ProcessItem[]>([]);
  const ramUsedGB = useTickerStore((s) => s.ramUsedGB);
  const ramTotalGB = useTickerStore((s) => s.ramTotalGB);
  const ramPercent = useTickerStore((s) => s.ramPercent);

  useEffect(() => {
    Promise.all([sysinfoApi.getMemorySlots(), perfApi.getProcesses()]).then(([sl, procs]) => {
      setSlots(sl);
      setProcesses(procs);
    });
  }, []);

  const meta = slots.find((s) => s.id === slotId) ?? slots[0];
  const topConsumers = [...processes].sort((a, b) => b.memoryMB - a.memoryMB);
  const processGB = topConsumers.reduce((sum, p) => sum + p.memoryMB, 0) / 1024;
  const appsGB = Math.min(processGB, ramUsedGB);
  const windowsGB = Math.max(0, ramUsedGB - appsGB);
  const freeGB = Math.max(0, ramTotalGB - ramUsedGB);

  if (!meta) {
    return (
      <div className="space-y-6">
        <PageHeader kicker="SYSTEM · MEMORY" title="Memory slot" subtitle="Loading slot details…" />
        <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">Loading module details…</Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`SYSTEM · MEMORY · ${meta.slot}`}
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(`/system/memory/${meta.otherId}`)}>
              View {meta.otherTitle}
            </Button>
            <Button
              variant={meta.filled ? 'secondary' : 'primary'}
              iconLeft={<Copy size={13} />}
              onClick={() =>
                toast.success(
                  meta.filled ? 'Copied part number' : 'Copied compatible part',
                  meta.partNumberCopy,
                )
              }
            >
              {meta.filled ? 'Copy part number' : 'Copy compatible part'}
            </Button>
          </>
        }
      />
      <PageStateBoundary>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono-label">{meta.filled ? 'MODULE DETAILS' : 'SLOT DETAILS'}</div>
                <Pill tone={meta.filled ? 'healthy' : 'idle'}>{meta.filled ? 'Filled' : 'Empty'}</Pill>
              </div>
              <KeyValueList items={meta.module.map((item) => ({ ...item }))} />
            </Card>

            <div className="space-y-4">
              <Card className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-mono-label">LIVE MEMORY USAGE</div>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                    {ramUsedGB.toFixed(1)} / {ramTotalGB} GB ({ramPercent}%)
                  </span>
                </div>
                <UsageBar
                  total={ramTotalGB}
                  formatValue={(v) => `${v.toFixed(1)} GB`}
                  segments={[
                    { label: 'Apps & processes', value: appsGB, color: 'var(--storage-apps)' },
                    { label: 'Windows & cache', value: windowsGB, color: 'var(--storage-system)' },
                    { label: 'Free', value: freeGB, color: 'var(--series-3)' },
                  ]}
                />
              </Card>

              <Card className="space-y-2">
                <div className="font-mono-label">
                  {meta.filled ? 'UPGRADE HEADROOM' : 'IF YOU POPULATE THIS SLOT'}
                </div>
                <p className="text-[13px] text-[var(--text-secondary)]">{meta.upgradeNote}</p>
                <Link
                  to="/system/upgrade"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Open upgrade advisor <ArrowUpRight size={13} />
                </Link>
              </Card>
            </div>
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-[var(--border-hairline)]">
              <div>
                <div className="font-mono-label">TOP MEMORY CONSUMERS</div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Running processes using the most RAM right now.
                </p>
              </div>
              <Link
                to="/performance/processes"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Open processes <ArrowUpRight size={13} />
              </Link>
            </div>
            <DataTable
              rows={topConsumers}
              getRowId={(r) => String(r.pid)}
              columns={[
                {
                  id: 'name',
                  header: 'Process',
                  cell: (r) => (
                    <Link
                      to={`/performance/processes/${r.pid}`}
                      className="group inline-flex items-center gap-1.5 min-w-0 max-w-full"
                    >
                      <span className="font-medium text-[var(--text-primary)] truncate group-hover:underline">
                        {r.name}
                      </span>
                      <ArrowUpRight
                        size={12}
                        className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] shrink-0"
                      />
                    </Link>
                  ),
                },
                { id: 'group', header: 'Type', cell: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.group}</span> },
                { id: 'pid', header: 'PID', align: 'right', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.pid}</span> },
                {
                  id: 'memory',
                  header: 'Memory',
                  align: 'right',
                  sortValue: (r) => r.memoryMB,
                  cell: (r) => (
                    <div className="inline-flex items-center justify-end gap-2">
                      <span className="font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                        {formatMB(r.memoryMB)}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums w-11 text-right">
                        {((r.memoryMB / 1024 / ramTotalGB) * 100).toFixed(1)}%
                      </span>
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        </div>
      </PageStateBoundary>
    </div>
  );
}

const metric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function verdict(wear: number) {
  if (wear > 90) return 'Replace soon. This drive is close to its rated lifespan.';
  if (wear > 70) return 'Wearing out. Plan a replacement and keep backups current.';
  return 'In good shape. No action needed.';
}

function formatPowerOn(hours: number) {
  const days = Math.round(hours / 24);
  if (days >= 365) return `${(days / 365).toFixed(1)} yrs`;
  return `${days.toLocaleString()} days`;
}

function attrLabel(status: string) {
  if (status === 'healthy' || status === 'good' || status === 'ok') return 'OK';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${metric} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

function DriveCard({ d }: { d: DriveInfo }) {
  const [open, setOpen] = useState(false);
  const left = Math.max(0, 100 - d.wearPercent);
  const tone = d.wearPercent > 85 ? 'crit' : d.wearPercent > 70 ? 'warn' : 'good';

  return (
    <Card className="space-y-5 transition-colors duration-200 hover:border-[var(--border-strong)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[16px] font-semibold">
            {d.letter} <span className="text-[var(--text-secondary)] font-medium">{d.label}</span>
          </div>
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
            {d.type} · {d.bus}
          </div>
        </div>
        <Pill tone={d.health}>{d.healthLabel}</Pill>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Tile label="Lifespan left" value={`${left}%`} hint={verdict(d.wearPercent).split('.')[0]} />
        <Tile label="Data written" value={`${d.tbwUsed} TB`} hint={`of ${d.tbwRated} TB rated`} />
        <Tile label="Powered on" value={formatPowerOn(d.powerOnHours)} hint={`${d.powerOnHours.toLocaleString()} hours`} />
      </div>

      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="text-[var(--text-secondary)]">Wear</span>
          <span className="tabular-nums text-[var(--text-secondary)]">{d.wearPercent}% used</span>
        </div>
        <SegmentedProgress value={d.wearPercent} tone={tone} segments={40} />
        <p className="text-[13px] text-[var(--text-secondary)]">{verdict(d.wearPercent)}</p>
      </div>

      <div className="border-t border-[var(--border-hairline)] pt-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
        >
          <span>Technical details ({d.smartAttributes.length} SMART attributes)</span>
          <ChevronDown size={14} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>

        <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="min-h-0 overflow-hidden">
            <div className="pt-3">
              <DataTable
                rows={d.smartAttributes}
                getRowId={(r) => r.id}
                columns={[
                  { id: 'id', header: 'ID', cell: (r) => <span className="font-mono text-xs">{r.id}</span> },
                  { id: 'name', header: 'Attribute', cell: (r) => r.name },
                  { id: 'raw', header: 'Raw value', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.raw}</span> },
                  { id: 'st', header: 'Status', align: 'right', cell: (r) => <Pill tone={r.status}>{attrLabel(String(r.status))}</Pill> },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function StorageHealthPage() {
  const [drives, setDrives] = useState<DriveInfo[]>([]);

  useEffect(() => {
    sysinfoApi.getDrivesHealth().then(setDrives);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Storage health" subtitle="How worn each drive is, how much data it has handled, and its SMART readings." />
      <PageStateBoundary>
        <div className="space-y-4">
          {drives.map((d) => (
            <DriveCard key={d.id} d={d} />
          ))}
        </div>
      </PageStateBoundary>
    </div>
  );
}

const batteryMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function BatteryStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${batteryMetric} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

interface BatteryCycleInterval {
  id: string;
  startTime: string;
  endTime: string;
  startIdx: number;
  endIdx: number;
  startPercent: number;
  endPercent: number;
  state: BatteryCyclePoint['state'];
  delta: number;
}

function deriveCycleIntervals(points: BatteryCyclePoint[]): BatteryCycleInterval[] {
  if (points.length < 2) return [];
  const intervals: BatteryCycleInterval[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const diff = curr.percent - prev.percent;
    const state: BatteryCyclePoint['state'] =
      diff > 0 ? 'charging' : diff < 0 ? 'discharging' : 'plugged';
    const last = intervals[intervals.length - 1];
    if (last && last.state === state) {
      last.endTime = curr.time;
      last.endIdx = i;
      last.endPercent = curr.percent;
      last.delta += diff;
    } else {
      intervals.push({
        id: `iv-${i}`,
        startTime: prev.time,
        endTime: curr.time,
        startIdx: i - 1,
        endIdx: i,
        startPercent: prev.percent,
        endPercent: curr.percent,
        state,
        delta: diff,
      });
    }
  }
  return intervals;
}

function cycleStateMeta(state: BatteryCyclePoint['state']) {
  if (state === 'charging') {
    return { label: 'Charging', color: 'var(--status-good)', textClass: 'text-[var(--status-good)]' };
  }
  if (state === 'discharging') {
    return { label: 'Reducing', color: 'var(--status-warn)', textClass: 'text-[var(--status-warn)]' };
  }
  return { label: 'Holding', color: 'var(--series-3)', textClass: 'text-[var(--text-secondary)]' };
}

function BatteryDailyCycleCard({ battery }: { battery: BatteryInfo }) {
  const [activeIntervalId, setActiveIntervalId] = useState<string | null>(null);

  const points = battery.dailyCycle;
  const intervals = deriveCycleIntervals(points);
  const activeInterval = activeIntervalId ? intervals.find((iv) => iv.id === activeIntervalId) ?? null : null;

  const deltas = points.map((p, i) => (i === 0 ? 0 : p.percent - points[i - 1].percent));
  const totalCharged = deltas.reduce((sum, d) => (d > 0 ? sum + d : sum), 0);
  const totalReduced = deltas.reduce((sum, d) => (d < 0 ? sum + Math.abs(d) : sum), 0);

  const statusTone =
    battery.chargingStatus === 'Charging'
      ? 'healthy'
      : battery.chargingStatus === 'Plugged in'
        ? 'neutral'
        : 'warning';

  const segmentData = points.map((pt, idx) => {
    const meta = cycleStateMeta(pt.state);
    const delta = deltas[idx];
    const deltaLabel =
      idx === 0
        ? 'Start'
        : delta > 0
          ? `+${delta}%`
          : delta < 0
            ? `−${Math.abs(delta)}%`
            : '0%';
    return {
      label: pt.time,
      total: pt.percent,
      segments: [
        {
          key: pt.state,
          label: `${meta.label} (${deltaLabel})`,
          value: pt.percent,
          color: meta.color,
        },
      ],
    };
  });

  const highlightedRange: [number, number] | null = activeInterval
    ? [activeInterval.startIdx, activeInterval.endIdx]
    : null;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[14px] font-semibold">Battery percent today</div>
          <div className="text-xs text-[var(--text-secondary)]">
            Charge-ups and drops across the day, with timestamps beside the chart.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
            {(['charging', 'discharging', 'plugged'] as const).map((st) => {
              const meta = cycleStateMeta(st);
              return (
                <span key={st} className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-[2px]" style={{ backgroundColor: meta.color }} />
                  {meta.label}
                </span>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pl-3 border-l border-[var(--border-hairline)]">
            <span className="text-[22px] leading-none font-medium tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {battery.currentPercent}%
            </span>
            <Pill tone={statusTone} hideDot>{battery.chargingStatus}</Pill>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Segmented bar chart */}
        <div className="lg:col-span-8 flex flex-col justify-between min-w-0">
          <div className="relative pl-9">
            {/* Y-axis reference labels & dashed gridlines */}
            <div className="pointer-events-none absolute top-0 left-0 right-0 flex flex-col justify-between" style={{ height: 184 }}>
              {[100, 50, 0].map((mark) => (
                <div key={mark} className="flex items-center gap-2">
                  <span className="w-7 text-right font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums leading-none">
                    {mark}%
                  </span>
                  <div className="flex-1 border-t border-dashed border-[var(--border-hairline)]" />
                </div>
              ))}
            </div>

            <SegmentBars
              data={segmentData}
              maxVal={100}
              unit="%"
              decimals={0}
              height={184}
              blockRows={18}
              dotCols={2}
              highlightedRange={highlightedRange}
              barGapClassName="gap-[4px] sm:gap-[6px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-3 mt-3 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
            <span className="tabular-nums">
              Charged today:{' '}
              <span className="font-mono font-medium text-[var(--status-good)]">+{totalCharged}%</span>
            </span>
            <span className="tabular-nums">
              Reduced today:{' '}
              <span className="font-mono font-medium text-[var(--status-warn)]">−{totalReduced}%</span>
            </span>
            <span className="tabular-nums">
              Range:{' '}
              <span className="font-mono font-medium text-[var(--text-primary)]">
                {Math.min(...points.map((p) => p.percent))}% – {Math.max(...points.map((p) => p.percent))}%
              </span>
            </span>
          </div>
        </div>

        {/* Side note: charge & reduce times */}
        <div className="lg:col-span-4 rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3.5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border-hairline)]">
            <span className="font-mono-label">CHARGE &amp; DRAIN TIMES</span>
            <span className="text-[11px] text-[var(--text-tertiary)]">{intervals.length} swings</span>
          </div>
          <div className="space-y-1.5 overflow-y-auto max-h-[214px] pr-0.5">
            {intervals.map((iv) => {
              const meta = cycleStateMeta(iv.state);
              const active = activeIntervalId === iv.id;
              return (
                <button
                  key={iv.id}
                  type="button"
                  onMouseEnter={() => setActiveIntervalId(iv.id)}
                  onMouseLeave={() => setActiveIntervalId(null)}
                  onFocus={() => setActiveIntervalId(iv.id)}
                  onBlur={() => setActiveIntervalId(null)}
                  className={`w-full text-left px-2.5 py-2 rounded-[6px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                      : 'bg-transparent border-transparent hover:bg-[var(--bg-surface)] hover:border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-primary)]">
                      <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: meta.color }} />
                      {meta.label}
                    </span>
                    <span className={`font-mono text-[11px] font-medium tabular-nums ${meta.textClass}`}>
                      {iv.delta > 0 ? `+${iv.delta}%` : iv.delta < 0 ? `−${Math.abs(iv.delta)}%` : '0%'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                    <span>{iv.startTime} – {iv.endTime}</span>
                    <span>
                      {iv.startPercent === iv.endPercent
                        ? `${iv.endPercent}%`
                        : `${iv.startPercent}% → ${iv.endPercent}%`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function BatteryHealthPage() {
  const [battery, setBattery] = useState<BatteryInfo | null>(null);

  useEffect(() => {
    sysinfoApi.getBatteryInfo().then(setBattery);
  }, []);

  if (!battery) {
    return (
      <div className="space-y-6">
        <PageHeader kicker="SYSTEM" title="Battery health" subtitle="How much charge the battery holds compared to new, and what is using it." />
        <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">Loading battery diagnostics…</Card>
      </div>
    );
  }

  const { wearData, drainRows, healthPercent: health, cyclesUsed, cyclesMax } = battery;
  const lost = wearData[0].actual - wearData[wearData.length - 1].actual;
  const perMonth = lost / Math.max(1, wearData.length - 1);
  const topDrain = drainRows[0];
  const verdict =
    health >= 80
      ? 'Good. Your battery still holds most of its original charge.'
      : health >= 60
        ? 'Fair. Battery life is noticeably shorter than new.'
        : 'Poor. Consider replacing the battery.';

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Battery health" subtitle="How much charge the battery holds compared to new, and what is using it." />

      {/* Daily battery percent cycle */}
      {battery.dailyCycle.length > 0 && <BatteryDailyCycleCard battery={battery} />}

      {/* Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 flex flex-col items-center justify-center text-center space-y-3">
          <GaugeArc value={health} label="HEALTH" size={190} />
          <div className="space-y-1">
            <div className="text-[13px] tabular-nums text-[var(--text-secondary)]">
              {battery.fullChargeMWh.toLocaleString()} of {battery.designCapacityMWh.toLocaleString()} mWh when full
            </div>
            <p className="text-[13px] text-[var(--text-primary)] max-w-[260px]">{verdict}</p>
          </div>
        </Card>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <BatteryStat label="Current charge" value={`${battery.currentPercent}%`} hint={battery.chargingStatus} />
            <BatteryStat label={`Lost since ${wearData[0].label}`} value={`${lost}%`} hint="of full capacity" />
            <BatteryStat label="Cycles left" value={(cyclesMax - cyclesUsed).toLocaleString()} hint={`~${perMonth.toFixed(1)}%/mo wear`} />
            <BatteryStat label="Top drain" value={`${topDrain.share}%`} hint={topDrain.app} />
          </div>

          <Card className="space-y-3">
            <div>
              <div className="text-[14px] font-semibold">Capacity over {wearData.length} months</div>
              <div className="text-xs text-[var(--text-secondary)]">Percent of original capacity the battery can still hold.</div>
            </div>
            <TrendLineChart
              data={wearData}
              unit="%"
              height={180}
              title="Battery capacity"
              headline={`Down ${lost} points since ${wearData[0].label}`}
            />
          </Card>
        </div>
      </div>

      {/* Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 space-y-4">
          <div>
            <div className="text-[14px] font-semibold">Battery details</div>
            <div className="text-xs text-[var(--text-secondary)]">Hardware facts and charging settings.</div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="text-[var(--text-secondary)]">Charge cycles used</span>
              <span className="tabular-nums">{cyclesUsed} of {cyclesMax.toLocaleString()}</span>
            </div>
            <SegmentedProgress value={(cyclesUsed / cyclesMax) * 100} tone="good" segments={30} />
          </div>

          <KeyValueList
            items={[
              { key: 'Cycle count', value: `${cyclesUsed} / ${cyclesMax.toLocaleString()}`, mono: true },
              { key: 'Chemistry', value: battery.chemistry },
              { key: 'Charge threshold', value: battery.chargeThreshold },
              { key: 'Current voltage', value: battery.currentVoltage, mono: true },
              { key: 'Projected replacement', value: battery.projectedReplacement, mono: true },
            ]}
          />
        </Card>

        <Card className="lg:col-span-7 space-y-3">
          <div>
            <div className="text-[14px] font-semibold">What used the battery (last 24h)</div>
            <div className="text-xs text-[var(--text-secondary)]">Share of total battery use, with active time.</div>
          </div>
          <DataTable
            rows={drainRows}
            getRowId={(r) => r.id}
            columns={[
              { id: 'app', header: 'Source', cell: (r) => <span className="font-medium text-[13px]">{r.app}</span> },
              { id: 'state', header: 'Type', cell: (r) => <Pill tone={r.state === 'Background' ? 'warning' : 'neutral'} hideDot>{r.state}</Pill> },
              { id: 'hrs', header: 'Active', align: 'right', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.hours}</span> },
              {
                id: 'share',
                header: 'Share',
                align: 'right',
                sortValue: (r) => r.share,
                cell: (r) => (
                  <div className="inline-flex items-center justify-end gap-3">
                    <div className="w-24 hidden sm:block">
                      <SegmentedProgress value={r.share} segments={12} tone={r.share >= 30 ? 'warn' : 'default'} />
                    </div>
                    <span className="font-mono text-xs tabular-nums font-medium w-9 text-right">{r.share}%</span>
                  </div>
                ),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

// Replace ONLY the old `export function DisplayInfoPage()` with everything below.

const displayMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function DisplayStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${displayMetric} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

function ScreenPreview({ w, h, external }: { w: number; h: number; external?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className="w-full max-w-[260px] rounded-[10px] border-2 border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1.5"
        style={{ aspectRatio: `${w} / ${h}` }}
      >
        <div
          className="h-full w-full rounded-[5px] flex items-center justify-center text-[12px] tabular-nums text-[var(--text-secondary)]"
          style={{
            background:
              'linear-gradient(135deg, color-mix(in srgb, var(--accent-primary) 28%, transparent), color-mix(in srgb, var(--accent-primary) 6%, transparent))',
          }}
        >
          {w} × {h}
        </div>
      </div>
      {external && (
        <>
          <div className="w-6 h-3 bg-[var(--border-strong)]" />
          <div className="w-20 h-1.5 rounded-full bg-[var(--border-strong)]" />
        </>
      )}
    </div>
  );
}

export function DisplayInfoPage() {
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [displays, setDisplays] = useState<DisplayDevice[]>([]);

  useEffect(() => {
    Promise.all([sysinfoApi.getOverview(), sysinfoApi.getDisplays()]).then(([ov, ds]) => {
      setOverview(ov);
      setDisplays(ds);
    });
  }, []);

  const ppi = (d: DisplayDevice) => Math.round(Math.hypot(d.w, d.h) / d.size);
  const quality = (d: DisplayDevice) => (d.w >= 3840 ? '4K' : d.w >= 2560 ? '1440p' : d.h >= 1200 ? 'WUXGA' : 'Full HD');

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="GPU & display" subtitle="Your graphics chip and the screens connected to it." />

      {/* GPU */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[12px] text-[var(--text-tertiary)] mb-1.5">Graphics adapter</div>
          <div className="text-[20px] font-semibold tracking-[-0.02em]">{overview?.gpu ?? '—'}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 min-w-[260px]">
          <DisplayStat label="Driver date" value={overview?.gpuDriverDateLabel ?? '—'} hint={overview?.gpuDriverYear} />
          <DisplayStat label="Screens" value={String(displays.length)} hint="connected" />
        </div>
      </Card>

      {/* Displays */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {displays.map((d) => (
          <Card key={d.id} className="space-y-5 transition-colors duration-200 hover:border-[var(--border-strong)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold">{d.name}</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">{d.model}</div>
              </div>
              <Pill tone="neutral" hideDot>{d.role}</Pill>
            </div>

            <div className="py-2">
              <ScreenPreview w={d.w} h={d.h} external={d.external} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <DisplayStat label="Size" value={`${d.size}"`} hint="diagonal" />
              <DisplayStat label="Quality" value={quality(d)} hint={`${d.w} × ${d.h}`} />
              <DisplayStat label="Refresh" value={`${d.hz} Hz`} hint="per second" />
              <DisplayStat label="Sharpness" value={`${ppi(d)}`} hint="pixels per inch" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Replace ONLY the old `export function HardwareLogPage()` with everything below.

const logMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function LogStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${logMetric} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

export function HardwareLogPage() {
  const [events, setEvents] = useState<HardwareLogEvent[]>([]);
  const [filter, setFilter] = useState<string>('All');

  useEffect(() => {
    sysinfoApi.getHardwareLog().then(setEvents);
  }, []);

  const categories = Array.from(new Set(events.map((e) => e.category)));
  const warnings = events.filter((e) => e.severity === 'warning').length;
  const shown = filter === 'All' ? events : events.filter((e) => e.category === filter);

  const groups: { date: string; items: HardwareLogEvent[] }[] = [];
  shown.forEach((e) => {
    const last = groups[groups.length - 1];
    if (last && last.date === e.date) last.items.push(e);
    else groups.push({ date: e.date, items: [e] });
  });

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs border cursor-pointer transition-colors duration-150 ${
      active
        ? 'bg-[var(--bg-surface-active)] border-[var(--border-strong)] text-[var(--text-primary)]'
        : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
    }`;

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Hardware change log" subtitle="When parts, drivers, or firmware changed on this PC." />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <LogStat label="Total changes" value={String(events.length)} hint="recorded" />
        <LogStat label="Need a look" value={String(warnings)} hint={warnings ? 'marked Watch' : 'all clear'} />
        <LogStat label="Latest change" value={events[0]?.date ?? '—'} hint={events[0]?.category} />
      </div>

      {events.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(filter === 'All')} onClick={() => setFilter('All')}>
            All <span className="tabular-nums text-[var(--text-tertiary)]">{events.length}</span>
          </button>
          {categories.map((c) => (
            <button key={c} type="button" className={chip(filter === c)} onClick={() => setFilter(c)}>
              {c}{' '}
              <span className="tabular-nums text-[var(--text-tertiary)]">
                {events.filter((e) => e.category === c).length}
              </span>
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">No changes recorded.</Card>
      ) : (
        <div className="space-y-7">
          {groups.map((g) => (
            <section key={g.date} className="space-y-3">
              <div className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">{g.date}</div>
              <div className="relative pl-6 space-y-3">
                <span aria-hidden="true" className="absolute left-[5px] top-2 bottom-2 w-px bg-[var(--border-hairline)]" />
                {g.items.map((e) => {
                  const warn = e.severity === 'warning';
                  return (
                    <div key={e.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-6 top-5 w-[11px] h-[11px] rounded-full border-2 bg-[var(--bg-canvas)]"
                        style={{ borderColor: warn ? 'var(--status-warn, #E0A33A)' : 'var(--border-strong)' }}
                      />
                      <Card
                        className="flex items-start justify-between gap-4 transition-colors duration-200 hover:border-[var(--border-strong)]"
                        style={warn ? { borderColor: 'color-mix(in srgb, var(--status-warn, #E0A33A) 45%, transparent)' } : undefined}
                      >
                        <div className="min-w-0 space-y-1.5">
                          <Pill tone="neutral" hideDot>{e.category}</Pill>
                          <div className="font-semibold text-[14px]">{e.title}</div>
                          <div className="text-[13px] text-[var(--text-secondary)]">{e.detail}</div>
                        </div>
                        <Pill tone={warn ? 'warning' : 'healthy'}>{warn ? 'Watch' : 'Logged'}</Pill>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// Imports to add at the top of the shared file (paths may differ):
// import { HardDrive, MemoryStick, BatteryFull, XCircle } from 'lucide-react';   // CheckCircle2 is already imported
// import { SegmentedProgress } from '../../components/transfers/SegmentedProgress';
//
// Replace ONLY the old UpgradeAdvisorPage and Windows11Page with everything below.

const advisorMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function SlotBox({ filled, label }: { filled?: boolean; label: string }) {
  return (
    <div
      className={`flex-1 h-12 rounded-[var(--radius-control)] flex items-center justify-center text-[12px] tabular-nums ${
        filled
          ? 'bg-[var(--bg-surface-active)] border border-[var(--border-strong)] text-[var(--text-primary)]'
          : 'border border-dashed border-[var(--status-good,#3FB67A)] text-[var(--status-good,#3FB67A)]'
      }`}
    >
      {label}
    </div>
  );
}

function AdvisorCard({
  icon,
  category,
  status,
  body,
  recommended,
  children,
}: {
  icon: React.ReactNode;
  category: string;
  status: string;
  body: string;
  recommended: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
      <div className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
        <span className="text-[var(--text-primary)]">{icon}</span>
        {category}
      </div>
      <div className={advisorMetric}>{status}</div>
      {children}
      <p className="text-[13px] text-[var(--text-secondary)]">{body}</p>
      <div className="mt-auto rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-3.5 py-2.5">
        <div className="text-[11px] text-[var(--text-tertiary)] mb-1">Recommended</div>
        <div className="text-[13px] font-medium">{recommended}</div>
      </div>
    </Card>
  );
}

export function UpgradeAdvisorPage() {
  const [items, setItems] = useState<UpgradeItem[]>([]);

  useEffect(() => {
    sysinfoApi.getUpgradeItems().then(setItems);
  }, []);

  const iconFor = (id: UpgradeItem['id']) =>
    id === 'memory' ? <MemoryStick size={16} /> : id === 'storage' ? <HardDrive size={16} /> : <BatteryFull size={16} />;

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Upgrade advisor" subtitle="What you can add or replace on this PC, and what to buy." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((item) => (
          <AdvisorCard
            key={item.id}
            icon={iconFor(item.id)}
            category={item.category}
            status={item.status}
            body={item.body}
            recommended={item.recommended}
          >
            {item.slots && (
              <div className="flex gap-2">
                {item.slots.map((slot) => (
                  <SlotBox key={slot.label} filled={slot.filled} label={slot.label} />
                ))}
              </div>
            )}
            {typeof item.healthPercent === 'number' && (
              <div className="space-y-2">
                <div className="flex justify-between text-[12px] text-[var(--text-secondary)] tabular-nums">
                  <span>Health</span>
                  <span>{item.healthPercent}%</span>
                </div>
                <SegmentedProgress value={item.healthPercent} tone="good" segments={20} />
              </div>
            )}
          </AdvisorCard>
        ))}
      </div>
    </div>
  );
}

export function Windows11Page() {
  const [checks, setChecks] = useState<Win11CheckItem[]>([]);

  useEffect(() => {
    sysinfoApi.getWin11Checks().then(setChecks);
  }, []);

  const passed = checks.filter((c) => c.pass).length;
  const ready = checks.length > 0 && passed === checks.length;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SYSTEM"
        title="Windows 11 readiness"
        subtitle={ready ? 'This PC meets every requirement.' : `${checks.length - passed} requirement(s) need attention.`}
      />

      <Card className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
            style={{
              background: `color-mix(in srgb, ${ready ? 'var(--status-good, #3FB67A)' : 'var(--status-crit)'} 16%, transparent)`,
              color: ready ? 'var(--status-good, #3FB67A)' : 'var(--status-crit)',
            }}
          >
            {ready ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
          </span>
          <div className="min-w-0">
            <div className="text-[18px] font-semibold tracking-[-0.02em]">
              {ready ? 'Ready for Windows 11' : 'Not ready for Windows 11'}
            </div>
            <div className="text-[13px] text-[var(--text-secondary)]">You can upgrade now.</div>
          </div>
        </div>
        <div className="w-full sm:w-64 space-y-2">
          <div className="flex items-baseline justify-between">
            <span className={advisorMetric}>{passed}/{checks.length}</span>
            <span className="text-[12px] text-[var(--text-secondary)]">checks passed</span>
          </div>
          <SegmentedProgress value={(passed / checks.length) * 100} tone={ready ? 'good' : 'warn'} segments={checks.length * 4} />
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {checks.map((c) => (
          <Card key={c.item} className="flex items-center justify-between gap-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
            <div className="flex items-center gap-3 min-w-0">
              {c.pass ? (
                <CheckCircle2 size={18} className="text-[var(--status-good)] shrink-0" />
              ) : (
                <XCircle size={18} className="text-[var(--status-crit)] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-[14px] font-medium">{c.item}</div>
                <div className="text-[13px] text-[var(--text-secondary)]">{c.detail}</div>
              </div>
            </div>
            <Pill tone={c.pass ? 'healthy' : 'critical'}>{c.pass ? 'Pass' : 'Fail'}</Pill>
          </Card>
        ))}
      </div>
    </div>
  );
}