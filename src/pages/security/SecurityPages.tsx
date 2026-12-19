import { useEffect, useState } from 'react';
import { Lock, Unlock, Shield } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, Toggle } from '../../components/ui';
import { DataTable } from '../../components/data';
import { securityApi } from '../../api/security';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { PermissionEntry, StartupEntry, UsbDevice, VaultFolder } from '../../types';

export function SecurityLandingPage() {
  return (
    <SectionLanding
      groupId="security"
      subtitle="Audit startup persistence, review device permissions, guard USB drives, and lock sensitive folders."
      stats={[
        { label: 'NEW ENTRIES', value: '2', delta: 'Since last scan', deltaTone: 'bad' },
        { label: 'PERMISSION APPS', value: '4', sublabel: 'Cam / Mic / Loc' },
        { label: 'USB CONNECTED', value: '2', sublabel: 'Autorun blocked' },
        { label: 'VAULTS', value: '2', sublabel: 'All locked', deltaTone: 'good' },
      ]}
    />
  );
}

export function StartupAuditPage() {
  const [entries, setEntries] = useState<StartupEntry[]>([]);

  useEffect(() => {
    securityApi.getStartupAudit().then(setEntries);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SECURITY" title="Startup audit" subtitle="Inspect registry run keys, scheduled tasks, and unsigned entries." />
      <PageStateBoundary>
        <DataTable
          rows={entries}
          getRowId={(r) => r.id}
          columns={[
            {
              id: 'name',
              header: 'Entry',
              cell: (r) => (
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{r.name}</span>
                    {r.isNew && <Pill tone="warning">New</Pill>}
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-tertiary)]">{r.path}</div>
                </div>
              ),
            },
            { id: 'type', header: 'Type', cell: (r) => r.type },
            { id: 'sig', header: 'Signature', cell: (r) => <Pill tone={r.signature === 'Verified' ? 'healthy' : 'critical'}>{r.signature}</Pill> },
            {
              id: 'act',
              header: '',
              align: 'right',
              cell: (r) => (
                <Button size="sm" variant="secondary" disabled={!r.enabled} onClick={() => { setEntries((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: false } : x))); toast.show(`Disabled ${r.name}`); }}>
                  {r.enabled ? 'Disable' : 'Disabled'}
                </Button>
              ),
            },
          ]}
        />
      </PageStateBoundary>
    </div>
  );
}

export function PermissionsPage() {
  const [rows, setRows] = useState<PermissionEntry[]>([]);

  useEffect(() => {
    securityApi.getPermissions().then(setRows);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SECURITY" title="Permissions" subtitle="Last access timestamps for camera, microphone, and location." />
      <DataTable
        rows={rows}
        getRowId={(r) => r.id}
        columns={[
          { id: 'app', header: 'App', cell: (r) => <span className="font-medium">{r.app}</span> },
          { id: 'cam', header: 'Camera', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.camera ?? '—'}</span> },
          { id: 'mic', header: 'Microphone', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.microphone ?? '—'}</span> },
          { id: 'loc', header: 'Location', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.location ?? '—'}</span> },
          { id: 'act', header: '', align: 'right', cell: (r) => <Button size="sm" variant="danger" onClick={() => { setRows((p) => p.map((x) => (x.id === r.id ? { ...x, camera: null, microphone: null, location: null } : x))); toast.show(`Revoked permissions for ${r.app}`); }}>Revoke all</Button> },
        ]}
      />
    </div>
  );
}

export function UsbPage() {
  const [devices, setDevices] = useState<UsbDevice[]>([]);
  const [autorunBlock, setAutorunBlock] = useState(true);

  useEffect(() => {
    securityApi.getUsbDevices().then(setDevices);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SECURITY" title="USB guard" subtitle="Connected removable media, autorun protection, and shortcut repair." />
      <Card padding="sm" className="flex items-center justify-between">
        <div>
          <div className="text-sm font-medium">Block USB autorun</div>
          <div className="text-xs text-[var(--text-secondary)]">Prevents removable drives from launching scripts on plug-in.</div>
        </div>
        <Toggle checked={autorunBlock} onChange={setAutorunBlock} />
      </Card>
      <DataTable
        rows={devices}
        getRowId={(r) => r.id}
        columns={[
          { id: 'name', header: 'Device', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="font-mono text-[10px] text-[var(--text-tertiary)]">SN {r.serial}</div></div> },
          { id: 'status', header: 'Status', cell: (r) => <Pill tone={r.status === 'Connected' ? 'healthy' : 'idle'}>{r.status}</Pill> },
          { id: 'seen', header: 'Last seen', cell: (r) => <span className="font-mono text-xs">{r.lastSeen}</span> },
          { id: 'act', header: '', align: 'right', cell: (r) => r.status === 'Connected' && r.letter ? <Button size="sm" variant="secondary" onClick={() => toast.success(`Safe to remove ${r.letter}`)}>Safe eject</Button> : null },
        ]}
      />
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono-label">REPAIR TOOL</div>
          <div className="text-sm font-semibold mt-1">Fix hidden files from shortcut virus</div>
          <p className="text-xs text-[var(--text-secondary)]">Restores hidden attributes on removable drives and removes malicious .lnk stubs.</p>
        </div>
        <Button size="sm" variant="secondary" iconLeft={<Shield size={14} />} onClick={() => toast.success('No hidden shortcut infections found on E:')}>
          Scan USB E:
        </Button>
      </Card>
    </div>
  );
}

export function VaultPage() {
  const [vaults, setVaults] = useState<VaultFolder[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    securityApi.getVaults().then(setVaults);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SECURITY"
        title="Vault"
        subtitle="Password-locked local folders kept hidden from indexing."
        actions={<Button variant="primary" onClick={() => setModalOpen(true)}>Create vault</Button>}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vaults.map((v) => (
          <Card key={v.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold">
                {v.locked ? <Lock size={15} /> : <Unlock size={15} className="text-[var(--status-good)]" />}
                <span>{v.name}</span>
              </div>
              <Pill tone={v.locked ? 'idle' : 'healthy'}>{v.locked ? 'Locked' : 'Unlocked'}</Pill>
            </div>
            <div className="font-mono text-[11px] text-[var(--text-tertiary)]">{v.path}</div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)] text-xs">
              <span className="font-mono text-[var(--text-secondary)]">{v.fileCount} files · {formatBytes(v.sizeBytes)}</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setVaults((p) => p.map((x) => (x.id === v.id ? { ...x, locked: !x.locked } : x)));
                  toast.show(v.locked ? `Unlocked ${v.name} (simulated)` : `Locked ${v.name}`);
                }}
              >
                {v.locked ? 'Unlock' : 'Lock'}
              </Button>
            </div>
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
                setVaults((p) => [...p, { id: `vl_${Date.now()}`, name: newName, path: `C:\\Users\\alex\\Vaults\\${newName}`, sizeBytes: 0, fileCount: 0, locked: true, lastAccessed: 'Just now' }]);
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
