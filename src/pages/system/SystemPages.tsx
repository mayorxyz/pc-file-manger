import { useEffect, useState } from 'react';
import { Power, AlertTriangle, Copy, Download, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, ConfirmModal, Pill, ProgressBar } from '../../components/ui';
import { DataTable, GaugeArc, KeyValueList, StatTile, TrendLineChart } from '../../components/data';
import { sysinfoApi } from '../../api/sysinfo';
import { toast } from '../../store/toasts';
import type { DriveInfo, HardwareLogEvent } from '../../types';

export function SystemLandingPage() {
  return (
    <SectionLanding
      groupId="system"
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
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono-label">SLOT A (SODIMM)</span>
            <Pill tone="healthy">Filled</Pill>
          </div>
          <div className="text-[22px] font-medium tabular-nums">16 GB DDR4-3200</div>
          <div className="font-mono text-xs text-[var(--text-secondary)]">Samsung · M471A2K43DB1</div>
        </Card>
        <Card className="space-y-3 border-dashed">
          <div className="flex items-center justify-between">
            <span className="font-mono-label">SLOT B (SODIMM)</span>
            <Pill tone="idle">Empty</Pill>
          </div>
          <div className="text-[22px] font-medium text-[var(--text-tertiary)]">Available</div>
          <div className="text-xs text-[var(--text-secondary)]">Supports up to 16 GB DDR4-3200</div>
        </Card>
      </div>
    </div>
  );
}

export function StorageHealthPage() {
  const [drives, setDrives] = useState<DriveInfo[]>([]);

  useEffect(() => {
    sysinfoApi.getDrivesHealth().then(setDrives);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Storage health (SMART)" subtitle="Endurance wear, temperature, and raw controller attributes." />
      <PageStateBoundary>
        <div className="space-y-4">
          {drives.map((d) => (
            <Card key={d.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[15px] font-semibold">{d.letter} {d.label}</div>
                  <div className="font-mono text-xs text-[var(--text-tertiary)]">{d.type} · {d.bus} · {d.powerOnHours.toLocaleString()} hours</div>
                </div>
                <Pill tone={d.health}>{d.healthLabel}</Pill>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between font-mono text-xs">
                  <span>Rated endurance written</span>
                  <span>{d.tbwUsed} TB / {d.tbwRated} TB ({d.wearPercent}%)</span>
                </div>
                <ProgressBar value={d.wearPercent} tone={d.wearPercent > 70 ? 'warn' : 'good'} />
              </div>
              <DataTable
                rows={d.smartAttributes}
                getRowId={(r) => r.id}
                columns={[
                  { id: 'id', header: 'ID', cell: (r) => <span className="font-mono text-xs">{r.id}</span> },
                  { id: 'name', header: 'Attribute', cell: (r) => r.name },
                  { id: 'raw', header: 'Raw', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.raw}</span> },
                  { id: 'st', header: 'Status', align: 'right', cell: (r) => <Pill tone={r.status}>OK</Pill> },
                ]}
              />
            </Card>
          ))}
        </div>
      </PageStateBoundary>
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

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Battery health" subtitle="Design vs full-charge capacity and wear trajectory." />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 flex flex-col items-center justify-center space-y-2">
          <GaugeArc value={86} label="HEALTH" size={190} />
          <div className="font-mono text-xs text-[var(--text-secondary)]">46,860 / 54,500 mWh</div>
        </Card>
        <Card className="lg:col-span-8 space-y-3">
          <div className="font-mono-label">WEAR TREND (6 MONTHS)</div>
          <TrendLineChart data={wearData} unit="%" height={180} />
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 space-y-3">
          <div className="font-mono-label">PACK SPECIFICATIONS</div>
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
          <div className="font-mono-label">BATTERY DRAIN BY APP (24H)</div>
          <DataTable
            rows={drainRows}
            getRowId={(r) => r.id}
            columns={[
              { id: 'app', header: 'Source', cell: (r) => <span className="font-medium text-xs">{r.app}</span> },
              { id: 'state', header: 'Type', cell: (r) => <Pill tone={r.state === 'Background' ? 'warning' : 'neutral'} hideDot>{r.state}</Pill> },
              { id: 'hrs', header: 'Active', align: 'right', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.hours}</span> },
              { id: 'share', header: 'Share', align: 'right', sortValue: (r) => r.share, cell: (r) => <span className="font-mono text-xs tabular-nums font-medium">{r.share}%</span> },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

export function DisplayInfoPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="GPU & display" subtitle="Graphics adapter and connected monitor specs." />
      <Card>
        <KeyValueList
          columns={2}
          items={[
            { key: 'GPU', value: 'Intel Iris Xe Graphics' },
            { key: 'Driver date', value: '2026-11-28', mono: true },
            { key: 'Internal panel', value: '14" IPS 1920 × 1200 @ 60 Hz', mono: true },
            { key: 'External monitor', value: '27" Dell U2723QE 4K @ 60 Hz', mono: true },
          ]}
        />
      </Card>
    </div>
  );
}

export function HardwareLogPage() {
  const [events, setEvents] = useState<HardwareLogEvent[]>([]);

  useEffect(() => {
    sysinfoApi.getHardwareLog().then(setEvents);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Hardware change log" subtitle="Detected component, driver, and firmware updates." />
      <div className="space-y-3">
        {events.map((e) => (
          <Card key={e.id} className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-[var(--text-tertiary)]">{e.date}</span>
                <Pill tone="neutral" hideDot>{e.category}</Pill>
              </div>
              <div className="font-semibold text-sm">{e.title}</div>
              <div className="text-xs text-[var(--text-secondary)]">{e.detail}</div>
            </div>
            <Pill tone={e.severity === 'warning' ? 'warning' : 'healthy'}>{e.severity === 'warning' ? 'Watch' : 'Logged'}</Pill>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function UpgradeAdvisorPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Upgrade advisor" subtitle="Available expansion slots and recommended upgrades." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="space-y-2">
          <div className="font-mono-label">MEMORY</div>
          <div className="text-lg font-semibold">1 free slot</div>
          <p className="text-xs text-[var(--text-secondary)]">Add 16 GB DDR4-3200 SODIMM to reach 32 GB dual-channel.</p>
        </Card>
        <Card className="space-y-2">
          <div className="font-mono-label">STORAGE</div>
          <div className="text-lg font-semibold">1 free M.2 slot</div>
          <p className="text-xs text-[var(--text-secondary)]">Supports NVMe PCIe 4.0 x4 2280 SSD up to 2 TB.</p>
        </Card>
        <Card className="space-y-2">
          <div className="font-mono-label">BATTERY</div>
          <div className="text-lg font-semibold">Replaceable</div>
          <p className="text-xs text-[var(--text-secondary)]">57 Wh FRU pack available; current pack is at 86% health.</p>
        </Card>
      </div>
    </div>
  );
}

export function Windows11Page() {
  const checks = [
    { item: 'Processor', detail: 'Intel Core i7-1365U (10 cores, 1.8 GHz base)' },
    { item: 'TPM', detail: 'TPM 2.0 enabled and ready' },
    { item: 'Secure Boot', detail: 'UEFI Secure Boot active' },
    { item: 'Memory', detail: '16 GB installed (4 GB required)' },
    { item: 'Storage', detail: '237 GB system disk (64 GB required)' },
    { item: 'Graphics', detail: 'DirectX 12 compatible (Intel Iris Xe)' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader kicker="SYSTEM" title="Windows 11 readiness" subtitle="All hardware requirements pass." />
      <Card className="divide-y divide-[var(--border-hairline)]">
        {checks.map((c) => (
          <div key={c.item} className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={16} className="text-[var(--status-good)] shrink-0" />
              <div>
                <div className="text-sm font-medium">{c.item}</div>
                <div className="text-xs text-[var(--text-secondary)]">{c.detail}</div>
              </div>
            </div>
            <Pill tone="healthy">Pass</Pill>
          </div>
        ))}
      </Card>
    </div>
  );
}
