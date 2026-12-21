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
import { DataTable, GaugeArc, KeyValueList, StatTile, TrendLineChart, UsageBar } from '../../components/data';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { sysinfoApi } from '../../api/sysinfo';
import { perfApi } from '../../api/perf';
import { useTickerStore } from '../../store/ticker';
import { toast } from '../../store/toasts';
import { formatMB } from '../../lib/format';
import type { DriveInfo, HardwareLogEvent, ProcessItem } from '../../types';

export function SystemLandingPage() {
  return (
    <SectionLanding
      groupId="system"
      cardLayout="list"
      subtitle="Hardware specifications, UEFI/BIOS tools, SMART diagnostics, and upgrade headroom."
      hero={
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label">MY PC</div>
            <div className="text-[20px] font-semibold mt-1">DESKTOP-ALEX-X1 · ThinkPad X1 Carbon Gen 11</div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">Windows 11 Pro 24H2 (Build 26100.2605) · Uptime 6h 25m</div>
          </div>
          <Pill tone="healthy">All hardware nominal</Pill>
        </Card>
      }
      stats={[
        { label: 'BATTERY', value: '86%', sublabel: '214 cycles' },
        { label: 'SSD WEAR', value: '4%', sublabel: '18.4 TB written' },
        { label: 'MEMORY', value: '16 GB', sublabel: 'LPDDR5-6400' },
        { label: 'TEMPS', value: '41 °C', delta: 'Normal', deltaTone: 'good' },
      ]}
    />
  );
}

export function SystemOverviewPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SYSTEM REPORT"
        title="My PC"
        subtitle="Exportable specification sheet for DESKTOP-ALEX-X1."
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" iconLeft={<Copy size={13} />} onClick={() => toast.success('Copied spec sheet')}>Copy</Button>
            <Button size="sm" variant="secondary" iconLeft={<Download size={13} />} onClick={() => toast.success('Exported PDF report')}>Export PDF</Button>
            <Button size="sm" variant="secondary" onClick={() => toast.success('Exported TXT report')}>Export TXT</Button>
          </div>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <div className="font-mono-label">SYSTEM & OS</div>
          <KeyValueList items={[{ key: 'Device name', value: 'DESKTOP-ALEX-X1', mono: true }, { key: 'Model', value: 'ThinkPad X1 Carbon Gen 11' }, { key: 'OS', value: 'Windows 11 Pro 24H2' }, { key: 'Build', value: '26100.2605', mono: true }]} />
        </Card>
        <Card className="space-y-3">
          <div className="font-mono-label">PROCESSOR & MEMORY</div>
          <KeyValueList items={[{ key: 'CPU', value: 'Intel Core i7-1365U' }, { key: 'Cores / Threads', value: '10 / 12', mono: true }, { key: 'Installed RAM', value: '16 GB LPDDR5-6400', mono: true }, { key: 'Max supported', value: '32 GB', mono: true }]} />
        </Card>
        <Card className="space-y-3">
          <div className="font-mono-label">GRAPHICS & DISPLAY</div>
          <KeyValueList items={[{ key: 'GPU', value: 'Intel Iris Xe Graphics' }, { key: 'Driver', value: '32.0.101.6129', mono: true }, { key: 'Primary panel', value: '1920 × 1200 @ 60 Hz', mono: true }]} />
        </Card>
        <Card className="space-y-3">
          <div className="font-mono-label">FIRMWARE & SECURITY</div>
          <KeyValueList items={[{ key: 'BIOS version', value: 'N3XET52W (v1.24)', mono: true }, { key: 'Boot mode', value: 'UEFI', mono: true }, { key: 'Secure Boot', value: 'Enabled' }, { key: 'TPM', value: '2.0', mono: true }]} />
        </Card>
      </div>
    </div>
  );
}

export function FirmwarePage() {
  const [confirmMode, setConfirmMode] = useState<'bios' | 'boot' | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="BIOS & firmware" subtitle="Platform firmware status, key shortcuts, and safe reboot actions." />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-6 space-y-3">
          <div className="font-mono-label">FIRMWARE DETAILS</div>
          <KeyValueList
            items={[
              { key: 'Vendor', value: 'Lenovo' },
              { key: 'Version', value: 'N3XET52W (v1.24)', mono: true },
              { key: 'Release date', value: '2026-08-04', mono: true },
              { key: 'SMBIOS', value: '3.5', mono: true },
              { key: 'Boot mode', value: 'UEFI', mono: true },
              { key: 'Secure Boot', value: 'Enabled' },
              { key: 'TPM version', value: '2.0', mono: true },
              { key: 'Virtualization (VT-x)', value: 'Enabled' },
            ]}
          />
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
          {[
            { name: 'Secure Boot', state: 'Enabled', ok: true, note: 'Verifies OS bootloader signatures to block rootkits before Windows starts.' },
            { name: 'TPM 2.0 (PTT)', state: 'Enabled', ok: true, note: 'Required for BitLocker encryption keys and Windows 11 security features.' },
            { name: 'Virtualization (VT-x / VT-d)', state: 'Enabled', ok: true, note: 'Accelerates Docker Desktop, WSL 2, and Hyper-V isolation.' },
            { name: 'Fast Boot', state: 'Enabled', ok: true, note: 'Skips redundant RAM and legacy device checks during cold start.' },
            { name: 'Wake on LAN', state: 'Disabled', ok: false, note: 'Consider leaving disabled on battery-powered laptops to minimize standby drain.' },
          ].map((item) => (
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
          {[
            { brand: 'Lenovo', key: 'F1 / F2' },
            { brand: 'Dell', key: 'F2 / F12' },
            { brand: 'HP', key: 'F10 / Esc' },
            { brand: 'ASUS', key: 'F2 / Del' },
            { brand: 'MSI', key: 'Del / F11' },
          ].map((b) => (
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
  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Processor" subtitle="Intel Core i7-1365U (Raptor Lake-U)" />
      <Card>
        <KeyValueList
          columns={2}
          items={[
            { key: 'Cores / Threads', value: '10 (2P + 8E) / 12', mono: true },
            { key: 'Base / Boost', value: '1.8 GHz / 5.2 GHz', mono: true },
            { key: 'L1 / L2 / L3 cache', value: '928 KB / 9.5 MB / 12 MB', mono: true },
            { key: 'Socket', value: 'BGA1744', mono: true },
            { key: 'TDP', value: '15 W', mono: true },
            { key: 'Virtualization', value: 'VT-x · VT-d' },
          ]}
        />
      </Card>
    </div>
  );
}

export function MemoryInfoPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Memory" subtitle="16 GB installed · 1 of 2 slots populated (max 32 GB)." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/system/memory/slot-a"
          className="group block bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)] p-5 space-y-3 transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-label">SLOT A (SODIMM)</span>
            <div className="flex items-center gap-2">
              <Pill tone="healthy">Filled</Pill>
              <ChevronRight
                size={15}
                className="text-[var(--text-tertiary)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div className="text-[22px] font-medium tabular-nums">16 GB DDR4-3200</div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-xs text-[var(--text-secondary)]">Samsung · M471A2K43DB1</div>
            <span className="text-[11px] text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-primary)]">
              View module details
            </span>
          </div>
        </Link>
        <Link
          to="/system/memory/slot-b"
          className="group block bg-[var(--bg-surface)] border border-dashed border-[var(--border-hairline)] rounded-[var(--radius-card)] p-5 space-y-3 transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-label">SLOT B (SODIMM)</span>
            <div className="flex items-center gap-2">
              <Pill tone="idle">Empty</Pill>
              <ChevronRight
                size={15}
                className="text-[var(--text-tertiary)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div className="text-[22px] font-medium tabular-nums text-[var(--text-tertiary)]">Available</div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[var(--text-secondary)]">Supports up to 16 GB DDR4-3200</div>
            <span className="text-[11px] text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-primary)]">
              View slot details
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

const MEMORY_SLOTS = {
  'slot-a': {
    slot: 'SLOT A',
    title: 'Slot A · 16 GB DDR4-3200',
    subtitle: 'Samsung M471A2K43DB1 · occupied SODIMM slot',
    filled: true,
    otherId: 'slot-b',
    otherTitle: 'Slot B (empty)',
    module: [
      { key: 'Slot', value: 'Slot A (SODIMM)' },
      { key: 'Status', value: 'Filled' },
      { key: 'Form factor', value: 'DDR4 SODIMM (260-pin)', mono: true },
      { key: 'Capacity', value: '16 GB', mono: true },
      { key: 'Speed', value: 'DDR4-3200 (PC4-25600)', mono: true },
      { key: 'Manufacturer', value: 'Samsung' },
      { key: 'Part number', value: 'M471A2K43DB1', mono: true },
      { key: 'Rank / voltage', value: '1Rx8 · 1.2 V', mono: true },
      { key: 'Installed', value: '2026-04-11', mono: true },
      { key: 'Channel', value: 'Single-channel (Slot B empty)' },
    ],
  },
  'slot-b': {
    slot: 'SLOT B',
    title: 'Slot B · Empty',
    subtitle: 'Available SODIMM slot · supports up to 16 GB DDR4-3200',
    filled: false,
    otherId: 'slot-a',
    otherTitle: 'Slot A (filled)',
    module: [
      { key: 'Slot', value: 'Slot B (SODIMM)' },
      { key: 'Status', value: 'Empty' },
      { key: 'Form factor', value: 'DDR4 SODIMM (260-pin)', mono: true },
      { key: 'Max capacity', value: '16 GB', mono: true },
      { key: 'Supported speed', value: 'DDR4-3200', mono: true },
      { key: 'Current config', value: '1 of 2 slots populated' },
      { key: 'Dual-channel', value: 'Activates when populated', mono: true },
      { key: 'Recommended module', value: '16 GB DDR4-3200 SODIMM', mono: true },
    ],
  },
} as const;

export function MemorySlotDetailPage() {
  const { slotId = 'slot-a' } = useParams();
  const navigate = useNavigate();
  const meta = MEMORY_SLOTS[slotId as keyof typeof MEMORY_SLOTS] ?? MEMORY_SLOTS['slot-a'];

  const [processes, setProcesses] = useState<ProcessItem[]>([]);
  const ramUsedGB = useTickerStore((s) => s.ramUsedGB);
  const ramTotalGB = useTickerStore((s) => s.ramTotalGB);
  const ramPercent = useTickerStore((s) => s.ramPercent);

  useEffect(() => {
    perfApi.getProcesses().then(setProcesses);
  }, []);

  const topConsumers = [...processes].sort((a, b) => b.memoryMB - a.memoryMB);
  const processGB = topConsumers.reduce((sum, p) => sum + p.memoryMB, 0) / 1024;
  const appsGB = Math.min(processGB, ramUsedGB);
  const windowsGB = Math.max(0, ramUsedGB - appsGB);
  const freeGB = Math.max(0, ramTotalGB - ramUsedGB);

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
                  meta.filled ? 'Samsung M471A2K43DB1' : '16 GB DDR4-3200 SODIMM · Samsung M471A2K43DB1',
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
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {meta.filled
                    ? 'Slot B is free. Add a matching 16 GB DDR4-3200 SODIMM to reach 32 GB and enable dual-channel bandwidth.'
                    : `Total memory rises from ${ramTotalGB} GB to ${ramTotalGB + 16} GB and switches to dual-channel. Match Slot A's 16 GB DDR4-3200 SODIMM for best compatibility.`}
                </p>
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

export function BatteryHealthPage() {
  const wearData = [
    { label: 'Jul', actual: 91 },
    { label: 'Aug', actual: 90 },
    { label: 'Sep', actual: 89 },
    { label: 'Oct', actual: 88 },
    { label: 'Nov', actual: 88 },
    { label: 'Dec', actual: 86 },
  ];

  const drainRows = [
    { id: 'd-1', app: 'Brave Browser', share: 38, hours: '2h 14m', state: 'Foreground' },
    { id: 'd-2', app: 'Visual Studio Code', share: 21, hours: '1h 48m', state: 'Foreground' },
    { id: 'd-3', app: 'Docker Desktop', share: 19, hours: '42m', state: 'Background' },
    { id: 'd-4', app: 'Display & Backlight', share: 14, hours: '4h 05m', state: 'Hardware' },
    { id: 'd-5', app: 'Windows Search Indexer', share: 8, hours: '16m', state: 'Background' },
  ];

  const health = 86;
  const cyclesUsed = 214;
  const cyclesMax = 1000;
  const lost = wearData[0].actual - wearData[wearData.length - 1].actual;
  const perMonth = lost / (wearData.length - 1);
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

      {/* Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 flex flex-col items-center justify-center text-center space-y-3">
          <GaugeArc value={health} label="HEALTH" size={190} />
          <div className="space-y-1">
            <div className="text-[13px] tabular-nums text-[var(--text-secondary)]">46,860 of 54,500 mWh when full</div>
            <p className="text-[13px] text-[var(--text-primary)] max-w-[260px]">{verdict}</p>
          </div>
        </Card>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <BatteryStat label="Lost since Jul" value={`${lost}%`} hint="of full capacity" />
            <BatteryStat label="Wear pace" value={`${perMonth.toFixed(1)}%`} hint="per month" />
            <BatteryStat label="Cycles left" value={(cyclesMax - cyclesUsed).toLocaleString()} hint="until rated limit" />
            <BatteryStat label="Top drain" value={`${topDrain.share}%`} hint={topDrain.app} />
          </div>

          <Card className="space-y-3">
            <div>
              <div className="text-[14px] font-semibold">Capacity over 6 months</div>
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
              { key: 'Cycle count', value: '214 / 1,000', mono: true },
              { key: 'Chemistry', value: 'Li-Polymer (4-cell)' },
              { key: 'Charge threshold', value: '80% (Conservation)' },
              { key: 'Current voltage', value: '15.82 V', mono: true },
              { key: 'Projected replacement', value: 'Q3 2028', mono: true },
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
  const displays = [
    { id: 'internal', role: 'Built-in', name: 'Internal panel', model: 'IPS panel', size: 14, w: 1920, h: 1200, hz: 60 },
    { id: 'external', role: 'External', name: 'External monitor', model: 'Dell U2723QE', size: 27, w: 3840, h: 2160, hz: 60 },
  ];

  const ppi = (d: (typeof displays)[number]) => Math.round(Math.hypot(d.w, d.h) / d.size);
  const quality = (d: (typeof displays)[number]) => (d.w >= 3840 ? '4K' : d.w >= 2560 ? '1440p' : d.h >= 1200 ? 'WUXGA' : 'Full HD');

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="GPU & display" subtitle="Your graphics chip and the screens connected to it." />

      {/* GPU */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[12px] text-[var(--text-tertiary)] mb-1.5">Graphics adapter</div>
          <div className="text-[20px] font-semibold tracking-[-0.02em]">Intel Iris Xe Graphics</div>
        </div>
        <div className="grid grid-cols-2 gap-3 min-w-[260px]">
          <DisplayStat label="Driver date" value="Nov 28" hint="2026" />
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
              <ScreenPreview w={d.w} h={d.h} external={d.id === 'external'} />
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
  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Upgrade advisor" subtitle="What you can add or replace on this PC, and what to buy." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AdvisorCard
          icon={<MemoryStick size={16} />}
          category="Memory"
          status="1 free slot"
          body="Adding a second stick gives you 32 GB and dual-channel speed."
          recommended="16 GB DDR4-3200 SODIMM"
        >
          <div className="flex gap-2">
            <SlotBox filled label="16 GB" />
            <SlotBox label="Free" />
          </div>
        </AdvisorCard>

        <AdvisorCard
          icon={<HardDrive size={16} />}
          category="Storage"
          status="1 free M.2 slot"
          body="Fits a fast NVMe SSD, up to 2 TB, for extra space."
          recommended="NVMe PCIe 4.0 x4, 2280 size"
        >
          <div className="flex gap-2">
            <SlotBox label="Free M.2 slot" />
          </div>
        </AdvisorCard>

        <AdvisorCard
          icon={<BatteryFull size={16} />}
          category="Battery"
          status="Replaceable"
          body="The current pack is at 86% health, so there is no rush."
          recommended="57 Wh replacement pack"
        >
          <div className="space-y-2">
            <div className="flex justify-between text-[12px] text-[var(--text-secondary)] tabular-nums">
              <span>Health</span>
              <span>86%</span>
            </div>
            <SegmentedProgress value={86} tone="good" segments={20} />
          </div>
        </AdvisorCard>
      </div>
    </div>
  );
}

export function Windows11Page() {
  const checks = [
    { item: 'Processor', detail: 'Intel Core i7-1365U (10 cores, 1.8 GHz base)', pass: true },
    { item: 'TPM', detail: 'TPM 2.0 enabled and ready', pass: true },
    { item: 'Secure Boot', detail: 'UEFI Secure Boot active', pass: true },
    { item: 'Memory', detail: '16 GB installed (4 GB required)', pass: true },
    { item: 'Storage', detail: '237 GB system disk (64 GB required)', pass: true },
    { item: 'Graphics', detail: 'DirectX 12 compatible (Intel Iris Xe)', pass: true },
  ];
  const passed = checks.filter((c) => c.pass).length;
  const ready = passed === checks.length;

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