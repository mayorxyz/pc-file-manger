import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Gauge, RotateCw, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, Modal, Pill, ProgressBar, SegmentedControl, Select, Toggle } from '../../components/ui';
import { DataTable, SegmentBars, Sparkline, StatTile, TrendLineChart } from '../../components/data';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { networkApi } from '../../api/network';
import { toast } from '../../store/toasts';
import type { SegmentBarDay } from '../../components/data/SegmentBars';
import type {
  AppUsageItem,
  BackgroundDataEntry,
  DataBundleInfo,
  DataLimitAction,
  DataLimitConfig,
  DataLimitPreset,
  DataLimitUnit,
  FirewallRule,
  LiveConnection,
  SpeedCheckResult,
  SpeedLogPoint,
  SpeedTestMeta,
  TelemetryGroup,
  TotalUsageDataset,
  UptimeEvent,
  UsagePeriod,
} from '../../types';

const LIMIT_ACTION_LABELS: Record<DataLimitAction, string> = {
  notify: 'Send a notification',
  pause_background: 'Pause background data',
  throttle: 'Slow down heavy apps',
};

const LIMIT_PERIOD_LABELS: Record<UsagePeriod, string> = {
  today: 'today',
  '7d': 'last 7 days',
  '30d': 'last 30 days',
};

function limitToMB(value: number, unit: DataLimitUnit): number {
  return unit === 'GB' ? value * 1000 : value;
}

function getDatasetTotalMB(dataset?: TotalUsageDataset): number {
  if (!dataset) return 0;
  const sum = dataset.buckets.reduce((acc, b) => acc + b.down + b.up, 0);
  return dataset.unit === 'GB' ? sum * 1000 : sum;
}

function formatDataAmount(mb: number): string {
  if (mb >= 1000) return `${(mb / 1000).toFixed(2)} GB`;
  return `${Math.round(mb)} MB`;
}

function buildUsagePoints(ds: TotalUsageDataset): SegmentBarDay[] {
  return ds.buckets.map((b) => ({
    label: b.label,
    total: Number((b.down + b.up).toFixed(2)),
    segments: [
      { key: 'down', label: 'Download', value: b.down, color: 'var(--series-1)' },
      { key: 'up', label: 'Upload', value: b.up, color: 'var(--series-3)' },
    ],
  }));
}

function TotalDataUsageCard({
  usageMap,
  period,
  onPeriodChange,
  compact = false,
}: {
  usageMap: Record<UsagePeriod, TotalUsageDataset> | null;
  period: UsagePeriod;
  onPeriodChange?: (p: UsagePeriod) => void;
  compact?: boolean;
}) {
  const dataset = usageMap?.[period];
  const points = dataset ? buildUsagePoints(dataset) : [];
  const totalDown = dataset ? dataset.buckets.reduce((sum, p) => sum + p.down, 0) : 0;
  const totalUp = dataset ? dataset.buckets.reduce((sum, p) => sum + p.up, 0) : 0;
  const totalAll = totalDown + totalUp;
  const formatVal = (v: number) =>
    !dataset ? '—' : dataset.unit === 'MB' ? `${Math.round(v)} MB` : `${v.toFixed(1)} GB`;

  return (
    <Card className="space-y-4 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-mono-label">TOTAL DATA USAGE OVER TIME</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-[24px] font-medium tracking-tight tabular-nums">
              {dataset && dataset.unit === 'MB' && totalAll >= 1000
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

      {dataset && (
        <SegmentBars
          data={points}
          unit={dataset.unit}
          height={compact ? 148 : 172}
          blockRows={compact ? 12 : 14}
        />
      )}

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
          {points.length > 0 ? `Avg ${formatVal(totalAll / points.length)} / ${period === 'today' ? '2h' : 'day'}` : ''}
        </span>
      </div>
    </Card>
  );
}

function SpeedTestCard({ meta }: { meta: SpeedTestMeta | null }) {
  const [phase, setPhase] = useState<'idle' | 'ping' | 'download' | 'upload' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [downMbps, setDownMbps] = useState(0);
  const [upMbps, setUpMbps] = useState(0);
  const [pingMs, setPingMs] = useState(0);
  const [jitterMs, setJitterMs] = useState(0);
  const [samples, setSamples] = useState<number[]>([]);
  const [history, setHistory] = useState<SpeedCheckResult[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!meta) return;
    setDownMbps(meta.initialDownMbps);
    setUpMbps(meta.initialUpMbps);
    setPingMs(meta.initialPingMs);
    setJitterMs(meta.initialJitterMs);
    setSamples(meta.initialSamples);
    setHistory(meta.history);
  }, [meta]);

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
          <div className="text-xs text-[var(--text-secondary)] mt-1">{meta?.serverLabel ?? 'Auto server · simulated'}</div>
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
  limitMB,
  onClick,
}: {
  item: AppUsageItem;
  period: UsagePeriod;
  selected?: boolean;
  limitMB?: number;
  onClick?: () => void;
}) {
  const mult = period === 'today' ? 1 : period === '7d' ? 6.4 : 28.2;
  const down = item.downMB * mult;
  const up = item.upMB * mult;
  const total = down + up;
  const downPct = total > 0 ? Math.round((down / total) * 100) : 0;
  const overLimit = limitMB !== undefined && total > limitMB;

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
            {limitMB !== undefined && (
              <span className={overLimit ? ' text-[var(--status-crit)]' : ' text-[var(--text-tertiary)]'}>
                {' '}/ {formatDataAmount(limitMB)}
              </span>
            )}
          </div>
        </div>
        <Sparkline data={item.series[period]} width={78} height={24} color="var(--series-1)" />
      </div>
      <div className="space-y-1">
        <div
          className="grid gap-[3px] h-1.5"
          style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={downPct}
        >
          {Array.from({ length: 24 }, (_, i) => {
            const start = i / 24;
            const end = (i + 1) / 24;
            const downFill = Math.max(0, Math.min(end, downPct / 100) - start) * 24;
            const upFill = Math.max(0, Math.min(end, 1) - Math.max(start, downPct / 100)) * 24;
            return (
              <span key={i} className="flex h-full overflow-hidden rounded-[2px] bg-[var(--bg-surface-active)]">
                {downFill > 0 && (
                  <span
                    className={overLimit ? 'h-full bg-[var(--status-crit)]' : 'h-full bg-[var(--series-1)]'}
                    style={{ width: `${downFill * 100}%` }}
                  />
                )}
                {upFill > 0 && (
                  <span
                    className={overLimit ? 'h-full bg-[var(--status-warn)]' : 'h-full bg-[var(--series-3)]'}
                    style={{ width: `${upFill * 100}%` }}
                  />
                )}
              </span>
            );
          })}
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
  const [appUsage, setAppUsage] = useState<AppUsageItem[]>([]);
  const [totalUsage, setTotalUsage] = useState<Record<UsagePeriod, TotalUsageDataset> | null>(null);
  const [speedMeta, setSpeedMeta] = useState<SpeedTestMeta | null>(null);
  const [bgItems, setBgItems] = useState<BackgroundDataEntry[]>([]);
  const [bundle, setBundle] = useState<DataBundleInfo | null>(null);
  const [uptimeEvents, setUptimeEvents] = useState<UptimeEvent[]>([]);

  useEffect(() => {
    networkApi.getAppUsage().then(setAppUsage);
    networkApi.getTotalUsage().then(setTotalUsage);
    networkApi.getSpeedTestMeta().then(setSpeedMeta);
    networkApi.getBackgroundData().then(setBgItems);
    networkApi.getDataBundle().then(setBundle);
    networkApi.getUptimeEvents().then(setUptimeEvents);
  }, []);

  const bgTotalMB = bgItems.reduce((s, x) => s + x.volumeMB, 0);
  const bgBlocked = bgItems.filter((x) => x.status === 'Blocked').length;
  const bundleRemaining = bundle ? Math.max(0, bundle.capGB - bundle.usedGB) : 0;

  return (
    <SectionLanding
      groupId="network"
      cardLayout="list"
      subtitle="Track per-app bandwidth, curb idle background transfers, and guard data caps."
      hero={
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7">
              <TotalDataUsageCard usageMap={totalUsage} period={period} onPeriodChange={setPeriod} compact />
            </div>
            <div className="xl:col-span-5">
              <SpeedTestCard meta={speedMeta} />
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
              {appUsage.slice(0, 4).map((item) => (
                <Link key={item.id} to="/network/usage" className="block">
                  <PerAppMiniCard item={item} period={period} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      }
      stats={[
        { label: 'DATA TODAY', value: bundle ? `${bundle.dailyBurnGB} GB` : '—', sublabel: 'Wi-Fi', delta: bundle ? `${Math.round((bundle.usedGB / bundle.capGB) * 100)}% used` : undefined, deltaTone: 'neutral' },
        { label: 'BACKGROUND', value: `${bgTotalMB} MB`, sublabel: `${bgItems.length} apps`, delta: `${bgBlocked} blocked`, deltaTone: 'neutral' },
        { label: 'BUNDLE LEFT', value: bundle ? `${bundleRemaining.toFixed(1)} GB` : '—', sublabel: bundle ? `of ${bundle.capGB} GB` : undefined, delta: bundle ? `${bundle.daysLeft} days left` : undefined, deltaTone: 'bad' },
        { label: 'UPTIME (30D)', value: uptimeEvents.length > 0 ? `${Math.max(0, 100 - uptimeEvents.length * 0.2).toFixed(1)}%` : '—', delta: `${uptimeEvents.length} events`, deltaTone: 'neutral' },
      ]}
    />
  );
}

export function NetworkUsagePage() {
  const [period, setPeriod] = useState<UsagePeriod>('7d');
  const [appUsage, setAppUsage] = useState<AppUsageItem[]>([]);
  const [totalUsage, setTotalUsage] = useState<Record<UsagePeriod, TotalUsageDataset> | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [dataLimit, setDataLimit] = useState<DataLimitConfig | null>(null);
  const [limitPresets, setLimitPresets] = useState<Record<DataLimitUnit, DataLimitPreset[]>>({ MB: [], GB: [] });

  // Overall limit modal state
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [draftEnabled, setDraftEnabled] = useState(true);
  const [draftValue, setDraftValue] = useState('');
  const [draftUnit, setDraftUnit] = useState<DataLimitUnit>('GB');
  const [draftPeriod, setDraftPeriod] = useState<UsagePeriod>('30d');
  const [draftWarnPct, setDraftWarnPct] = useState(80);
  const [draftAction, setDraftAction] = useState<DataLimitAction>('notify');
  const [draftError, setDraftError] = useState('');

  // Per-app limit modal state
  const [appLimitTarget, setAppLimitTarget] = useState<AppUsageItem | null>(null);
  const [appLimitInput, setAppLimitInput] = useState('');
  const [appLimitUnit, setAppLimitUnit] = useState<DataLimitUnit>('GB');
  const [appLimitError, setAppLimitError] = useState('');

  useEffect(() => {
    networkApi.getAppUsage().then((items) => {
      setAppUsage(items);
      if (items[0]) setSelectedAppId((curr) => curr || items[0].id);
    });
    networkApi.getTotalUsage().then(setTotalUsage);
    networkApi.getDataLimit().then(setDataLimit);
    networkApi.getDataLimitPresets().then(setLimitPresets);
  }, []);

  const mult = period === 'today' ? 1 : period === '7d' ? 6.4 : 28.2;

  const limitTotalMB = dataLimit ? limitToMB(dataLimit.limitValue, dataLimit.unit) : 0;
  const limitUsedMB = dataLimit && totalUsage ? getDatasetTotalMB(totalUsage[dataLimit.period]) : 0;
  const limitPct = limitTotalMB > 0 ? Math.round((limitUsedMB / limitTotalMB) * 100) : 0;
  const limitRemainingMB = limitTotalMB - limitUsedMB;

  const limitStatus = !dataLimit?.enabled
    ? { label: 'Off', tone: 'idle' as const, barTone: 'default' as const }
    : limitPct >= 100
      ? { label: 'Limit reached', tone: 'critical' as const, barTone: 'crit' as const }
      : limitPct >= dataLimit.warnPercent
        ? { label: 'Near limit', tone: 'warning' as const, barTone: 'warn' as const }
        : { label: 'Under limit', tone: 'healthy' as const, barTone: 'default' as const };

  const openLimitModal = () => {
    if (!dataLimit) return;
    setDraftEnabled(dataLimit.enabled);
    setDraftValue(String(dataLimit.limitValue));
    setDraftUnit(dataLimit.unit);
    setDraftPeriod(dataLimit.period);
    setDraftWarnPct(dataLimit.warnPercent);
    setDraftAction(dataLimit.actionOnReach);
    setDraftError('');
    setLimitModalOpen(true);
  };

  const handleToggleLimit = async (enabled: boolean) => {
    if (!dataLimit) return;
    const saved = await networkApi.saveDataLimit({ ...dataLimit, enabled });
    setDataLimit(saved);
    toast.show(enabled ? 'Data limit turned on' : 'Data limit turned off');
  };

  const handleSaveLimit = async () => {
    if (!dataLimit) return;
    const parsed = Number(draftValue.trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setDraftError('Enter a number greater than 0.');
      return;
    }
    const next: DataLimitConfig = {
      ...dataLimit,
      enabled: draftEnabled,
      limitValue: Number(parsed.toFixed(2)),
      unit: draftUnit,
      period: draftPeriod,
      warnPercent: draftWarnPct,
      actionOnReach: draftAction,
    };
    const saved = await networkApi.saveDataLimit(next);
    setDataLimit(saved);
    setLimitModalOpen(false);
    toast.success(
      'Data limit saved',
      `${saved.limitValue} ${saved.unit} for ${LIMIT_PERIOD_LABELS[saved.period]} · ${LIMIT_ACTION_LABELS[saved.actionOnReach]}.`,
    );
  };

  const handleResetLimit = async () => {
    const saved = await networkApi.resetDataLimit();
    setDataLimit(saved);
    setLimitModalOpen(false);
    toast.show('Data limit reset', `Restored to ${saved.limitValue} ${saved.unit}.`);
  };

  const openAppLimitModal = (item: AppUsageItem) => {
    setAppLimitTarget(item);
    const existingMB = dataLimit?.perAppLimitsMB[item.id];
    if (existingMB !== undefined) {
      if (existingMB >= 1000 && existingMB % 100 === 0) {
        setAppLimitUnit('GB');
        setAppLimitInput(String(existingMB / 1000));
      } else {
        setAppLimitUnit('MB');
        setAppLimitInput(String(existingMB));
      }
    } else {
      setAppLimitUnit('GB');
      setAppLimitInput('');
    }
    setAppLimitError('');
  };

  const handleSaveAppLimit = async () => {
    if (!dataLimit || !appLimitTarget) return;
    const parsed = Number(appLimitInput.trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setAppLimitError('Enter a number greater than 0.');
      return;
    }
    const nextMB = Math.round(limitToMB(parsed, appLimitUnit));
    const saved = await networkApi.saveDataLimit({
      ...dataLimit,
      perAppLimitsMB: {
        ...dataLimit.perAppLimitsMB,
        [appLimitTarget.id]: nextMB,
      },
    });
    setDataLimit(saved);
    setAppLimitTarget(null);
    toast.success('App limit saved', `${appLimitTarget.app} capped at ${formatDataAmount(nextMB)}.`);
  };

  const handleClearAppLimit = async () => {
    if (!dataLimit || !appLimitTarget) return;
    const nextLimits = { ...dataLimit.perAppLimitsMB };
    delete nextLimits[appLimitTarget.id];
    const saved = await networkApi.saveDataLimit({
      ...dataLimit,
      perAppLimitsMB: nextLimits,
    });
    setDataLimit(saved);
    setAppLimitTarget(null);
    toast.show('App limit removed', `${appLimitTarget.app} no longer has a cap.`);
  };

  const rows = appUsage.map((item) => {
    const total = (item.downMB + item.upMB) * mult;
    const limitMB = dataLimit?.enabled ? dataLimit.perAppLimitsMB[item.id] : undefined;
    return {
      id: item.id,
      app: item.app,
      down: item.downMB * mult,
      up: item.upMB * mult,
      total,
      limitMB,
      series: item.series[period],
      raw: item,
    };
  });

  const selectedItem = appUsage.find((a) => a.id === selectedAppId) ?? appUsage[0];
  const selectedAppLimitMB = selectedItem && dataLimit?.enabled ? dataLimit.perAppLimitsMB[selectedItem.id] : undefined;
  const selectedSeriesPoints = selectedItem
    ? selectedItem.series[period].map((val, i) => ({
        label: period === 'today' ? `${String(i * 2).padStart(2, '0')}:00` : period === '7d' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i] ?? `D${i + 1}` : `P${i + 1}`,
        actual: val,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="NETWORK"
        title="Usage"
        subtitle="Total data usage over time and per-application breakdown."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<SlidersHorizontal size={14} />}
              onClick={openLimitModal}
              disabled={!dataLimit}
            >
              Data limit
            </Button>
            <SegmentedControl
              size="sm"
              value={period}
              onChange={setPeriod}
              options={[{ value: 'today', label: 'Today' }, { value: '7d', label: '7d' }, { value: '30d', label: '30d' }]}
            />
          </div>
        }
      />

      <PageStateBoundary loading={!totalUsage || appUsage.length === 0 || !dataLimit}>
        <div className="space-y-6">
          <TotalDataUsageCard usageMap={totalUsage} period={period} />

          {/* Data limit summary card */}
          {dataLimit && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-medium text-[var(--text-primary)]">Data limit</span>
                    <Pill tone={limitStatus.tone}>{limitStatus.label}</Pill>
                  </div>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    {dataLimit.enabled
                      ? `Tracks usage for the ${LIMIT_PERIOD_LABELS[dataLimit.period]}. When reached: ${LIMIT_ACTION_LABELS[dataLimit.actionOnReach].toLowerCase()}.`
                      : 'Turn on to track your data allowance and get warned before you go over.'}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Toggle
                    checked={dataLimit.enabled}
                    onChange={(v) => void handleToggleLimit(v)}
                    label="Enable data limit"
                  />
                  <Button variant="secondary" size="sm" onClick={openLimitModal}>
                    Edit limit
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <div className="text-[12px] text-[var(--text-tertiary)]">Used of limit</div>
                  <div className="text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--text-primary)] mt-1.5">
                    {formatDataAmount(limitUsedMB)}{' '}
                    <span className="text-[13px] font-normal text-[var(--text-secondary)]">
                      / {dataLimit.limitValue} {dataLimit.unit}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[var(--text-tertiary)]">
                    {limitRemainingMB >= 0 ? 'Remaining' : 'Over limit by'}
                  </div>
                  <div className={`text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums mt-1.5 ${
                    dataLimit.enabled && limitRemainingMB < 0 ? 'text-[var(--status-crit)]' : 'text-[var(--text-primary)]'
                  }`}>
                    {formatDataAmount(Math.abs(limitRemainingMB))}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[var(--text-tertiary)]">Warning alert</div>
                  <div className="text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--text-primary)] mt-1.5">
                    {dataLimit.warnPercent}%
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <SegmentedProgress
                  value={Math.min(100, limitPct)}
                  segments={32}
                  tone={limitStatus.barTone}
                />
                <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)] tabular-nums">
                  <span>{limitPct}% of {dataLimit.limitValue} {dataLimit.unit} used</span>
                  <span>{LIMIT_PERIOD_LABELS[dataLimit.period]}</span>
                </div>
              </div>
            </Card>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-label">SEPARATE APP DATA GRAPHS</span>
              <span className="text-xs text-[var(--text-secondary)]">Select an app to inspect its curve</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {appUsage.map((item) => (
                <PerAppMiniCard
                  key={item.id}
                  item={item}
                  period={period}
                  limitMB={dataLimit?.enabled ? dataLimit.perAppLimitsMB[item.id] : undefined}
                  selected={item.id === selectedItem?.id}
                  onClick={() => setSelectedAppId(item.id)}
                />
              ))}
            </div>
          </div>

          {selectedItem && (
            <Card className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-label">APP TREND · {selectedItem.app.toUpperCase()}</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {formatDataAmount((selectedItem.downMB + selectedItem.upMB) * mult)} total ({period === 'today' ? 'today' : period})
                    {selectedAppLimitMB !== undefined && ` · Limit ${formatDataAmount(selectedAppLimitMB)}`}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
                    ↓ {formatDataAmount(selectedItem.downMB * mult)} · ↑ {formatDataAmount(selectedItem.upMB * mult)}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openAppLimitModal(selectedItem)}
                  >
                    {selectedAppLimitMB !== undefined ? 'Edit app limit' : 'Set app limit'}
                  </Button>
                </div>
              </div>
              <TrendLineChart
                data={selectedSeriesPoints}
                unit={period === 'today' ? 'MB' : 'GB'}
                height={150}
              />
            </Card>
          )}

          <DataTable
            rows={rows}
            getRowId={(r) => r.id}
            columns={[
              { id: 'app', header: 'Application', sortValue: (r) => r.app, cell: (r) => <span className="font-medium">{r.app}</span> },
              { id: 'down', header: 'Download', align: 'right', sortValue: (r) => r.down, cell: (r) => <span className="font-mono text-xs tabular-nums">{formatDataAmount(r.down)}</span> },
              { id: 'up', header: 'Upload', align: 'right', sortValue: (r) => r.up, cell: (r) => <span className="font-mono text-xs tabular-nums">{formatDataAmount(r.up)}</span> },
              { id: 'tot', header: 'Total', align: 'right', sortValue: (r) => r.total, cell: (r) => <span className="font-mono text-xs font-medium tabular-nums">{formatDataAmount(r.total)}</span> },
              {
                id: 'limit',
                header: 'Limit',
                align: 'right',
                sortValue: (r) => r.limitMB ?? -1,
                cell: (r) => (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openAppLimitModal(r.raw);
                    }}
                    className={`text-xs tabular-nums cursor-pointer hover:underline ${
                      r.limitMB !== undefined && r.total > r.limitMB
                        ? 'text-[var(--status-crit)] font-medium'
                        : r.limitMB !== undefined
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-tertiary)]'
                    }`}
                  >
                    {r.limitMB !== undefined ? formatDataAmount(r.limitMB) : 'Set limit'}
                  </button>
                ),
              },
              { id: 'trend', header: 'Trend', align: 'right', cell: (r) => <div className="flex justify-end"><Sparkline data={r.series} width={76} height={22} /></div> },
            ]}
          />
        </div>
      </PageStateBoundary>

      {/* Set overall data limit modal */}
      <Modal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        title="Set data limit"
        subtitle="Choose how much data you want to allow before getting warned."
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => void handleResetLimit()}>
              Reset default
            </Button>
            <div className="flex-1" />
            <Button variant="secondary" size="sm" onClick={() => setLimitModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleSaveLimit()}>
              Save limit
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
            <div>
              <div className="text-[13px] font-medium text-[var(--text-primary)]">Enable data limit</div>
              <div className="text-[12px] text-[var(--text-secondary)]">Monitor total usage against this allowance.</div>
            </div>
            <Toggle checked={draftEnabled} onChange={setDraftEnabled} label="Enable data limit" />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-[var(--text-secondary)]">Limit amount</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                step="any"
                value={draftValue}
                onChange={(e) => {
                  setDraftValue(e.target.value);
                  if (draftError) setDraftError('');
                }}
                placeholder="Enter amount"
                className="flex-1"
              />
              <Select
                value={draftUnit}
                onChange={(e) => setDraftUnit(e.target.value as DataLimitUnit)}
                className="w-[96px]"
                aria-label="Data limit unit"
              >
                <option value="MB">MB</option>
                <option value="GB">GB</option>
              </Select>
            </div>
            {draftError && <div className="text-[12px] text-[var(--status-crit)]">{draftError}</div>}
          </div>

          {limitPresets[draftUnit]?.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[12px] text-[var(--text-secondary)]">Quick presets</div>
              <div className="flex flex-wrap gap-2">
                {limitPresets[draftUnit].map((preset) => (
                  <Button
                    key={preset.label}
                    variant={Number(draftValue) === preset.value ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => {
                      setDraftValue(String(preset.value));
                      setDraftError('');
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[12px] font-medium text-[var(--text-secondary)]">Limit period</div>
            <SegmentedControl
              value={draftPeriod}
              onChange={setDraftPeriod}
              options={[
                { value: 'today', label: 'Today' },
                { value: '7d', label: '7 days' },
                { value: '30d', label: '30 days' },
              ]}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">Warn me at</label>
              <Select
                value={String(draftWarnPct)}
                onChange={(e) => setDraftWarnPct(Number(e.target.value))}
                className="w-full"
                aria-label="Warning threshold"
              >
                <option value="50">50%</option>
                <option value="70">70%</option>
                <option value="80">80%</option>
                <option value="90">90%</option>
                <option value="95">95%</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">When limit is reached</label>
              <Select
                value={draftAction}
                onChange={(e) => setDraftAction(e.target.value as DataLimitAction)}
                className="w-full"
                aria-label="Action when limit is reached"
              >
                <option value="notify">Send a notification</option>
                <option value="pause_background">Pause background data</option>
                <option value="throttle">Slow down heavy apps</option>
              </Select>
            </div>
          </div>
        </div>
      </Modal>

      {/* Per-app data limit modal */}
      <Modal
        open={!!appLimitTarget}
        onClose={() => setAppLimitTarget(null)}
        title={appLimitTarget ? `Limit for ${appLimitTarget.app}` : 'App data limit'}
        subtitle="Set a cap for this application during the active period."
        size="sm"
        footer={
          <>
            {appLimitTarget && dataLimit?.perAppLimitsMB[appLimitTarget.id] !== undefined && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleClearAppLimit()}
                className="text-[var(--status-crit)]"
              >
                Remove limit
              </Button>
            )}
            <div className="flex-1" />
            <Button variant="secondary" size="sm" onClick={() => setAppLimitTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleSaveAppLimit()}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <label className="text-[12px] font-medium text-[var(--text-secondary)]">Maximum data</label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              step="any"
              value={appLimitInput}
              onChange={(e) => {
                setAppLimitInput(e.target.value);
                if (appLimitError) setAppLimitError('');
              }}
              placeholder="e.g. 10"
              className="flex-1"
              autoFocus
            />
            <Select
              value={appLimitUnit}
              onChange={(e) => setAppLimitUnit(e.target.value as DataLimitUnit)}
              className="w-[96px]"
              aria-label="App limit unit"
            >
              <option value="MB">MB</option>
              <option value="GB">GB</option>
            </Select>
          </div>
          {appLimitError && <div className="text-[12px] text-[var(--status-crit)]">{appLimitError}</div>}
        </div>
      </Modal>
    </div>
  );
}

export function BackgroundDataPage() {
  const [items, setItems] = useState<BackgroundDataEntry[]>([]);

  useEffect(() => {
    networkApi.getBackgroundData().then(setItems);
  }, []);

  const totalMB = items.reduce((sum, x) => sum + x.volumeMB, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="NETWORK"
        title="Background data detector"
        subtitle={items.length > 0 ? `${items.length} apps used ${totalMB} MB in the background today.` : 'Monitor background transfers.'}
      />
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
  const [bundle, setBundle] = useState<DataBundleInfo | null>(null);

  useEffect(() => {
    networkApi.getDataBundle().then(setBundle);
  }, []);

  const remaining = bundle ? Math.max(0, bundle.capGB - bundle.usedGB) : 0;
  const usedPct = bundle && bundle.capGB > 0 ? Math.round((bundle.usedGB / bundle.capGB) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader kicker="NETWORK" title="Data bundle tracker" subtitle="Keep metered hotspot plans from running dry unexpectedly." />
      <PageStateBoundary loading={!bundle}>
        {bundle && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatTile label="REMAINING" value={`${remaining.toFixed(1)} GB`} sublabel={`of ${bundle.capGB} GB`} delta={`Runs out in ${bundle.daysLeft} days`} deltaTone="bad" />
              <StatTile label="DAILY BURN" value={`${bundle.dailyBurnGB} GB`} sublabel="average" />
              <StatTile label="AUTO-GUARD" value={`${bundle.criticalThresholdPct}%`} sublabel="blocks heavy apps" delta={`Alert at ${bundle.warnThresholdPct}%`} deltaTone="neutral" />
            </div>
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-label">CYCLE USAGE · {bundle.billingPeriod}</span>
                <span className="font-mono text-xs tabular-nums">{usedPct}% used</span>
              </div>
              <ProgressBar value={usedPct} tone={usedPct >= bundle.warnThresholdPct ? 'warn' : 'default'} segmented showMarkers />
            </Card>
          </div>
        )}
      </PageStateBoundary>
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
  const [speedData, setSpeedData] = useState<SpeedLogPoint[]>([]);
  const [speedMeta, setSpeedMeta] = useState<SpeedTestMeta | null>(null);

  useEffect(() => {
    networkApi.getUptimeEvents().then(setEvents);
    networkApi.getSpeedLog().then(setSpeedData);
    networkApi.getSpeedTestMeta().then(setSpeedMeta);
  }, []);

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
          <SpeedTestCard meta={speedMeta} />
        </div>
      </div>
      <DataTable
        rows={events}
        getRowId={(r) => r.id}
        columns={[
          { id: 'time', header: 'Time', cell: (r) => <span className="font-mono text-xs">{r.time}</span> },
          {
            id: 'type',
            header: 'Event',
            cell: (r) => (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ background: r.type === 'Outage' ? 'var(--status-crit)' : 'var(--status-warn)' }}
                />
                {r.type}
              </span>
            ),
          },
          { id: 'dur', header: 'Duration', align: 'right', cell: (r) => <span className="font-mono text-xs">{r.durationSec}s</span> },
          { id: 'note', header: 'Detail', cell: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.note}</span> },
        ]}
      />
    </div>
  );
}
