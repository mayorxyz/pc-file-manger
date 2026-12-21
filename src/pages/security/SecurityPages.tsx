import { useEffect, useState } from 'react';
import { Lock, Unlock, Shield, Camera, Mic, MapPin, Usb } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, Toggle } from '../../components/ui';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { securityApi } from '../../api/security';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { PermissionEntry, SecurityConfig, StartupEntry, UsbDevice, VaultFolder } from '../../types';

export function SecurityLandingPage() {
  const [startup, setStartup] = useState<StartupEntry[]>([]);
  const [perms, setPerms] = useState<PermissionEntry[]>([]);
  const [usb, setUsb] = useState<UsbDevice[]>([]);
  const [vaults, setVaults] = useState<VaultFolder[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      securityApi.getStartupAudit(),
      securityApi.getPermissions(),
      securityApi.getUsbDevices(),
      securityApi.getVaults(),
    ]).then(([st, pr, us, vl]) => {
      setStartup(st);
      setPerms(pr);
      setUsb(us);
      setVaults(vl);
      setLoaded(true);
    });
  }, []);

  const newEntries = startup.filter((s) => s.isNew).length;
  const permApps = perms.filter((p) => p.camera || p.microphone || p.location).length;
  const usbConnected = usb.filter((u) => u.status === 'Connected').length;
  const allLocked = vaults.length > 0 && vaults.every((v) => v.locked);

  return (
    <SectionLanding
      groupId="security"
      cardLayout="list"
      subtitle="Startup entries, permissions, USB drives, and locked folders"
      stats={
        loaded
          ? [
              { label: 'NEW ENTRIES', value: String(newEntries), delta: 'Since last scan', deltaTone: newEntries > 0 ? 'bad' : 'good' },
              { label: 'PERMISSION APPS', value: String(permApps), sublabel: 'Cam / Mic / Loc' },
              { label: 'USB CONNECTED', value: String(usbConnected), sublabel: 'Autorun blocked' },
              { label: 'VAULTS', value: String(vaults.length), sublabel: allLocked ? 'All locked' : 'Some unlocked', deltaTone: allLocked ? 'good' : 'neutral' },
            ]
          : [
              { label: 'NEW ENTRIES', value: '—' },
              { label: 'PERMISSION APPS', value: '—' },
              { label: 'USB CONNECTED', value: '—' },
              { label: 'VAULTS', value: '—' },
            ]
      }
    />
  );
}

const secMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function SecStat({ label, value, hint, bad }: { label: string; value: string; hint?: string; bad?: boolean }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${secMetric} truncate ${bad ? 'text-[var(--status-crit)]' : ''}`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

const secChip = (active: boolean) =>
  `inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs border cursor-pointer transition-colors duration-150 ${
    active
      ? 'bg-[var(--bg-surface-active)] border-[var(--border-strong)] text-[var(--text-primary)]'
      : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
  }`;

/* ───────────────────────── Startup audit ───────────────────────── */

export function StartupAuditPage() {
  const [entries, setEntries] = useState<StartupEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'review'>('all');

  useEffect(() => {
    securityApi.getStartupAudit().then(setEntries);
  }, []);

  const unsigned = (r: StartupEntry) => r.signature !== 'Verified';
  const needsReview = (r: StartupEntry) => r.isNew || unsigned(r);

  const reviewCount = entries.filter(needsReview).length;
  const shown = (filter === 'review' ? entries.filter(needsReview) : entries)
    .slice()
    .sort((a, b) => Number(needsReview(b)) - Number(needsReview(a)));

  return (
    <div className="space-y-6">
      <PageHeader kicker="SECURITY" title="Startup audit" subtitle="Programs that start with Windows. Check anything new or unsigned." />
      <PageStateBoundary>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <SecStat label="Startup entries" value={String(entries.length)} hint="total" />
          <SecStat label="New since last scan" value={String(entries.filter((e) => e.isNew).length)} hint="just added" />
          <SecStat label="Unsigned" value={String(entries.filter(unsigned).length)} hint="unknown publisher" bad={entries.some(unsigned)} />
          <SecStat label="Disabled" value={String(entries.filter((e) => !e.enabled).length)} hint="by you" />
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={secChip(filter === 'all')} onClick={() => setFilter('all')}>
            All <span className="tabular-nums text-[var(--text-tertiary)]">{entries.length}</span>
          </button>
          <button type="button" className={secChip(filter === 'review')} onClick={() => setFilter('review')}>
            Needs review <span className="tabular-nums text-[var(--text-tertiary)]">{reviewCount}</span>
          </button>
        </div>

        <div className="space-y-3">
          {shown.length === 0 && (
            <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">Nothing to review.</Card>
          )}
          {shown.map((r) => {
            const risky = unsigned(r);
            return (
              <Card
                key={r.id}
                className={`flex flex-wrap items-center justify-between gap-4 transition-colors duration-200 hover:border-[var(--border-strong)] ${!r.enabled ? 'opacity-60' : ''}`}
                style={
                  risky
                    ? { borderColor: 'color-mix(in srgb, var(--status-crit) 45%, transparent)' }
                    : r.isNew
                      ? { borderColor: 'color-mix(in srgb, var(--status-warn, #E0A33A) 45%, transparent)' }
                      : undefined
                }
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[14px]">{r.name}</span>
                    {r.isNew && <Pill tone="warning">New</Pill>}
                    <Pill tone={risky ? 'critical' : 'healthy'}>{risky ? r.signature : 'Verified publisher'}</Pill>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">{r.type}</div>
                  <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{r.path}</div>
                </div>
                <Button
                  size="sm"
                  variant={risky && r.enabled ? 'danger' : 'secondary'}
                  disabled={!r.enabled}
                  onClick={() => {
                    setEntries((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: false } : x)));
                    toast.show(`Disabled ${r.name}`);
                  }}
                >
                  {r.enabled ? 'Disable' : 'Disabled'}
                </Button>
              </Card>
            );
          })}
        </div>
      </PageStateBoundary>
    </div>
  );
}

/* ───────────────────────── Permissions ───────────────────────── */

function PermCell({
  icon,
  label,
  value,
  onToggle,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null | undefined;
  onToggle: () => void;
}) {
  const used = !!value;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={used}
      title={used ? `Revoke ${label.toLowerCase()} access` : `Allow ${label.toLowerCase()} access`}
      className={`w-full text-left rounded-[var(--radius-control)] border px-3.5 py-3 transition-colors cursor-pointer ${
        used
          ? 'border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--status-crit)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]'
      }`}
    >
      <div className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)] mb-1.5">
        {icon}
        {label}
      </div>
      <div className={`text-[13px] ${used ? 'font-medium tabular-nums' : 'text-[var(--text-tertiary)]'}`}>
        {value ?? 'No access'}
      </div>
      <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
        {used ? 'last used · click to revoke' : 'click to allow'}
      </div>
    </button>
  );
}

export function PermissionsPage() {
  const [rows, setRows] = useState<PermissionEntry[]>([]);

  useEffect(() => {
    securityApi.getPermissions().then(setRows);
  }, []);

  const withAccess = rows.filter((r) => r.camera || r.microphone || r.location);

  const togglePermission = (id: string, key: 'camera' | 'microphone' | 'location', label: string) => {
    const current = rows.find((x) => x.id === id);
    const granted = !current?.[key];
    setRows((prev) => prev.map((x) => (x.id === id ? { ...x, [key]: x[key] ? null : 'Just now' } : x)));
    toast.show(`${granted ? 'Allowed' : 'Revoked'} ${label.toLowerCase()} for ${current?.app ?? 'App'}`);
  };

  const allowAll = (id: string, app: string) => {
    setRows((prev) =>
      prev.map((x) =>
        x.id === id
          ? { ...x, camera: x.camera ?? 'Just now', microphone: x.microphone ?? 'Just now', location: x.location ?? 'Just now' }
          : x,
      ),
    );
    toast.success(`Allowed all permissions for ${app}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader kicker="SECURITY" title="Permissions" subtitle="Which apps have used your camera, microphone, or location, and when." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SecStat label="Apps with access" value={String(withAccess.length)} hint={`of ${rows.length} apps`} />
        <SecStat label="Camera" value={String(rows.filter((r) => r.camera).length)} hint="apps" />
        <SecStat label="Microphone" value={String(rows.filter((r) => r.microphone).length)} hint="apps" />
        <SecStat label="Location" value={String(rows.filter((r) => r.location).length)} hint="apps" />
      </div>

      <div className="space-y-3">
        {rows.map((r) => {
          const has = !!(r.camera || r.microphone || r.location);
          const allGranted = !!(r.camera && r.microphone && r.location);
          return (
            <Card key={r.id} className="space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-semibold text-[15px]">{r.app}</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" disabled={allGranted} onClick={() => allowAll(r.id, r.app)}>
                    Allow all
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={!has}
                    onClick={() => {
                      setRows((p) => p.map((x) => (x.id === r.id ? { ...x, camera: null, microphone: null, location: null } : x)));
                      toast.show(`Revoked permissions for ${r.app}`);
                    }}
                  >
                    Revoke all
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <PermCell icon={<Camera size={14} />} label="Camera" value={r.camera} onToggle={() => togglePermission(r.id, 'camera', 'Camera')} />
                <PermCell icon={<Mic size={14} />} label="Microphone" value={r.microphone} onToggle={() => togglePermission(r.id, 'microphone', 'Microphone')} />
                <PermCell icon={<MapPin size={14} />} label="Location" value={r.location} onToggle={() => togglePermission(r.id, 'location', 'Location')} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── USB guard ───────────────────────── */

export function UsbPage() {
  const [devices, setDevices] = useState<UsbDevice[]>([]);
  const [config, setConfig] = useState<SecurityConfig | null>(null);
  const [autorunBlock, setAutorunBlock] = useState(true);

  useEffect(() => {
    Promise.all([securityApi.getUsbDevices(), securityApi.getConfig()]).then(([devs, cfg]) => {
      setDevices(devs);
      setConfig(cfg);
      setAutorunBlock(cfg.autorunBlockedDefault);
    });
  }, []);

  const connected = devices.filter((d) => d.status === 'Connected').length;

  return (
    <div className="space-y-6">
      <PageHeader kicker="SECURITY" title="USB guard" subtitle="Drives plugged into this PC, and protection against malicious USB sticks." />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <SecStat label="Connected now" value={String(connected)} hint={`${devices.length} seen in total`} />
        <div className="md:col-span-2">
          <Card padding="sm" className="h-full flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: `color-mix(in srgb, ${autorunBlock ? 'var(--status-good, #3FB67A)' : 'var(--status-warn, #E0A33A)'} 16%, transparent)`,
                  color: autorunBlock ? 'var(--status-good, #3FB67A)' : 'var(--status-warn, #E0A33A)',
                }}
              >
                <Shield size={18} />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-medium">Block USB autorun {autorunBlock ? 'is on' : 'is off'}</div>
                <div className="text-xs text-[var(--text-secondary)]">Stops drives from launching scripts when plugged in.</div>
              </div>
            </div>
            <Toggle checked={autorunBlock} onChange={setAutorunBlock} />
          </Card>
        </div>
      </div>

      <div className="space-y-3">
        {devices.map((r) => {
          const on = r.status === 'Connected';
          return (
            <Card key={r.id} className={`flex flex-wrap items-center justify-between gap-4 ${on ? '' : 'opacity-70'}`}>
              <div className="flex items-center gap-3 min-w-0">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] ${on ? 'text-[var(--status-good,#3FB67A)]' : 'text-[var(--text-tertiary)]'}`}>
                  <Usb size={18} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[14px]">{r.name}</span>
                    <Pill tone={on ? 'healthy' : 'idle'}>{r.status}</Pill>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {r.letter ? `Drive ${r.letter} · ` : ''}Last seen {r.lastSeen}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-tertiary)]">SN {r.serial}</div>
                </div>
              </div>
              {on && r.letter && (
                <Button size="sm" variant="secondary" onClick={() => toast.success(`Safe to remove ${r.letter}`)}>
                  Safe eject
                </Button>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[12px] text-[var(--text-tertiary)] mb-1">Repair tool</div>
          <div className="text-[14px] font-semibold">Fix hidden files from a shortcut virus</div>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1">
            Makes hidden files visible again on USB drives and removes the fake shortcuts.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          iconLeft={<Shield size={14} />}
          disabled={!config}
          onClick={() => toast.success(`No hidden shortcut infections found on ${config?.usbScanDrive ?? 'USB drive'}`)}
        >
          {config ? `Scan USB ${config.usbScanDrive}` : 'Scan USB'}
        </Button>
      </Card>
    </div>
  );
}

/* ───────────────────────── Vault ───────────────────────── */

export function VaultPage() {
  const [vaults, setVaults] = useState<VaultFolder[]>([]);
  const [config, setConfig] = useState<SecurityConfig | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    Promise.all([securityApi.getVaults(), securityApi.getConfig()]).then(([vl, cfg]) => {
      setVaults(vl);
      setConfig(cfg);
    });
  }, []);

  const totalBytes = vaults.reduce((a, v) => a + v.sizeBytes, 0);
  const lockedCount = vaults.filter((v) => v.locked).length;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SECURITY"
        title="Vault"
        subtitle="Password-locked folders that stay hidden from search."
        actions={<Button variant="primary" onClick={() => setModalOpen(true)}>Create vault</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SecStat label="Vaults" value={String(vaults.length)} hint="on this PC" />
        <SecStat label="Locked" value={`${lockedCount}/${vaults.length}`} hint={lockedCount === vaults.length ? 'all protected' : 'some are open'} bad={lockedCount < vaults.length} />
        <SecStat label="Protected data" value={formatBytes(totalBytes)} hint="across all vaults" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vaults.map((v) => (
          <Card key={v.id} className="space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: `color-mix(in srgb, ${v.locked ? 'var(--text-secondary)' : 'var(--status-good, #3FB67A)'} 14%, transparent)`,
                    color: v.locked ? 'var(--text-secondary)' : 'var(--status-good, #3FB67A)',
                  }}
                >
                  {v.locked ? <Lock size={18} /> : <Unlock size={18} />}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-[15px] truncate">{v.name}</div>
                  <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{v.path}</div>
                </div>
              </div>
              <Pill tone={v.locked ? 'idle' : 'healthy'}>{v.locked ? 'Locked' : 'Unlocked'}</Pill>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-[12px] text-[var(--text-secondary)] tabular-nums">
                <span>{v.fileCount} files</span>
                <span>{formatBytes(v.sizeBytes)}</span>
              </div>
              <SegmentedProgress
                value={totalBytes ? (v.sizeBytes / totalBytes) * 100 : 0}
                tone={v.locked ? 'default' : 'good'}
                segments={24}
              />
              <div className="text-[11px] text-[var(--text-tertiary)]">Share of all vault data</div>
            </div>

            <Button
              size="sm"
              variant={v.locked ? 'secondary' : 'primary'}
              className="w-full"
              onClick={() => {
                setVaults((p) => p.map((x) => (x.id === v.id ? { ...x, locked: !x.locked } : x)));
                toast.show(v.locked ? `Unlocked ${v.name} (simulated)` : `Locked ${v.name}`);
              }}
            >
              {v.locked ? 'Unlock vault' : 'Lock vault'}
            </Button>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create local vault"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!newName.trim()) return;
                setVaults((p) => [
                  ...p,
                  {
                    id: `vl_${Date.now()}`,
                    name: newName,
                    path: `${config?.vaultRootPath ?? ''}\\${newName}`,
                    sizeBytes: 0,
                    fileCount: 0,
                    locked: true,
                    lastAccessed: 'Just now',
                  },
                ]);
                setNewName('');
                setModalOpen(false);
                toast.success('Vault created (simulated)');
              }}
            >
              Create
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input placeholder="Vault name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Input type="password" placeholder="Master password" />
        </div>
      </Modal>
    </div>
  );
}
