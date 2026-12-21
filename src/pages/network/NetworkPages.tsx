import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Gauge, RotateCw } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, ProgressBar, SegmentedControl, Select, Toggle } from '../../components/ui';
import { DataTable, SegmentBars, Sparkline, StatTile, TrendLineChart } from '../../components/data';
import { networkApi } from '../../api/network';
import { toast } from '../../store/toasts';
import type { SegmentBarDay } from '../../components/data/SegmentBars';
import type { BackgroundDataEntry, FirewallRule, LiveConnection, TelemetryGroup, UptimeEvent } from '../../types';

type UsagePeriod = 'today' | '7d' | '30d';

interface AppUsageItem {
  id: string;
  app: string;
  downMB: number;
  upMB: number;
  series: Record<UsagePeriod, number[]>;
}

const APP_USAGE_ITEMS: AppUsageItem[] = [
  {
    id: 'brave',
    app: 'Brave Browser',
    downMB: 640,
    upMB: 94,
    series: {
      today: [18, 24, 52, 84, 70, 96, 112, 88, 62, 54, 42, 32],
      '7d': [4.1, 4.8, 3.9, 5.4, 4.6, 5.1, 4.7],
      '30d': [4.0, 4.3, 4.7, 3.8, 5.2, 4.9, 4.4, 4.8, 5.1, 4.2, 4.6, 5.0],
    },
  },
  {
    id: 'docker',
    app: 'Docker Desktop',
    downMB: 410,
    upMB: 72,
    series: {
      today: [12, 16, 48, 92, 64, 30, 54, 46, 38, 34, 28, 20],
      '7d': [2.8, 3.2, 2.4, 4.1, 3.5, 2.9, 3.1],
      '30d': [2.5, 3.0, 2.7, 3.8, 2.9, 3.4, 4.0, 2.6, 3.1, 3.5, 2.8, 3.0],
    },
  },
  {
    id: 'winupd',
    app: 'Windows Update',
    downMB: 320,
    upMB: 18,
    series: {
      today: [8, 120, 96, 42, 24, 14, 10, 6, 4, 4, 6, 4],
      '7d': [1.2, 2.9, 0.8, 0.6, 2.4, 1.5, 2.1],
      '30d': [0.8, 1.9, 2.6, 0.9, 0.7, 3.1, 1.2, 0.6, 2.0, 1.1, 0.8, 2.2],
    },
  },
  {
    id: 'vscode',
    app: 'Visual Studio Code',
    downMB: 84,
    upMB: 22,
    series: {
      today: [4, 6, 12, 14, 10, 16, 12, 9, 8, 6, 5, 4],
      '7d': [0.6, 0.8, 0.7, 0.9, 0.7, 0.6, 0.7],
      '30d': [0.6, 0.7, 0.8, 0.6, 0.9, 0.7, 0.8, 0.6, 0.7, 0.8, 0.6, 0.7],
    },
  },
  {
    id: 'slack',
    app: 'Slack',
    downMB: 62,
    upMB: 28,
    series: {
      today: [2, 3, 8, 12, 11, 14, 10, 9, 7, 6, 4, 4],
      '7d': [0.5, 0.6, 0.6, 0.7, 0.5, 0.4, 0.6],
      '30d': [0.4, 0.5, 0.6, 0.5, 0.7, 0.6, 0.5, 0.6, 0.7, 0.5, 0.5, 0.6],
    },
  },
  {
    id: 'spotify',
    app: 'Spotify',
    downMB: 148,
    upMB: 9,
    series: {
      today: [0, 0, 14, 22, 18, 20, 24, 19, 16, 12, 8, 4],
      '7d': [1.0, 1.1, 0.9, 1.3, 1.2, 1.4, 1.1],
      '30d': [0.9, 1.1, 1.2, 1.0, 1.3, 1.1, 1.4, 1.0, 1.2, 1.1, 1.3, 1.0],
    },
  },
];

const TOTAL_USAGE_DATA: Record<UsagePeriod, { unit: string; points: SegmentBarDay[] }> = {
  today: {
    unit: 'MB',
    points: [
      ['00:00', 42, 8], ['02:00', 164, 14], ['04:00', 196, 18], ['06:00', 128, 22],
      ['08:00', 168, 30], ['10:00', 224, 38], ['12:00', 262, 42], ['14:00', 210, 34],
      ['16:00', 184, 28], ['18:00', 146, 22], ['20:00', 112, 16], ['22:00', 68, 12],
    ].map(([label, down, up]) => ({
      label: String(label),
      total: Number(down) + Number(up),
      segments: [
        { key: 'down', label: 'Download', value: Number(down), color: 'var(--series-1)' },
        { key: 'up', label: 'Upload', value: Number(up), color: 'var(--series-3)' },
      ],
    })),
  },
  '7d': {
    unit: 'GB',
    points: [
      ['Mon', 1.9, 0.3], ['Tue', 2.4, 0.4], ['Wed', 1.7, 0.3], ['Thu', 2.8, 0.5],
      ['Fri', 2.2, 0.4], ['Sat', 2.6, 0.4], ['Sun', 1.8, 0.3],
    ].map(([label, down, up]) => ({
      label: String(label),
      total: Number(down) + Number(up),
      segments: [
        { key: 'down', label: 'Download', value: Number(down), color: 'var(--series-1)' },
        { key: 'up', label: 'Upload', value: Number(up), color: 'var(--series-3)' },
      ],
    })),
  },
  '30d': {
    unit: 'GB',
    points: Array.from({ length: 24 }, (_, idx) => {
      const day = idx + 1;
      const down = Number((1.6 + ((idx * 7) % 13) * 0.14).toFixed(1));
      const up = Number((0.25 + ((idx * 5) % 7) * 0.05).toFixed(1));
      return {
        label: `Dec ${day}`,
        total: Number((down + up).toFixed(1)),
        segments: [
          { key: 'down', label: 'Download', value: down, color: 'var(--series-1)' },
          { key: 'up', label: 'Upload', value: up, color: 'var(--series-3)' },
        ],
      };
    }),
  },
};

function formatDataAmount(mb: number): string {
  if (mb >= 1000) return `${(mb / 1000).toFixed(2)} GB`;
  return `${Math.round(mb)} MB`;
}

function TotalDataUsageCard({
  period,
  onPeriodChange,
  compact = false,
}: {
  period: UsagePeriod;
  onPeriodChange?: (p: UsagePeriod) => void;
  compact?: boolean;
}) {
  const dataset = TOTAL_USAGE_DATA[period];
  const totalDown = dataset.points.reduce((sum, p) => sum + (p.segments[0]?.value ?? 0), 0);
  const totalUp = dataset.points.reduce((sum, p) => sum + (p.segments[1]?.value ?? 0), 0);
  const totalAll = totalDown + totalUp;
  const formatVal = (v: number) =>
    dataset.unit === 'MB' ? `${Math.round(v)} MB` : `${v.toFixed(1)} GB`;

  return (
    <Card className="space-y-4 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-mono-label">TOTAL DATA USAGE OVER TIME</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-[24px] font-medium tracking-tight tabular-nums">
              {dataset.unit === 'MB' && totalAll >= 1000
                ? `${(totalAll / 1000).toFixed(2)} GB`
                : formatVal(totalAll)}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {period === 'today' ? 'last 24h' : period === '7d' ? 'last 7 days' : 'last 30 days'}
            </span>
          </div>
        </div>
        {onPeriodChange && (
          <SegmentedControl
            size="sm"
            value={period}
            onChange={onPeriodChange}
            options={[
              { value: 'today', label: 'Today' },
              { value: '7d', label: '7d' },
              { value: '30d', label: '30d' },
            ]}
          />
        )}
      </div>

      <SegmentBars
        data={dataset.points}
        unit={dataset.unit}
        height={compact ? 148 : 172}
        blockRows={compact ? 12 : 14}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--series-1)]" />
            Download <span className="font-mono text-[var(--text-primary)] tabular-nums">{formatVal(totalDown)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--series-3)]" />
            Upload <span className="font-mono text-[var(--text-primary)] tabular-nums">{formatVal(totalUp)}</span>
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
          Avg {formatVal(totalAll / dataset.points.length)} / {period === 'today' ? '2h' : 'day'}
        </span>
      </div>
    </Card>
  );
}

interface SpeedCheckResult {
  id: string;
  time: string;
  downMbps: number;
  upMbps: number;
  pingMs: number;
  jitterMs: number;
}

function SpeedTestCard() {
  const [phase, setPhase] = useState<'idle' | 'ping' | 'download' | 'upload' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [downMbps, setDownMbps] = useState(94.2);
  const [upMbps, setUpMbps] = useState(38.6);
  const [pingMs, setPingMs] = useState(14);
  const [jitterMs, setJitterMs] = useState(3);
  const [samples, setSamples] = useState<number[]>([78, 86, 91, 95, 92, 94, 96, 94]);
  const [history, setHistory] = useState<SpeedCheckResult[]>([
    { id: 'sp-1', time: 'Today 09:12', downMbps: 94.2, upMbps: 38.6, pingMs: 14, jitterMs: 3 },
    { id: 'sp-2', time: 'Yesterday 21:40', downMbps: 89.5, upMbps: 36.1, pingMs: 17, jitterMs: 4 },
  ]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const running = phase === 'ping' || phase === 'download' || phase === 'upload';

  const startTest = () => {
    if (running) return;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);

    let step = 0;
    const totalSteps = 20;
    let latestPing = 12;
    let latestJitter = 2;
    let latestDown = 88;
    let latestUp = 34;

    setPhase('ping');
    setProgress(5);
    setSamples([]);

    timerRef.current = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      setProgress(pct);

      if (step <= 4) {
        latestPing = Math.round(11 + Math.random() * 8);
        latestJitter = Math.round(1 + Math.random() * 4);
        setPingMs(latestPing);
        setJitterMs(latestJitter);
      } else if (step <= 13) {
        setPhase('download');
        latestDown = Number((74 + Math.random() * 34).toFixed(1));
        setDownMbps(latestDown);
        setSamples((prev) => [...prev.slice(-11), latestDown]);
      } else if (step < totalSteps) {
        setPhase('upload');
        latestUp = Number((28 + Math.random() * 18).toFixed(1));
        setUpMbps(latestUp);
        setSamples((prev) => [...prev.slice(-11), latestUp]);
      } else {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setPhase('done');
        setProgress(100);
        const now = new Date();
        const label = `Today ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        setHistory((prev) => [
          {
            id: `sp-${Date.now()}`,
            time: label,
            downMbps: latestDown,
            upMbps: latestUp,
            pingMs: latestPing,
            jitterMs: latestJitter,
          },
          ...prev.slice(0, 2),
        ]);
        toast.success('Speed test complete', `${latestDown} Mbps down · ${latestUp} Mbps up`);
      }
    }, 180);
  };

  const pillTone = running ? 'running' : phase === 'done' ? 'healthy' : 'idle';
  const pillLabel =
    phase === 'ping'
      ? 'Testing ping'
      : phase === 'download'
        ? 'Testing download'
        : phase === 'upload'
          ? 'Testing upload'
          : phase === 'done'
            ? 'Complete'
            : 'Ready';

  return (
    <Card className="space-y-4 h-full flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono-label">INTERNET SPEED CHECK</div>
          <div className="text-xs text-[var(--text-secondary)] mt-1">London, UK · Auto server · simulated</div>
        </div>
        <Pill tone={pillTone}>{pillLabel}</Pill>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
          <div className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-tertiary)]">
            <ArrowDown size={11} /> DOWNLOAD
          </div>
          <div className="text-[22px] font-medium tabular-nums mt-0.5">
            {downMbps.toFixed(1)} <span className="text-xs font-normal text-[var(--text-secondary)]">Mbps</span>
          </div>
        </div>
        <div className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
          <div className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-tertiary)]">
            <ArrowUp size={11} /> UPLOAD
          </div>
          <div className="text-[22px] font-medium tabular-nums mt-0.5">
            {upMbps.toFixed(1)} <span className="text-xs font-normal text-[var(--text-secondary)]">Mbps</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-xs">
          <div>
            <span className="text-[var(--text-tertiary)] font-mono text-[10px] block">PING</span>
            <span className="font-mono tabular-nums font-medium">{pingMs} ms</span>
          </div>
          <div>
            <span className="text-[var(--text-tertiary)] font-mono text-[10px] block">JITTER</span>
            <span className="font-mono tabular-nums font-medium">{jitterMs} ms</span>
          </div>
        </div>
        {samples.length >= 2 && (
          <Sparkline data={samples} width={116} height={28} color="var(--series-1)" />
        )}
      </div>

      {running && <ProgressBar value={progress} tone="default" />}

      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
        <Button
          variant="primary"
          size="sm"
          disabled={running}
          iconLeft={running ? <RotateCw size={13} className="animate-spin" /> : <Gauge size={13} />}
          onClick={startTest}
          className="w-full"
        >
          {running ? 'Running speed check…' : phase === 'done' ? 'Run again' : 'Run speed test'}
        </Button>
        <div className="space-y-1">
          {history.slice(0, 2).map((h) => (
            <div key={h.id} className="flex items-center justify-between text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
              <span>{h.time}</span>
              <span>↓ {h.downMbps.toFixed(1)} · ↑ {h.upMbps.toFixed(1)} Mbps · {h.pingMs} ms</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function PerAppMiniCard({
  item,
  period,
  selected,
  onClick,
}: {
  item: AppUsageItem;
  period: UsagePeriod;
  selected?: boolean;
  onClick?: () => void;
}) {
  const mult = period === 'today' ? 1 : period === '7d' ? 6.4 : 28.2;
  const down = item.downMB * mult;
  const up = item.upMB * mult;
  const total = down + up;
  const downPct = total > 0 ? Math.round((down / total) * 100) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-[var(--radius-card)] border p-3.5 bg-[var(--bg-surface)] transition-colors cursor-pointer space-y-2.5 w-full ${
        selected
          ? 'border-[var(--border-strong)] bg-[var(--bg-surface-subtle)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[13px] font-medium truncate text-[var(--text-primary)]">{item.app}</div>
          <div className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
            {formatDataAmount(total)}
          </div>
        </div>
        <Sparkline data={item.series[period]} width={78} height={24} color="var(--series-1)" />
      </div>
      <div className="space-y-1">
        <div className="h-1.5 w-full rounded-full overflow-hidden bg-[var(--bg-surface-hover)] flex">
          <span className="h-full bg-[var(--series-1)]" style={{ width: `${downPct}%` }} />
          <span className="h-full bg-[var(--series-3)]" style={{ width: `${100 - downPct}%` }} />
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>↓ {formatDataAmount(down)}</span>
          <span>↑ {formatDataAmount(up)}</span>
        </div>
      </div>
    </button>
  );
}

export function NetworkLandingPage() {
  const [period, setPeriod] = useState<UsagePeriod>('7d');

  return (
    <SectionLanding
      groupId="network"
      cardLayout="list"
      subtitle="Track per-app bandwidth, curb idle background transfers, and guard data caps."
      hero={
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7">
              <TotalDataUsageCard period={period} onPeriodChange={setPeriod} compact />
            </div>
            <div className="xl:col-span-5">
              <SpeedTestCard />
            </div>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono-label">PER-APP DATA USAGE</span>
              <Link to="/network/usage" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline">
                View all apps →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {APP_USAGE_ITEMS.slice(0, 4).map((item) => (
                <Link key={item.id} to="/network/usage" className="block">
                  <PerAppMiniCard item={item} period={period} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      }
      stats={[
        { label: 'DATA TODAY', value: '2.1 GB', sublabel: 'Wi-Fi', delta: '-14%', deltaTone: 'good' },
        { label: 'BACKGROUND', value: '340 MB', sublabel: '6 apps', delta: '2 blocked', deltaTone: 'neutral' },
        { label: 'BUNDLE LEFT', value: '4.2 GB', sublabel: 'of 30 GB', delta: '2 days left', deltaTone: 'bad' },
        { label: 'UPTIME (30D)', value: '99.4%', delta: '3 events', deltaTone: 'neutral' },
      ]}
    />
  );
}

export function NetworkUsagePage() {
  const [period, setPeriod] = useState<UsagePeriod>('7d');
  const [selectedAppId, setSelectedAppId] = useState<string>(APP_USAGE_ITEMS[0].id);
  const mult = period === 'today' ? 1 : period === '7d' ? 6.4 : 28.2;

  const rows = APP_USAGE_ITEMS.map((item) => ({
    id: item.id,
    app: item.app,
    down: item.downMB * mult,
    up: item.upMB * mult,
    total: (item.downMB + item.upMB) * mult,
    series: item.series[period],
  }));

  const selectedItem = APP_USAGE_ITEMS.find((a) => a.id === selectedAppId) ?? APP_USAGE_ITEMS[0];
  const selectedSeriesPoints = selectedItem.series[period].map((val, i) => ({
    label: period === 'today' ? `${String(i * 2).padStart(2, '0')}:00` : period === '7d' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i] ?? `D${i + 1}` : `P${i + 1}`,
    actual: val,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="NETWORK"
        title="Usage"
        subtitle="Total data usage over time and per-application breakdown."
        actions={
          <SegmentedControl
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[{ value: 'today', label: 'Today' }, { value: '7d', label: '7d' }, { value: '30d', label: '30d' }]}
          />
        }
      />

      <TotalDataUsageCard period={period} />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono-label">SEPARATE APP DATA GRAPHS</span>
          <span className="text-xs text-[var(--text-secondary)]">Select an app to inspect its curve</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {APP_USAGE_ITEMS.map((item) => (
            <PerAppMiniCard
              key={item.id}
              item={item}
              period={period}
              selected={item.id === selectedAppId}
              onClick={() => setSelectedAppId(item.id)}
            />
          ))}
        </div>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-label">APP TREND · {selectedItem.app.toUpperCase()}</div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {formatDataAmount((selectedItem.downMB + selectedItem.upMB) * mult)} total ({period === 'today' ? 'today' : period})
            </div>
          </div>
          <div className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
            ↓ {formatDataAmount(selectedItem.downMB * mult)} · ↑ {formatDataAmount(selectedItem.upMB * mult)}
          </div>
        </div>
        <TrendLineChart
          data={selectedSeriesPoints}
          unit={period === 'today' ? 'MB' : 'GB'}
          height={150}
        />
      </Card>

      <DataTable
        rows={rows}
        getRowId={(r) => r.id}
        columns={[
          { id: 'app', header: 'Application', sortValue: (r) => r.app, cell: (r) => <span className="font-medium">{r.app}</span> },
          { id: 'down', header: 'Download', align: 'right', sortValue: (r) => r.down, cell: (r) => <span className="font-mono text-xs tabular-nums">{formatDataAmount(r.down)}</span> },
          { id: 'up', header: 'Upload', align: 'right', sortValue: (r) => r.up, cell: (r) => <span className="font-mono text-xs tabular-nums">{formatDataAmount(r.up)}</span> },
          { id: 'tot', header: 'Total', align: 'right', sortValue: (r) => r.total, cell: (r) => <span className="font-mono text-xs font-medium tabular-nums">{formatDataAmount(r.total)}</span> },
          { id: 'trend', header: 'Trend', align: 'right', cell: (r) => <div className="flex justify-end"><Sparkline data={r.series} width={76} height={22} /></div> },
        ]}
      />
    </div>
  );
}

export function BackgroundDataPage() {
  const [items, setItems] = useState<BackgroundDataEntry[]>([]);

  useEffect(() => {
    networkApi.getBackgroundData().then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="NETWORK" title="Background data detector" subtitle="6 apps used 340 MB in the background today." />
      <PageStateBoundary>
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[14px]">{item.app}</span>
                  <Pill tone={item.risk === 'Critical' ? 'critical' : item.risk === 'Review' ? 'warning' : 'healthy'}>{item.risk}</Pill>
                  <Pill tone="neutral" hideDot>{item.status}</Pill>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{item.reason}</p>
                <div className="font-mono text-[11px] text-[var(--text-tertiary)]">{item.timeWindow}</div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-sm font-medium tabular-nums">{item.volumeMB} MB</span>
                <Button
                  size="sm"
                  variant={item.status === 'Blocked' ? 'secondary' : 'danger'}
                  onClick={() => {
                    setItems((p) => p.map((x) => (x.id === item.id ? { ...x, status: x.status === 'Blocked' ? 'Allowed' : 'Blocked' } : x)));
                    toast.show(item.status === 'Blocked' ? `Allowed ${item.app}` : `Blocked ${item.app}`);
                  }}
                >
                  {item.status === 'Blocked' ? 'Allow' : 'Block'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function ConnectionsPage() {
  const [rows, setRows] = useState<LiveConnection[]>([]);

  useEffect(() => {
    networkApi.getConnections().then(setRows);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="NETWORK" title="Live connections" subtitle="Active remote endpoints opened by running processes." />
      <DataTable
        rows={rows}
        getRowId={(r) => r.id}
        columns={[
          { id: 'proc', header: 'Process', cell: (r) => <span className="font-mono text-xs font-medium">{r.process}</span> },
          { id: 'host', header: 'Remote host', cell: (r) => <div><div className="text-xs font-medium">{r.remoteHost}</div><div className="font-mono text-[10px] text-[var(--text-tertiary)]">{r.remoteIp}:{r.port}</div></div> },
          { id: 'proto', header: 'Proto', cell: (r) => <span className="font-mono text-xs">{r.protocol}</span> },
          { id: 'state', header: 'State', cell: (r) => <Pill tone={r.blocked ? 'critical' : r.state === 'ESTABLISHED' ? 'healthy' : 'idle'}>{r.blocked ? 'Blocked' : r.state}</Pill> },
          {
            id: 'act',
            header: '',
            align: 'right',
            cell: (r) => (
              <Button size="sm" variant="secondary" onClick={() => { setRows((p) => p.map((x) => (x.id === r.id ? { ...x, blocked: !x.blocked } : x))); toast.show(r.blocked ? 'Unblocked host' : 'Blocked host', r.remoteHost); }}>
                {r.blocked ? 'Unblock' : 'Block host'}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function FirewallPage() {
  const [rules, setRules] = useState<FirewallRule[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [appName, setAppName] = useState('');
  const [direction, setDirection] = useState<FirewallRule['direction']>('Outbound');
  const [action, setAction] = useState<FirewallRule['action']>('Block');
  const [protocol, setProtocol] = useState<FirewallRule['protocol']>('TCP');
  const [port, setPort] = useState('443');

  useEffect(() => {
    networkApi.getFirewallRules().then(setRules);
  }, []);

  const handleAddRule = () => {
    const trimmed = appName.trim();
    if (!trimmed) {
      toast.warning('Enter an application name');
      return;
    }
    const newRule: FirewallRule = {
      id: `fw-${Date.now()}`,
      app: trimmed,
      direction,
      action,
      protocol,
      port: port.trim() || 'Any',
      enabled: true,
    };
    setRules((prev) => [newRule, ...prev]);
    setAppName('');
    setPort('443');
    setDirection('Outbound');
    setAction('Block');
    setProtocol('TCP');
    setAddOpen(false);
    toast.success('Firewall rule added', `${trimmed} · ${action} ${protocol}/${newRule.port}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="NETWORK"
        title="Firewall rules"
        subtitle="Inbound and outbound traffic policies per application."
        actions={<Button variant="primary" onClick={() => setAddOpen(true)}>Add rule</Button>}
      />
      <DataTable
        rows={rules}
        getRowId={(r) => r.id}
        columns={[
          { id: 'app', header: 'Application', cell: (r) => <span className="font-medium">{r.app}</span> },
          { id: 'dir', header: 'Direction', cell: (r) => r.direction },
          { id: 'action', header: 'Action', cell: (r) => <Pill tone={r.action === 'Block' ? 'critical' : 'healthy'}>{r.action}</Pill> },
          { id: 'port', header: 'Port', cell: (r) => <span className="font-mono text-xs">{r.protocol}/{r.port}</span> },
          { id: 'en', header: 'Enabled', align: 'right', cell: (r) => <Toggle size="sm" checked={r.enabled} onChange={(v) => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))} /> },
        ]}
      />
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add firewall rule"
        subtitle="Define an inbound or outbound traffic policy (simulated)."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddRule}>Create rule</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Application</label>
            <Input
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="e.g. BraveUpdate.exe"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Direction</label>
              <Select value={direction} onChange={(e) => setDirection(e.target.value as FirewallRule['direction'])} className="w-full">
                <option value="Outbound">Outbound</option>
                <option value="Inbound">Inbound</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Action</label>
              <Select value={action} onChange={(e) => setAction(e.target.value as FirewallRule['action'])} className="w-full">
                <option value="Block">Block</option>
                <option value="Allow">Allow</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Protocol</label>
              <Select value={protocol} onChange={(e) => setProtocol(e.target.value as FirewallRule['protocol'])} className="w-full">
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
                <option value="Any">Any</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Port</label>
              <Input value={port} onChange={(e) => setPort(e.target.value)} placeholder="443 or Any" mono />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function DataBundlePage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="NETWORK" title="Data bundle tracker" subtitle="Keep metered hotspot plans from running dry unexpectedly." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatTile label="REMAINING" value="4.2 GB" sublabel="of 30 GB" delta="Runs out in 2 days" deltaTone="bad" />
        <StatTile label="DAILY BURN" value="2.1 GB" sublabel="average" />
        <StatTile label="AUTO-GUARD" value="95%" sublabel="blocks heavy apps" delta="Alert at 80%" deltaTone="neutral" />
      </div>
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono-label">CYCLE USAGE · DEC 1 – DEC 31</span>
          <span className="font-mono text-xs tabular-nums">86% used</span>
        </div>
        <ProgressBar value={86} tone="warn" showMarkers />
      </Card>
    </div>
  );
}

export function TelemetryPage() {
  const [groups, setGroups] = useState<TelemetryGroup[]>([]);

  useEffect(() => {
    networkApi.getTelemetryGroups().then(setGroups);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="NETWORK"
        title="Telemetry & tracking"
        subtitle="Block known OS, browser, and driver reporting endpoints."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setGroups((p) => p.map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, blocked: i.recommended ? true : i.blocked })) })));
              toast.success('Applied recommended blocks');
            }}
          >
            Apply recommended
          </Button>
        }
      />
      <div className="space-y-4">
        {groups.map((g) => (
          <Card key={g.id} className="space-y-3">
            <div className="font-mono-label">{g.category.toUpperCase()}</div>
            <div className="divide-y divide-[var(--border-hairline)]">
              {g.items.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{item.name}</div>
                    <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{item.endpoint}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{item.description}</div>
                  </div>
                  <Toggle
                    checked={item.blocked}
                    onChange={(v) =>
                      setGroups((p) => p.map((grp) => grp.id === g.id ? { ...grp, items: grp.items.map((x) => x.id === item.id ? { ...x, blocked: v } : x) } : grp))
                    }
                  />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function UptimePage() {
  const [events, setEvents] = useState<UptimeEvent[]>([]);

  useEffect(() => {
    networkApi.getUptimeEvents().then(setEvents);
  }, []);

  const speedData = [
    { label: '00:00', actual: 94 },
    { label: '04:00', actual: 88 },
    { label: '06:42', actual: 18 },
    { label: '09:00', actual: 92 },
    { label: '12:00', actual: 96 },
    { label: '15:00', actual: 82 },
    { label: '18:00', actual: 90 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="NETWORK"
        title="Uptime & speed log"
        subtitle="Recorded outages, latency spikes, and ISP export report."
        actions={<Button variant="secondary" onClick={() => toast.success('Exported ISP log CSV')}>Export for ISP</Button>}
      />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card className="xl:col-span-7 space-y-3">
          <div className="font-mono-label">DOWNLOAD SPEED (MBPS)</div>
          <TrendLineChart data={speedData} unit="Mbps" height={190} />
        </Card>
        <div className="xl:col-span-5">
          <SpeedTestCard />
        </div>
      </div>
      <DataTable
        rows={events}
        getRowId={(r) => r.id}
        columns={[
          { id: 'time', header: 'Time', cell: (r) => <span className="font-mono text-xs">{r.time}</span> },
          { id: 'type', header: 'Event', cell: (r) => <Pill tone={r.type === 'Outage' ? 'critical' : 'warning'}>{r.type}</Pill> },
          { id: 'dur', header: 'Duration', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.durationSec}s</span> },
          { id: 'note', header: 'Detail', cell: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.note}</span> },
        ]}
      />
    </div>
  );
}
