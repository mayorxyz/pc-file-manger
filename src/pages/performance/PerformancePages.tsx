import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, Clock, OctagonX, Play, Square, RotateCw } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, ProgressBar, SegmentedControl, Select, Tabs, Toggle } from '../../components/ui';
import { DataTable, KeyValueList, LiveGraph, UsageBar } from '../../components/data';
import { perfApi } from '../../api/perf';
import { useTickerStore } from '../../store/ticker';
import { toast } from '../../store/toasts';
import { cn } from '../../lib/cn';
import type { AppHistoryRow, AppScreenTime, PerfHardwareSpecs, ProcessItem, ScreenTimeDay, ServiceItem, StartupEntry, UserSession } from '../../types';

export function PerformanceLandingPage() {
  const cpu = useTickerStore((s) => s.cpu);
  const ramPercent = useTickerStore((s) => s.ramPercent);
  const diskActive = useTickerStore((s) => s.diskActive);
  const netDownMbps = useTickerStore((s) => s.netDownMbps);
  const gpu = useTickerStore((s) => s.gpu);
  const batteryPercent = useTickerStore((s) => s.batteryPercent);
  const cpuHistory = useTickerStore((s) => s.cpuHistory);
  const ramHistory = useTickerStore((s) => s.ramHistory);
  const diskHistory = useTickerStore((s) => s.diskHistory);
  const netHistory = useTickerStore((s) => s.netHistory);
  const gpuHistory = useTickerStore((s) => s.gpuHistory);

  const tiles = [
    { label: 'CPU', value: `${cpu}%`, data: cpuHistory, to: '/performance/overview/cpu' },
    { label: 'Memory', value: `${ramPercent}%`, data: ramHistory, to: '/performance/overview/memory' },
    { label: 'Disk 0', value: `${diskActive}%`, data: diskHistory, to: '/performance/overview/disk/c' },
    { label: 'Network', value: `${netDownMbps} Mbps`, data: netHistory, to: '/performance/overview/network' },
    { label: 'GPU', value: `${gpu}%`, data: gpuHistory, to: '/performance/overview/gpu' },
    { label: 'Battery', value: `${batteryPercent}%`, data: cpuHistory.map(() => batteryPercent), to: '/performance/overview/battery' },
  ];

  return (
    <SectionLanding
      groupId="performance"
      cardLayout="list"
      subtitle="Processes, startup impact, and Windows services"
      hero={
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {tiles.map((t) => (
            <Link
              key={t.label}
              to={t.to}
              className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-label">{t.label}</span>
                <span className="font-mono text-xs font-medium tabular-nums">{t.value}</span>
              </div>
              <LiveGraph data={t.data} height={36} />
            </Link>
          ))}
        </div>
      }
    />
  );
}

export function ProcessesPage() {
  const [procs, setProcs] = useState<ProcessItem[]>([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'All' | 'Apps' | 'Background' | 'Windows'>('All');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [selectedPid, setSelectedPid] = useState<number | null>(null);
  const [runOpen, setRunOpen] = useState(false);
  const [taskCmd, setTaskCmd] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    perfApi.getProcesses().then(setProcs);
  }, []);

  const filtered = procs.filter((p) => {
    if (groupFilter !== 'All' && p.group !== groupFilter) return false;
    if (search.trim() && !p.name.toLowerCase().includes(search.toLowerCase()) && !String(p.pid).includes(search)) return false;
    return true;
  });

  const heatClass = (val: number, high: number, med: number) =>
    val >= high ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] font-medium' : val >= med ? 'bg-[var(--bg-surface-hover)]' : '';

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="PERFORMANCE"
        title="Processes"
        subtitle="Active apps, background tasks, and Windows processes."
        actions={
          selectedPid && (
            <Button
              variant="danger"
              size="sm"
              iconLeft={<OctagonX size={14} />}
              onClick={() => {
                const target = procs.find((p) => p.pid === selectedPid);
                setProcs((prev) => prev.filter((p) => p.pid !== selectedPid));
                setSelectedPid(null);
                toast.warning('Process terminated', target ? `${target.name} (PID ${target.pid})` : undefined);
              }}
            >
              End task
            </Button>
          )
        }
      />
      <PageStateBoundary>
        <div className="space-y-4">
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by process name or PID…"
                className="w-64"
              />
              <SegmentedControl
                size="sm"
                value={groupFilter}
                onChange={setGroupFilter}
                options={[
                  { value: 'All', label: 'All' },
                  { value: 'Apps', label: 'Apps' },
                  { value: 'Background', label: 'Background' },
                  { value: 'Windows', label: 'Windows' },
                ]}
              />
            </div>
            <Button size="sm" variant="secondary" onClick={() => setRunOpen(true)}>
              Run new task
            </Button>
          </Card>

          <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] h-10">
                  <th className="px-4 text-left font-mono-label">Name</th>
                  <th className="px-3 text-left font-mono-label">Status</th>
                  <th className="px-3 text-right font-mono-label">CPU</th>
                  <th className="px-3 text-right font-mono-label">Memory</th>
                  <th className="px-3 text-right font-mono-label">Disk</th>
                  <th className="px-3 text-right font-mono-label">Network</th>
                  <th className="px-3 text-right font-mono-label">GPU</th>
                  <th className="px-4 text-left font-mono-label">Power</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <React.Fragment key={p.pid}>
                    <tr
                      onClick={() => setSelectedPid(p.pid)}
                      onDoubleClick={() => navigate(`/performance/processes/${p.pid}`)}
                      style={{ height: 'var(--row-height)' }}
                      className={cn(
                        'border-b border-[var(--border-hairline)] cursor-pointer transition-colors hover:bg-[var(--bg-surface-hover)]',
                        selectedPid === p.pid && 'bg-[var(--bg-surface-active)]',
                      )}
                    >
                      <td className="px-4">
                        <div className="flex items-center gap-1.5">
                          {p.children && p.children.length > 0 ? (
                            <button
                              type="button"
                              aria-label="Toggle child processes"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpanded((s) => ({ ...s, [p.pid]: !s[p.pid] }));
                              }}
                              className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              {expanded[p.pid] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                          ) : (
                            <span className="w-3.5" />
                          )}
                          <div>
                            <Link to={`/performance/processes/${p.pid}`} className="font-medium hover:underline">
                              {p.name}
                            </Link>
                            <span className="font-mono text-[10px] text-[var(--text-tertiary)] ml-2">PID {p.pid}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap">
                          <span
                            aria-hidden="true"
                            className={cn(
                              'w-1.5 h-1.5 rounded-full shrink-0',
                              p.status === 'Running' ? 'bg-[var(--status-good)]' : 'bg-[var(--text-tertiary)]',
                            )}
                          />
                          <span className={p.status === 'Running' ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}>
                            {p.status}
                          </span>
                        </span>
                      </td>
                      <td className={cn('px-3 text-right font-mono text-xs tabular-nums', heatClass(p.cpu, 6, 3))}>
                        {p.cpu.toFixed(1)}%
                      </td>
                      <td className={cn('px-3 text-right font-mono text-xs tabular-nums', heatClass(p.memoryMB, 1200, 600))}>
                        {p.memoryMB} MB
                      </td>
                      <td className="px-3 text-right font-mono text-xs tabular-nums">{p.diskMBs.toFixed(1)} MB/s</td>
                      <td className="px-3 text-right font-mono text-xs tabular-nums">{p.netMbps.toFixed(1)} Mbps</td>
                      <td className="px-3 text-right font-mono text-xs tabular-nums">{p.gpu.toFixed(1)}%</td>
                      <td className="px-4 text-xs text-[var(--text-secondary)]">{p.powerUsage}</td>
                    </tr>
                    {expanded[p.pid] &&
                      p.children?.map((ch) => (
                        <tr key={ch.pid} className="h-9 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                          <td className="pl-12 pr-4">{ch.name} <span className="font-mono text-[10px] text-[var(--text-tertiary)]">PID {ch.pid}</span></td>
                          <td className="px-3">—</td>
                          <td className="px-3 text-right font-mono">{ch.cpu.toFixed(1)}%</td>
                          <td className="px-3 text-right font-mono">{ch.memoryMB} MB</td>
                          <td colSpan={4} />
                        </tr>
                      ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageStateBoundary>
      <Modal
        open={runOpen}
        onClose={() => setRunOpen(false)}
        title="Run new task"
        subtitle="Launch a program, folder, or command (simulated)."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRunOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                toast.success('Task launched (simulated)', taskCmd || 'cmd.exe');
                setTaskCmd('');
                setRunOpen(false);
              }}
            >
              Run
            </Button>
          </>
        }
      >
        <Input value={taskCmd} onChange={(e) => setTaskCmd(e.target.value)} placeholder="e.g. notepad.exe or cmd.exe" mono autoFocus />
      </Modal>
    </div>
  );
}

export function ProcessDetailPage() {
  const { pid } = useParams();
  const [proc, setProc] = useState<ProcessItem | null>(null);
  const [tab, setTab] = useState('overview');
  const cpuHistory = useTickerStore((s) => s.cpuHistory);

  useEffect(() => {
    perfApi.getProcess(Number(pid) || 0).then(setProc);
  }, [pid]);

  if (!proc) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`PROCESS · PID ${proc.pid}`}
        title={proc.name}
        subtitle={proc.path}
        actions={
          <>
            <Button variant="secondary" onClick={() => toast.show('Process suspended', proc.name)}>Suspend</Button>
            <Button variant="danger" onClick={() => toast.warning('Process terminated', proc.name)}>End task</Button>
          </>
        }
        tabs={
          <Tabs
            activeId={tab}
            onChange={setTab}
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'resources', label: 'Resources' },
              { id: 'network', label: 'Network' },
              { id: 'files', label: 'Open handles' },
            ]}
          />
        }
      />
      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <KeyValueList
              items={[
                { key: 'Publisher', value: proc.publisher },
                { key: 'User', value: proc.user, mono: true },
                { key: 'Status', value: proc.status },
                { key: 'Uptime', value: proc.uptime, mono: true },
                { key: 'Threads', value: String(proc.threads), mono: true },
                { key: 'Handles', value: String(proc.handles), mono: true },
              ]}
            />
          </Card>
          <Card className="space-y-3">
            <div className="font-mono-label">COMMAND LINE</div>
            <div className="p-3 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] font-mono text-xs break-all">
              {proc.commandLine}
            </div>
          </Card>
        </div>
      )}
      {tab === 'resources' && (
        <Card className="space-y-3">
          <div className="font-mono-label">CPU UTILIZATION</div>
          <LiveGraph data={cpuHistory} height={180} showGrid />
        </Card>
      )}
      {tab === 'network' && (
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Active throughput: {proc.netMbps.toFixed(1)} Mbps · See Network → Connections for remote hosts.</div>
        </Card>
      )}
      {tab === 'files' && (
        <Card>
          <div className="font-mono text-xs text-[var(--text-secondary)]">{proc.path} (image mapped)</div>
        </Card>
      )}
    </div>
  );
}

export function PerfOverviewPage({ focus = 'cpu' }: { focus?: string }) {
  const navigate = useNavigate();
  const t = useTickerStore();
  const [specs, setSpecs] = useState<PerfHardwareSpecs | null>(null);

  useEffect(() => {
    perfApi.getHardwareSpecs().then(setSpecs);
  }, []);

  const devices = [
    { id: 'cpu', title: 'CPU', sub: `${t.cpu}% · ${t.cpuSpeedGHz} GHz`, data: t.cpuHistory, to: '/performance/overview/cpu' },
    { id: 'memory', title: 'Memory', sub: `${t.ramUsedGB} / ${t.ramTotalGB} GB`, data: t.ramHistory, to: '/performance/overview/memory' },
    { id: 'disk', title: 'Disk 0 (C:)', sub: `${t.diskActive}% · SSD`, data: t.diskHistory, to: '/performance/overview/disk/c' },
    { id: 'gpu', title: 'GPU', sub: `${t.gpu}% · ${t.gpuTempC}°C`, data: t.gpuHistory, to: '/performance/overview/gpu' },
    { id: 'network', title: 'Wi-Fi', sub: `${t.netDownMbps} Mbps down`, data: t.netHistory, to: '/performance/overview/network' },
    { id: 'battery', title: 'Battery', sub: `${t.batteryPercent}% · ${t.batteryDrainW} W`, data: t.batteryHistory, to: '/performance/overview/battery' },
  ];

  const active = devices.find((d) => d.id === focus) ?? devices[0];

  return (
    <div className="space-y-6">
      <PageHeader kicker="PERFORMANCE" title={`Meters · ${active.title}`} subtitle="1-second hardware sampling" />
      <PageStateBoundary>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-3 space-y-2">
            {devices.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => navigate(d.to)}
                className={cn(
                  'w-full text-left p-3 rounded-[var(--radius-card)] border transition-colors cursor-pointer space-y-1.5',
                  d.id === active.id
                    ? 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface-subtle)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium">{d.title}</span>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">{d.sub}</span>
                </div>
                <LiveGraph data={d.data} height={32} />
              </button>
            ))}
          </div>

          <Card className="lg:col-span-9 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="font-mono-label">{active.title.toUpperCase()}</div>
                <div className="text-[28px] font-medium tracking-[-0.02em] tabular-nums">{active.sub}</div>
              </div>
              <Pill tone="running">1s</Pill>
            </div>

            <LiveGraph data={active.data} height={210} showGrid />

            {active.id === 'cpu' && (
              <div className="space-y-4">
                <div className="font-mono-label">LOGICAL PROCESSORS ({specs?.cpuThreads ?? t.coreLoads.length})</div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {t.coreLoads.map((load, i) => (
                    <div key={i} className="p-2 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
                      <div className="flex justify-between font-mono text-[10px] text-[var(--text-tertiary)]">
                        <span>C{i}</span>
                        <span className="text-[var(--text-primary)]">{load}%</span>
                      </div>
                      <ProgressBar value={load} height="sm" className="mt-1.5" />
                    </div>
                  ))}
                </div>
                {specs && (
                  <KeyValueList
                    columns={2}
                    items={[
                      { key: 'Speed', value: `${t.cpuSpeedGHz} GHz`, mono: true },
                      { key: 'Base speed', value: `${specs.cpuBaseGHz.toFixed(2)} GHz`, mono: true },
                      { key: 'Processes / Threads', value: `${specs.cpuProcesses} / ${specs.cpuThreadsCount.toLocaleString()}`, mono: true },
                      { key: 'Handles', value: specs.cpuHandles.toLocaleString(), mono: true },
                      { key: 'Up time', value: specs.cpuUptime, mono: true },
                      { key: 'L1 / L2 / L3 cache', value: specs.cpuCacheSummary, mono: true },
                    ]}
                  />
                )}
              </div>
            )}

            {active.id === 'memory' && specs && (
              <div className="space-y-4">
                <UsageBar
                  total={t.ramTotalGB}
                  formatValue={(v) => `${v.toFixed(1)} GB`}
                  segments={[
                    { label: 'In use', value: t.ramUsedGB, color: 'var(--series-1)' },
                    { label: 'Cached', value: specs.ramCachedGB, color: 'var(--series-2)' },
                    { label: 'Available', value: Math.max(0.2, t.ramTotalGB - t.ramUsedGB), color: 'var(--series-4)' },
                  ]}
                />
                <KeyValueList
                  columns={2}
                  items={[
                    { key: 'In use', value: `${t.ramUsedGB} GB`, mono: true },
                    { key: 'Available', value: `${(t.ramTotalGB - t.ramUsedGB).toFixed(1)} GB`, mono: true },
                    { key: 'Committed', value: `${specs.ramCommittedGB} / ${specs.ramCommitLimitGB.toFixed(1)} GB`, mono: true },
                    { key: 'Cached', value: `${specs.ramCachedGB} GB`, mono: true },
                    { key: 'Speed', value: `${specs.ramSpeedMTs} MT/s`, mono: true },
                    { key: 'Slots used', value: specs.ramSlotsUsed, mono: true },
                  ]}
                />
              </div>
            )}

            {active.id === 'disk' && specs && (
              <KeyValueList
                columns={2}
                items={[
                  { key: 'Active time', value: `${t.diskActive}%`, mono: true },
                  { key: 'Read speed', value: `${t.diskReadMBs} MB/s`, mono: true },
                  { key: 'Write speed', value: `${t.diskWriteMBs} MB/s`, mono: true },
                  { key: 'Avg response', value: `${specs.diskLatencyMs} ms`, mono: true },
                  { key: 'Capacity', value: specs.diskModel, mono: true },
                  { key: 'Type', value: specs.diskTypeLabel, mono: true },
                ]}
              />
            )}

            {active.id === 'network' && specs && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => navigate('/performance/overview/network/wifi')}>Wi-Fi details</Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/performance/overview/network/ethernet')}>Ethernet details</Button>
                </div>
                <KeyValueList
                  columns={2}
                  items={[
                    { key: 'Adapter', value: specs.netAdapter },
                    { key: 'SSID', value: specs.netSsid, mono: true },
                    { key: 'Link speed', value: specs.netLinkSpeed, mono: true },
                    { key: 'IPv4', value: specs.netIpv4, mono: true },
                  ]}
                />
              </div>
            )}

            {active.id === 'gpu' && specs && (
              <KeyValueList
                columns={2}
                items={[
                  { key: 'Adapter', value: specs.gpuName },
                  { key: 'Temperature', value: `${t.gpuTempC} °C`, mono: true },
                  { key: 'Shared memory', value: `${specs.gpuSharedUsedGB} / ${specs.gpuSharedTotalGB.toFixed(1)} GB`, mono: true },
                  { key: 'Driver date', value: specs.gpuDriverDate, mono: true },
                ]}
              />
            )}

            {active.id === 'battery' && specs && (
              <KeyValueList
                columns={2}
                items={[
                  { key: 'Charge', value: `${t.batteryPercent}%`, mono: true },
                  { key: 'Drain rate', value: `${t.batteryDrainW} W`, mono: true },
                  { key: 'Estimated left', value: specs.batteryEta, mono: true },
                  { key: 'Cycle count', value: String(specs.batteryCycles), mono: true },
                ]}
              />
            )}
          </Card>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function AppHistoryPage() {
  const [rows, setRows] = useState<AppHistoryRow[]>([]);
  const [period, setPeriod] = useState<'7d' | '30d'>('30d');

  useEffect(() => {
    perfApi.getAppHistory().then(setRows);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="PERFORMANCE"
        title="App history"
        subtitle="Cumulative resource usage across applications."
        actions={
          <div className="flex items-center gap-2">
            <SegmentedControl size="sm" value={period} onChange={setPeriod} options={[{ value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }]} />
            <Button size="sm" variant="secondary" onClick={() => { setRows([]); toast.show('History cleared'); }}>Delete history</Button>
          </div>
        }
      />
      <PageStateBoundary empty={rows.length === 0} emptyTitle="No history recorded" emptyDescription="App resource usage accumulates over time.">
        <DataTable
          rows={rows}
          getRowId={(r) => r.id}
          columns={[
            { id: 'name', header: 'App', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="text-xs text-[var(--text-tertiary)]">{r.publisher}</div></div> },
            { id: 'cpu', header: 'CPU time', align: 'right', sortValue: (r) => r.cpuTimeMin, cell: (r) => <span className="font-mono text-xs">{r.cpuTimeMin}m</span> },
            { id: 'net', header: 'Network', align: 'right', sortValue: (r) => r.networkMB, cell: (r) => <span className="font-mono text-xs">{r.networkMB} MB</span> },
            { id: 'met', header: 'Metered', align: 'right', sortValue: (r) => r.meteredMB, cell: (r) => <span className="font-mono text-xs">{r.meteredMB} MB</span> },
          ]}
        />
      </PageStateBoundary>
    </div>
  );
}

export function ScreenTimePage() {
  const [days, setDays] = useState<ScreenTimeDay[]>([]);
  const [apps, setApps] = useState<AppScreenTime[]>([]);

  useEffect(() => {
    perfApi.getScreenTime().then((d) => {
      setDays(d.days);
      setApps(d.apps);
    });
  }, []);

  const formatHours = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };
  const weekTotal = days.reduce((sum, d) => sum + d.minutes, 0);
  const today = days[days.length - 1];
  const maxDay = Math.max(...days.map((d) => d.minutes), 1);
  const appTotal = apps.reduce((sum, a) => sum + a.minutes, 0);
  const maxApp = Math.max(...apps.map((a) => a.minutes), 1);
  const topApp = apps[0];

  const stats = [
    { label: 'TODAY', value: today ? formatHours(today.minutes) : '—', sublabel: 'Active screen time' },
    { label: 'DAILY AVERAGE', value: days.length ? formatHours(Math.round(weekTotal / days.length)) : '—', sublabel: 'Last 7 days' },
    { label: 'THIS WEEK', value: formatHours(weekTotal), sublabel: `${days.length} days tracked` },
    { label: 'MOST USED APP', value: topApp ? topApp.name.split(' ')[0] : '—', sublabel: topApp ? formatHours(topApp.minutes) : 'No usage yet' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="PERFORMANCE"
        title="Screen time"
        subtitle="Daily active time and the apps you used the most."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((st) => (
          <Card key={st.label} padding="sm" className="space-y-1">
            <div className="font-mono-label">{st.label}</div>
            <div className="text-lg font-semibold tabular-nums truncate">{st.value}</div>
            <div className="text-[11px] text-[var(--text-tertiary)]">{st.sublabel}</div>
          </Card>
        ))}
      </div>

      <PageStateBoundary empty={days.length === 0} emptyTitle="No screen time recorded" emptyDescription="Active time accumulates while you use your PC.">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock size={13} className="text-[var(--text-secondary)]" />
                <span className="font-mono-label">LAST 7 DAYS</span>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">{formatHours(weekTotal)} total</span>
            </div>
            <div className="h-48 flex items-end gap-3">
              {days.map((d) => (
                <div key={d.date} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5" title={`${d.day} ${d.date}: ${formatHours(d.minutes)}`}>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">{formatHours(d.minutes)}</span>
                  <div className="w-full h-32 flex items-end">
                    <div
                      className="w-full max-w-[38px] mx-auto rounded-t-[4px] bg-[var(--accent-primary)] transition-[height] duration-300"
                      style={{ height: `${Math.max(4, (d.minutes / maxDay) * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono-label">{d.day}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card padding="md" className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label">MOST USED APPS</span>
              <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">{formatHours(appTotal)} this week</span>
            </div>
            {apps.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-tertiary)]">No app usage recorded yet.</div>
            ) : (
              apps.map((app, i) => (
                <div key={app.id} className="space-y-1.5">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="font-mono text-[10px] text-[var(--text-tertiary)] w-4 shrink-0 tabular-nums">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{app.name}</div>
                      <div className="text-[10px] text-[var(--text-tertiary)] truncate">{app.publisher}</div>
                    </div>
                    <span className="font-mono text-[10px] shrink-0 tabular-nums">{formatHours(app.minutes)}</span>
                    <span className="font-mono text-[10px] text-[var(--text-tertiary)] w-9 text-right shrink-0 tabular-nums">
                      {appTotal ? Math.round((app.minutes / appTotal) * 100) : 0}%
                    </span>
                  </div>
                  <ProgressBar segmented height="sm" value={(app.minutes / maxApp) * 100} />
                </div>
              ))
            )}
          </Card>
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function StartupPage() {
  const [entries, setEntries] = useState<StartupEntry[]>([]);
  const [bootSec, setBootSec] = useState<number | null>(null);

  useEffect(() => {
    perfApi.getStartup().then(setEntries);
    perfApi.getHardwareSpecs().then((s) => setBootSec(s.lastBiosBootSec));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="PERFORMANCE"
        title="Startup"
        subtitle={bootSec !== null ? `Last BIOS boot time: ${bootSec} seconds.` : 'Startup programs and boot impact.'}
      />
      <PageStateBoundary>
        <DataTable
          rows={entries}
          getRowId={(r) => r.id}
          columns={[
            { id: 'name', header: 'Name', cell: (r) => <div><div className="font-medium">{r.name}</div><div className="text-xs text-[var(--text-tertiary)]">{r.publisher}</div></div> },
            { id: 'impact', header: 'Impact', cell: (r) => <Pill tone={r.impact === 'High' ? 'critical' : r.impact === 'Medium' ? 'warning' : r.impact === 'Low' ? 'healthy' : 'neutral'}>{r.impact}</Pill> },
            { id: 'boot', header: 'Boot ms', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.bootTimeMs} ms</span> },
            {
              id: 'toggle',
              header: 'Enabled',
              align: 'right',
              cell: (r) => (
                <Toggle
                  size="sm"
                  checked={r.enabled}
                  onChange={(v) => setEntries((prev) => prev.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))}
                />
              ),
            },
          ]}
        />
      </PageStateBoundary>
    </div>
  );
}

export function UsersPage() {
  const [users, setUsers] = useState<UserSession[]>([]);

  useEffect(() => {
    perfApi.getUsers().then(setUsers);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="PERFORMANCE" title="Users" subtitle="Active and disconnected desktop sessions." />
      <DataTable
        rows={users}
        getRowId={(r) => r.id}
        columns={[
          { id: 'name', header: 'User', cell: (r) => <span className="font-medium">{r.username}</span> },
          { id: 'status', header: 'Status', cell: (r) => <Pill tone={r.status === 'Active' ? 'healthy' : 'idle'}>{r.status}</Pill> },
          { id: 'cpu', header: 'CPU', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.cpu.toFixed(1)}%</span> },
          { id: 'mem', header: 'Memory', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.memoryMB} MB</span> },
          { id: 'act', header: '', align: 'right', cell: (r) => <Button size="sm" variant="secondary" disabled={r.status === 'Active'} onClick={() => toast.show(`Disconnected ${r.username}`)}>Disconnect</Button> },
        ]}
      />
    </div>
  );
}

export function DetailsPage() {
  const [procs, setProcs] = useState<ProcessItem[]>([]);

  useEffect(() => {
    perfApi.getProcesses().then(setProcs);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="PERFORMANCE" title="Details" subtitle="Low-level PID, owner account, command line, and executable path." />
      <DataTable
        rows={procs}
        getRowId={(r) => String(r.pid)}
        columns={[
          { id: 'pid', header: 'PID', sortValue: (r) => r.pid, cell: (r) => <span className="font-mono text-xs">{r.pid}</span> },
          { id: 'name', header: 'Image', sortValue: (r) => r.name, cell: (r) => <span className="font-medium">{r.name}</span> },
          { id: 'user', header: 'User', cell: (r) => <span className="font-mono text-xs">{r.user}</span> },
          { id: 'cmd', header: 'Command line', cell: (r) => <span className="font-mono text-[11px] text-[var(--text-tertiary)] truncate block max-w-md">{r.commandLine}</span> },
        ]}
      />
    </div>
  );
}

export function ServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);

  useEffect(() => {
    perfApi.getServices().then(setServices);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="PERFORMANCE" title="Services" subtitle="Start, stop, restart, and configure startup modes." />
      <DataTable
        rows={services}
        getRowId={(r) => r.name}
        columns={[
          { id: 'name', header: 'Service', cell: (r) => <div><Link to={`/performance/services/${r.name}`} className="font-medium hover:underline">{r.displayName}</Link><div className="font-mono text-[10px] text-[var(--text-tertiary)]">{r.name}</div></div> },
          { id: 'status', header: 'Status', cell: (r) => <Pill tone={r.status === 'Running' ? 'healthy' : 'idle'}>{r.status}</Pill> },
          {
            id: 'type',
            header: 'Startup',
            cell: (r) => (
              <Select
                value={r.startupType}
                onChange={(e) => {
                  const next = e.target.value as ServiceItem['startupType'];
                  setServices((p) => p.map((x) => (x.name === r.name ? { ...x, startupType: next } : x)));
                  toast.show(`Updated ${r.name}`, `Startup set to ${next}`);
                }}
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
                <option value="Disabled">Disabled</option>
              </Select>
            ),
          },
          {
            id: 'act',
            header: 'Controls',
            align: 'right',
            cell: (r) => (
              <div className="inline-flex items-center gap-1">
                <Button size="sm" variant="secondary" iconLeft={r.status === 'Running' ? <Square size={11} /> : <Play size={11} />} onClick={() => setServices((p) => p.map((x) => (x.name === r.name ? { ...x, status: x.status === 'Running' ? 'Stopped' : 'Running' } : x)))}>
                  {r.status === 'Running' ? 'Stop' : 'Start'}
                </Button>
                <Button size="sm" variant="ghost" iconLeft={<RotateCw size={12} />} onClick={() => toast.show(`Restarted ${r.name}`)}>
                  Restart
                </Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function ServiceDetailPage() {
  const { name = 'wuauserv' } = useParams();
  const [svc, setSvc] = useState<ServiceItem | null>(null);

  useEffect(() => {
    perfApi.getService(name).then(setSvc);
  }, [name]);

  if (!svc) return null;

  return (
    <div className="space-y-6">
      <PageHeader kicker={`SERVICE · ${svc.name}`} title={svc.displayName} subtitle={svc.description} />
      <Card>
        <KeyValueList
          columns={2}
          items={[
            { key: 'Status', value: svc.status },
            { key: 'Startup type', value: svc.startupType },
            { key: 'Log on account', value: svc.account, mono: true },
            { key: 'Linked process', value: svc.linkedProcess, mono: true },
            { key: 'Dependencies', value: svc.dependencies.join(', ') || 'None', mono: true },
            { key: 'First recovery', value: svc.recoveryFirst },
          ]}
        />
      </Card>
    </div>
  );
}
