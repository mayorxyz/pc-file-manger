import { useEffect, useState } from 'react';
import { ArrowRight, CalendarClock, Check, FileSpreadsheet, FileText, Globe } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, SegmentedControl, Select, Toggle } from '../../components/ui';
import { DataTable } from '../../components/data';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { automationApi } from '../../api/automation';
import { useVfsStore } from '../../store/vfs';
import { useActionLogStore } from '../../store/actionLog';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type {
  ActionLogEntry,
  AlertThresholdItem,
  AutomationRule,
  AutomationRuleTemplate,
  ExportFormatOption,
  MaintenanceConfig,
  PowerProfile,
} from '../../types';

const autoMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function AutoStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${autoMetric} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

export function AutomationLandingPage() {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [profiles, setProfiles] = useState<PowerProfile[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceConfig | null>(null);
  const [thresholds, setThresholds] = useState<AlertThresholdItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      automationApi.getRules(),
      automationApi.getProfiles(),
      automationApi.getMaintenanceConfig(),
      automationApi.getAlertThresholds(),
    ]).then(([r, p, m, t]) => {
      setRules(r);
      setProfiles(p);
      setMaintenance(m);
      setThresholds(t);
      setLoaded(true);
    });
  }, []);

  const activeRules = rules.filter((r) => r.enabled).length;
  const activeProfile = profiles.find((p) => p.active);

  return (
    <SectionLanding
      groupId="automation"
      cardLayout="list"
      subtitle="Automate routine cleanups, profile switches, and proactive alerts."
      stats={
        loaded
          ? [
              { label: 'ACTIVE RULES', value: String(activeRules), sublabel: `of ${rules.length}` },
              { label: 'ACTIVE PROFILE', value: activeProfile?.name ?? '—', deltaTone: 'good' },
              { label: 'MAINTENANCE', value: maintenance?.scheduleShort ?? '—', sublabel: 'weekly' },
              { label: 'ALERT GUARDS', value: String(thresholds.length), sublabel: 'enabled' },
            ]
          : [
              { label: 'ACTIVE RULES', value: '—' },
              { label: 'ACTIVE PROFILE', value: '—' },
              { label: 'MAINTENANCE', value: '—' },
              { label: 'ALERT GUARDS', value: '—' },
            ]
      }
    />
  );
}

export function ReportsLandingPage() {
  const [log, setLog] = useState<ActionLogEntry[]>([]);
  const [formats, setFormats] = useState<ExportFormatOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const vfsHistory = useVfsStore((s) => s.history);

  useEffect(() => {
    Promise.all([automationApi.getActionLog(), automationApi.getExportFormats()]).then(([l, f]) => {
      setLog(l);
      setFormats(f);
      setLoaded(true);
    });
  }, []);

  const totalActions = log.length + vfsHistory.length;
  const reclaimedBytes =
    log.filter((l) => l.status === 'Completed').reduce((a, l) => a + l.sizeBytes, 0) +
    vfsHistory.filter((h) => !h.undone && !h.irreversible).reduce((a, h) => a + h.sizeBytes, 0);
  const undoableCount =
    log.filter((l) => l.undoable && l.status === 'Completed').length +
    vfsHistory.filter((h) => h.undoable && !h.undone && !h.irreversible).length;

  return (
    <SectionLanding
      groupId="reports"
      cardLayout="list"
      subtitle="Audit every operation performed by DiskPilot and export formatted summaries."
      stats={
        loaded
          ? [
              { label: 'LOGGED ACTIONS', value: String(totalActions), sublabel: 'last 7 days' },
              { label: 'SPACE RECLAIMED', value: formatBytes(reclaimedBytes), sublabel: 'completed' },
              { label: 'UNDOABLE', value: String(undoableCount), sublabel: 'batches' },
              { label: 'FORMATS', value: String(formats.length), sublabel: formats.map((f) => f.tag).join(' · ') },
            ]
          : [
              { label: 'LOGGED ACTIONS', value: '—' },
              { label: 'SPACE RECLAIMED', value: '—' },
              { label: 'UNDOABLE', value: '—' },
              { label: 'FORMATS', value: '—' },
            ]
      }
    />
  );
}

/* ───────────────────────── Rules ───────────────────────── */

function FlowStep({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0 flex-1 rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-3.5 py-2.5">
      <div className="text-[11px] text-[var(--text-tertiary)] mb-1">{label}</div>
      <div className={`text-[13px] truncate ${mono ? 'font-mono' : 'font-medium'}`}>{value}</div>
    </div>
  );
}

export function AutomationRulesPage() {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [templates, setTemplates] = useState<AutomationRuleTemplate[]>([]);

  useEffect(() => {
    Promise.all([automationApi.getRules(), automationApi.getRuleTemplates()]).then(([r, t]) => {
      setRules(r);
      setTemplates(t);
    });
  }, []);

  const addTemplate = (tpl: AutomationRuleTemplate) => {
    setRules((prev) => [
      ...prev,
      { ...tpl, id: `rule-${Date.now()}`, enabled: true, lastTriggered: 'Never' },
    ]);
    toast.success('Rule added from template', tpl.name);
  };

  const active = rules.filter((r) => r.enabled).length;

  return (
    <div className="space-y-6">
      <PageHeader kicker="AUTOMATION" title="Rules" subtitle="Tell the app what to do automatically: when something happens, then take an action." />

      <div className="grid grid-cols-3 gap-3">
        <AutoStat label="Active" value={String(active)} hint="running" />
        <AutoStat label="Paused" value={String(rules.length - active)} hint="turned off" />
        <AutoStat label="Total rules" value={String(rules.length)} />
      </div>

      <div className="space-y-3">
        {rules.map((r) => (
          <Card key={r.id} className={`space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)] ${r.enabled ? '' : 'opacity-70'}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[15px]">{r.name}</span>
                <Pill tone={r.enabled ? 'healthy' : 'idle'}>{r.enabled ? 'Active' : 'Paused'}</Pill>
              </div>
              <Toggle
                checked={r.enabled}
                onChange={(v) => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))}
              />
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <FlowStep label="When" value={r.trigger} mono />
              <ArrowRight size={14} className="hidden md:block shrink-0 text-[var(--text-tertiary)]" />
              <FlowStep label="And" value={r.condition} mono />
              <ArrowRight size={14} className="hidden md:block shrink-0 text-[var(--text-tertiary)]" />
              <FlowStep label="Then" value={r.action} />
            </div>

            <div className="text-[12px] text-[var(--text-tertiary)]">Last ran: {r.lastTriggered}</div>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <div>
          <div className="text-[14px] font-semibold">Start from a template</div>
          <div className="text-xs text-[var(--text-secondary)]">Ready-made rules you can add in one click.</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {templates.map((tpl) => {
            const exists = rules.some((r) => r.name === tpl.name);
            return (
              <Card key={tpl.name} className="flex flex-col justify-between gap-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
                <div className="space-y-2">
                  <div className="text-[14px] font-medium">{tpl.name}</div>
                  <div className="text-[13px] text-[var(--text-secondary)]">Then: {tpl.action}</div>
                  <div className="text-[11px] font-mono text-[var(--text-tertiary)]">{tpl.trigger}</div>
                </div>
                <Button size="sm" variant={exists ? 'secondary' : 'primary'} disabled={exists} onClick={() => addTemplate(tpl)}>
                  {exists ? 'Added' : 'Use template'}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Maintenance ───────────────────────── */

export function MaintenancePage() {
  const [config, setConfig] = useState<MaintenanceConfig | null>(null);

  useEffect(() => {
    automationApi.getMaintenanceConfig().then(setConfig);
  }, []);

  if (!config) {
    return (
      <div className="space-y-6">
        <PageHeader kicker="AUTOMATION" title="Weekly maintenance" subtitle="A routine clean-up that runs on its own." />
        <Card className="py-12 text-center text-xs text-[var(--text-tertiary)]">Loading maintenance schedule…</Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AUTOMATION"
        title="Weekly maintenance"
        subtitle="A routine clean-up that runs on its own."
        actions={
          <Button
            variant="primary"
            onClick={() => toast.success('Maintenance routine finished', `Freed ${config.estimatedReclaimGB} GB (simulated).`)}
          >
            Run now
          </Button>
        }
      />

      <Card className="flex flex-wrap items-center gap-4">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
          style={{
            background: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
            color: 'var(--accent-primary)',
          }}
        >
          <CalendarClock size={22} />
        </span>
        <div className="min-w-0">
          <div className="text-[12px] text-[var(--text-tertiary)] mb-1">Next run</div>
          <div className={autoMetric}>{config.scheduleLabel}</div>
          <div className="text-[13px] text-[var(--text-secondary)] mt-1.5">{config.conditionNote}</div>
        </div>
      </Card>

      <div className="space-y-3">
        <div className="text-[14px] font-semibold">What it does ({config.steps.length} steps)</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {config.steps.map((step, i) => (
            <Card key={step} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--bg-surface-active)] text-[12px] tabular-nums text-[var(--text-secondary)]">
                  {i + 1}
                </span>
                <span className="text-[13px]">{step}</span>
              </div>
              <Pill tone="healthy">On</Pill>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Profiles ───────────────────────── */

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
        subtitle="Switch your whole setup with one click, such as Work, Battery saver, or Gaming."
        actions={<Button variant="primary" onClick={() => setCreateOpen(true)}>Create profile</Button>}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {profiles.map((p) => (
          <Card
            key={p.id}
            className="flex flex-col justify-between gap-5 transition-colors duration-200 hover:border-[var(--border-strong)]"
            style={p.active ? { borderColor: 'color-mix(in srgb, var(--accent-primary) 60%, transparent)' } : undefined}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[17px] font-semibold tracking-[-0.02em]">{p.name}</span>
                {p.active && <Pill tone="running">In use</Pill>}
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">{p.description}</p>
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                <div className="text-[11px] text-[var(--text-tertiary)]">What changes</div>
                <ul className="space-y-2">
                  {p.changes.map((ch) => (
                    <li key={ch} className="flex items-start gap-2 text-[13px] text-[var(--text-secondary)]">
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent-primary)]" />
                      {ch}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Button
              variant={p.active ? 'secondary' : 'primary'}
              disabled={p.active}
              onClick={() => {
                setProfiles((prev) => prev.map((x) => ({ ...x, active: x.id === p.id })));
                toast.success(`${p.name} profile activated`);
              }}
            >
              {p.active ? 'Currently active' : 'Switch to this profile'}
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

/* ───────────────────────── Alert thresholds ───────────────────────── */

export function AlertsConfigPage() {
  const [rows, setRows] = useState<AlertThresholdItem[]>([]);

  useEffect(() => {
    automationApi.getAlertThresholds().then(setRows);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="AUTOMATION" title="Alert thresholds" subtitle="Get a quiet heads-up when something crosses a safe limit." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {rows.map((row) => {
          const n = parseFloat(row.val);
          const pct = Number.isFinite(n) ? Math.min(100, Math.max(0, (n / row.max) * 100)) : 0;
          return (
            <Card key={row.id} className="space-y-4 transition-colors duration-200 hover:border-[var(--border-strong)]">
              <div>
                <div className="text-[14px] font-semibold">{row.label}</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">{row.hint}</div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={autoMetric}>{row.val || '0'}<span className="text-[0.65em] text-[var(--text-secondary)]"> {row.unit}</span></span>
                  <span className="text-[11px] text-[var(--text-tertiary)] tabular-nums">scale 0 to {row.max} {row.unit}</span>
                </div>
                <SegmentedProgress value={pct} segments={30} tone="warn" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={row.val}
                  onChange={(e) => setRows((p) => p.map((x) => (x.id === row.id ? { ...x, val: e.target.value } : x)))}
                  mono
                  className="w-24"
                />
                <span className="font-mono text-xs text-[var(--text-secondary)] w-6">{row.unit}</span>
                <Select
                  value={row.channel}
                  onChange={(e) => setRows((p) => p.map((x) => (x.id === row.id ? { ...x, channel: e.target.value } : x)))}
                >
                  <option>Toast</option>
                  <option>Windows notification</option>
                  <option>Silent log</option>
                </Select>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Action log ───────────────────────── */

export function ActionLogPage() {
  const [log, setLog] = useState<ActionLogEntry[]>([]);
  const [opFilter, setOpFilter] = useState<'All' | 'Clean' | 'Move' | 'Block' | 'Delete' | 'VFS'>('All');
  const vfsHistory = useVfsStore((s) => s.history);
  const undoToEntry = useVfsStore((s) => s.undoToEntry);
  const storeEntries = useActionLogStore((s) => s.entries);
  const undoStoreEntry = useActionLogStore((s) => s.undoEntry);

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
    isStore?: boolean;
  };

  const merged: Row[] = [
    ...storeEntries.map((l) => ({
      id: l.id,
      timestamp: l.timestamp,
      operation: l.operation,
      source: l.source,
      sizeBytes: l.sizeBytes,
      status: l.status,
      undoable: l.undoable && l.status === 'Completed',
      isStore: true,
    })),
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

  const reclaimed = merged.filter((r) => r.status === 'Completed').reduce((a, r) => a + r.sizeBytes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="REPORTS"
        title="Action log"
        subtitle="A record of everything the app has done, with undo where possible."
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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <AutoStat label="Actions logged" value={String(merged.length)} hint="all time" />
        <AutoStat label="Can be undone" value={String(merged.filter((r) => !r.irreversible && r.undoable).length)} hint="still reversible" />
        <AutoStat label="Space handled" value={formatBytes(reclaimed)} hint="completed actions" />
        <AutoStat label="Permanent" value={String(merged.filter((r) => r.irreversible).length)} hint="cannot be undone" />
      </div>

      <Card className="divide-y divide-[var(--border-hairline)] p-0">
        {filtered.length === 0 && (
          <div className="py-12 text-center text-xs text-[var(--text-tertiary)]">No actions match this filter.</div>
        )}
        {filtered.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-medium">{r.operation}</span>
                <Pill tone={r.status === 'Completed' ? 'healthy' : r.status === 'Undone' ? 'idle' : 'critical'}>{r.status}</Pill>
              </div>
              <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{r.source}</div>
            </div>
            <div className="flex items-center gap-5">
              <div className="text-right">
                <div className="text-[13px] tabular-nums">{r.sizeBytes > 0 ? formatBytes(r.sizeBytes) : '—'}</div>
                <div className="text-[11px] text-[var(--text-tertiary)] tabular-nums">{r.timestamp}</div>
              </div>
              {!r.irreversible && r.undoable ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (r.isStore) {
                      undoStoreEntry(r.id);
                    } else if (r.isVfs) {
                      undoToEntry(r.id);
                    } else {
                      setLog((p) => p.map((x) => (x.id === r.id ? { ...x, status: 'Undone', undoable: false } : x)));
                    }
                    toast.success('Action reverted', r.operation);
                  }}
                >
                  Undo
                </Button>
              ) : (
                <span className="w-[52px]" />
              )}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ───────────────────────── Export ───────────────────────── */

export function ExportPage() {
  const [formats, setFormats] = useState<ExportFormatOption[]>([]);

  useEffect(() => {
    automationApi.getExportFormats().then(setFormats);
  }, []);

  const iconFor = (tag: string) =>
    tag === 'PDF' ? <FileText size={20} /> : tag === 'CSV' ? <FileSpreadsheet size={20} /> : <Globe size={20} />;

  return (
    <div className="space-y-6">
      <PageHeader kicker="REPORTS" title="Export" subtitle="Save your system report as a file. Pick the format that suits you." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {formats.map((f) => (
          <Card key={f.id} className="flex flex-col justify-between gap-5 transition-colors duration-200 hover:border-[var(--border-strong)]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)]"
                  style={{ background: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)', color: 'var(--accent-primary)' }}
                >
                  {iconFor(f.tag)}
                </span>
                <span className="text-[11px] font-mono text-[var(--text-tertiary)]">.{f.tag.toLowerCase()}</span>
              </div>
              <div className="text-[16px] font-semibold tracking-[-0.02em]">{f.fmt}</div>
              <p className="text-[13px] text-[var(--text-secondary)]">{f.desc}</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => toast.success(`Generated ${f.fmt} (simulated)`)}>
              Generate {f.tag}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}