import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, SegmentedControl, Select, Toggle } from '../../components/ui';
import { DataTable } from '../../components/data';
import { automationApi } from '../../api/automation';
import { useVfsStore } from '../../mock/files/vfs';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { ActionLogEntry, AutomationRule, PowerProfile } from '../../types';

export function AutomationLandingPage() {
  return (
    <SectionLanding
      groupId="automation"
      subtitle="Automate routine cleanups, profile switches, and proactive alerts."
      stats={[
        { label: 'ACTIVE RULES', value: '2', sublabel: 'of 3' },
        { label: 'ACTIVE PROFILE', value: 'Work', deltaTone: 'good' },
        { label: 'MAINTENANCE', value: 'Sun 20:00', sublabel: 'weekly' },
        { label: 'ALERT GUARDS', value: '5', sublabel: 'enabled' },
      ]}
    />
  );
}

export function AutomationRulesPage() {
  const [rules, setRules] = useState<AutomationRule[]>([]);

  useEffect(() => {
    automationApi.getRules().then(setRules);
  }, []);

  const templates: Omit<AutomationRule, 'id' | 'enabled' | 'lastTriggered'>[] = [
    {
      name: 'Clean junk when free space under 10 GB',
      trigger: 'disk.free_gb < 10',
      condition: 'system.idle',
      action: 'Run Safe Junk Cleanup',
    },
    {
      name: 'Pause updaters on metered network',
      trigger: 'network.metered == true',
      condition: 'always',
      action: 'Block background updaters',
    },
    {
      name: 'Archive old installers monthly',
      trigger: 'schedule.monthly',
      condition: 'downloads.age_days > 30',
      action: 'Move .exe/.msi to Archive',
    },
  ];

  const addTemplate = (tpl: Omit<AutomationRule, 'id' | 'enabled' | 'lastTriggered'>) => {
    setRules((prev) => [
      ...prev,
      { ...tpl, id: `rule-${Date.now()}`, enabled: true, lastTriggered: 'Never' },
    ]);
    toast.success('Rule added from template', tpl.name);
  };

  return (
    <div className="space-y-6">
      <PageHeader kicker="AUTOMATION" title="Rules" subtitle="Trigger-condition-action workflows." />
      <div className="space-y-3">
        {rules.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">{r.name}</span>
                <Pill tone={r.enabled ? 'healthy' : 'idle'}>{r.enabled ? 'Active' : 'Paused'}</Pill>
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                If <span className="font-mono">{r.trigger}</span> and <span className="font-mono">{r.condition}</span> → {r.action}
              </div>
            </div>
            <Toggle
              checked={r.enabled}
              onChange={(v) => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))}
            />
          </Card>
        ))}
      </div>

      <Card className="space-y-3">
        <div className="font-mono-label">TEMPLATE GALLERY</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {templates.map((tpl) => {
            const exists = rules.some((r) => r.name === tpl.name);
            return (
              <div
                key={tpl.name}
                className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-medium">{tpl.name}</div>
                  <div className="text-[11px] font-mono text-[var(--text-tertiary)]">{tpl.trigger}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{tpl.action}</div>
                </div>
                <Button size="sm" variant="secondary" disabled={exists} onClick={() => addTemplate(tpl)}>
                  {exists ? 'Added' : 'Use template'}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export function MaintenancePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AUTOMATION"
        title="Weekly maintenance"
        subtitle="Runs every Sunday at 20:00 when idle on AC power."
        actions={<Button variant="primary" onClick={() => toast.success('Maintenance routine finished', 'Freed 2.4 GB (simulated).')}>Run now</Button>}
      />
      <Card className="divide-y divide-[var(--border-hairline)]">
        {[
          'Clear Windows temporary files & browser caches',
          'Scan Downloads for duplicate archives',
          'Re-check blocked auto-updater scheduled tasks',
          'Capture SMART health & battery wear snapshot',
        ].map((step) => (
          <div key={step} className="py-3 flex items-center justify-between text-sm">
            <span>{step}</span>
            <Pill tone="healthy">Enabled</Pill>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ProfilesPage() {
  const [profiles, setProfiles] = useState<PowerProfile[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [changesText, setChangesText] = useState('');

  useEffect(() => {
    automationApi.getProfiles().then(setProfiles);
  }, []);

  const handleCreate = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.warning('Enter a profile name');
      return;
    }
    const changes = changesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const created: PowerProfile = {
      id: `profile-${Date.now()}`,
      name: trimmedName,
      description: description.trim() || 'Custom user profile.',
      changes: changes.length > 0 ? changes : ['Keep balanced power plan'],
      active: false,
    };
    setProfiles((prev) => [...prev, created]);
    setName('');
    setDescription('');
    setChangesText('');
    setCreateOpen(false);
    toast.success(`Created ${trimmedName} profile`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AUTOMATION"
        title="Profiles"
        subtitle="One-click presets that tune power, sync, and network guards."
        actions={<Button variant="primary" onClick={() => setCreateOpen(true)}>Create profile</Button>}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {profiles.map((p) => (
          <Card key={p.id} className={`flex flex-col justify-between gap-4 ${p.active ? 'border-[var(--border-strong)]' : ''}`}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[16px] font-semibold">{p.name}</span>
                {p.active && <Pill tone="running">Active</Pill>}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{p.description}</p>
              <ul className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                {p.changes.map((ch) => (
                  <li key={ch}>· {ch}</li>
                ))}
              </ul>
            </div>
            <Button
              variant={p.active ? 'secondary' : 'primary'}
              disabled={p.active}
              onClick={() => {
                setProfiles((prev) => prev.map((x) => ({ ...x, active: x.id === p.id })));
                toast.success(`${p.name} profile activated`);
              }}
            >
              {p.active ? 'Active' : 'Activate'}
            </Button>
          </Card>
        ))}
      </div>
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create profile"
        subtitle="Bundle power, background app, and network preferences into a reusable preset."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreate}>Save profile</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Travel Hotspot" autoFocus />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Description</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Minimize battery and mobile data usage" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Changes (one per line)</label>
            <textarea
              value={changesText}
              onChange={(e) => setChangesText(e.target.value)}
              rows={3}
              placeholder={'Block background updaters\nCap display brightness at 60%\nPause cloud sync'}
              className="w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AlertsConfigPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="AUTOMATION" title="Alert thresholds" subtitle="Receive quiet notifications when metrics cross safe limits." />
      <Card className="space-y-4">
        {[
          { label: 'Low free disk space (C:)', val: '20', unit: '%' },
          { label: 'Sustained CPU load', val: '85', unit: '%' },
          { label: 'SSD / CPU temperature', val: '75', unit: '°C' },
          { label: 'Daily data usage cap', val: '3.0', unit: 'GB' },
        ].map((row) => (
          <div key={row.label} className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-[var(--border-hairline)] last:border-b-0">
            <span className="text-sm font-medium">{row.label}</span>
            <div className="flex items-center gap-2">
              <Input defaultValue={row.val} mono className="w-20" />
              <span className="font-mono text-xs text-[var(--text-secondary)] w-6">{row.unit}</span>
              <Select defaultValue="Toast">
                <option>Toast</option>
                <option>Windows notification</option>
                <option>Silent log</option>
              </Select>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ReportsLandingPage() {
  return (
    <SectionLanding
      groupId="reports"
      subtitle="Audit every operation performed by DiskPilot and export formatted summaries."
      stats={[
        { label: 'LOGGED ACTIONS', value: '5', sublabel: 'last 7 days' },
        { label: 'SPACE RECLAIMED', value: '3.5 GB', sublabel: 'this week' },
        { label: 'UNDOABLE', value: '2', sublabel: 'batches' },
        { label: 'FORMATS', value: '3', sublabel: 'PDF · CSV · HTML' },
      ]}
    />
  );
}

export function ActionLogPage() {
  const [log, setLog] = useState<ActionLogEntry[]>([]);
  const [opFilter, setOpFilter] = useState<'All' | 'Clean' | 'Move' | 'Block' | 'Delete' | 'VFS'>('All');
  const vfsHistory = useVfsStore((s) => s.history);
  const undoToEntry = useVfsStore((s) => s.undoToEntry);

  useEffect(() => {
    automationApi.getActionLog().then(setLog);
  }, []);

  type Row = {
    id: string;
    timestamp: string;
    operation: string;
    source: string;
    sizeBytes: number;
    status: string;
    undoable: boolean;
    irreversible?: boolean;
    isVfs?: boolean;
  };

  const merged: Row[] = [
    ...vfsHistory.map((h) => ({
      id: h.id,
      timestamp: h.timestamp,
      operation: h.operation,
      source: h.label,
      sizeBytes: h.sizeBytes,
      status: h.irreversible ? 'Irreversible' : h.undone ? 'Undone' : 'Completed',
      undoable: h.undoable && !h.undone && !h.irreversible,
      irreversible: h.irreversible,
      isVfs: true,
    })),
    ...log.map((l) => ({
      id: l.id,
      timestamp: l.timestamp,
      operation: l.operation,
      source: l.source,
      sizeBytes: l.sizeBytes,
      status: l.status,
      undoable: l.undoable && l.status === 'Completed',
    })),
  ];

  const filtered =
    opFilter === 'All'
      ? merged
      : opFilter === 'VFS'
        ? merged.filter((r) => r.isVfs)
        : merged.filter((r) => r.operation.toLowerCase().includes(opFilter.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="REPORTS"
        title="Action log"
        subtitle="Audit trail of every cleanup, move, block, Explorer action, and irreversible shred."
        actions={
          <SegmentedControl
            size="sm"
            value={opFilter}
            onChange={setOpFilter}
            options={[
              { value: 'All', label: 'All' },
              { value: 'VFS', label: 'Explorer' },
              { value: 'Clean', label: 'Clean' },
              { value: 'Move', label: 'Move' },
              { value: 'Delete', label: 'Delete' },
            ]}
          />
        }
      />
      <DataTable
        rows={filtered}
        getRowId={(r) => r.id}
        columns={[
          { id: 'time', header: 'Time', cell: (r) => <span className="font-mono text-xs">{r.timestamp}</span> },
          { id: 'op', header: 'Operation', cell: (r) => <span className="font-medium">{r.operation}</span> },
          { id: 'src', header: 'Source / Summary', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.source}</span> },
          { id: 'size', header: 'Size', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.sizeBytes > 0 ? formatBytes(r.sizeBytes) : '—'}</span> },
          {
            id: 'status',
            header: 'Status',
            cell: (r) => (
              <Pill tone={r.status === 'Completed' ? 'healthy' : r.status === 'Undone' ? 'idle' : 'critical'}>
                {r.status}
              </Pill>
            ),
          },
          {
            id: 'undo',
            header: '',
            align: 'right',
            cell: (r) =>
              !r.irreversible && r.undoable ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (r.isVfs) {
                      undoToEntry(r.id);
                    } else {
                      setLog((p) => p.map((x) => (x.id === r.id ? { ...x, status: 'Undone', undoable: false } : x)));
                    }
                    toast.success('Action reverted', r.operation);
                  }}
                >
                  Undo
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function ExportPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="REPORTS" title="Export" subtitle="Bundle system diagnostics, storage reports, or audit logs." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { fmt: 'PDF Report', desc: 'Formatted executive summary of hardware, health, and cleanup opportunities.' },
          { fmt: 'CSV Data', desc: 'Raw tabular dump suitable for spreadsheets or fleet auditing.' },
          { fmt: 'HTML Snapshot', desc: 'Self-contained offline document with inline charts.' },
        ].map((f) => (
          <Card key={f.fmt} className="flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[15px] font-semibold">{f.fmt}</div>
              <p className="text-xs text-[var(--text-secondary)]">{f.desc}</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => toast.success(`Generated ${f.fmt} (simulated)`)}>
              Generate
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
