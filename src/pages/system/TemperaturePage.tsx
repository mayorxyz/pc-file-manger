import { useEffect, useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Fan,
  Thermometer,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { Button, Card, Pill, SegmentedControl } from '../../components/ui';
import { DataTable } from '../../components/data';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { thermalApi } from '../../api/thermal';
import { automationApi } from '../../api/automation';
import { useActionLogStore } from '../../store/actionLog';
import { toast } from '../../store/toasts';
import type {
  AlertThresholdItem,
  ThermalSensorKey,
  ThermalSensorSpec,
  ThermalSnapshot,
} from '../../types';

const metricClass =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums text-[var(--text-primary)]';

const GRAPH_WIDTH = 600;

function smoothPath(points: [number, number][]) {
  if (points.length < 2) return '';
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Smooth 60-second temperature area graph matching the transfer speed graph look. */
function TemperatureAreaGraph({
  samples,
  color,
  limitC,
  height = 170,
}: {
  samples: number[];
  color: string;
  limitC: number;
  height?: number;
}) {
  const uid = useId();
  const minVal = 20;
  const maxVal = Math.max(100, Math.ceil((Math.max(...samples, limitC) + 8) / 10) * 10);
  const range = Math.max(10, maxVal - minVal);
  const count = samples.length;
  const stepX = GRAPH_WIDTH / Math.max(1, count - 1);

  const points: [number, number][] = samples.map((sample, i) => [
    i * stepX,
    height - ((Math.min(maxVal, Math.max(minVal, sample)) - minVal) / range) * (height - 10) - 5,
  ]);

  const line = smoothPath(points);
  const area = line
    ? `${line} L ${points[count - 1][0]} ${height} L ${points[0][0]} ${height} Z`
    : '';
  const limitY =
    height - ((Math.min(maxVal, Math.max(minVal, limitC)) - minVal) / range) * (height - 10) - 5;

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      <span className="absolute left-2.5 top-2 text-[11px] text-[var(--text-tertiary)] tabular-nums">
        {maxVal}°C
      </span>
      <span className="absolute left-2.5 bottom-2 text-[11px] text-[var(--text-tertiary)] tabular-nums">
        {minVal}°C
      </span>
      <span className="absolute right-2.5 bottom-2 text-[11px] text-[var(--text-tertiary)]">
        Now
      </span>
      <span className="absolute left-1/2 bottom-2 -translate-x-1/2 text-[11px] text-[var(--text-tertiary)]">
        60s ago
      </span>

      <svg
        viewBox={`0 0 ${GRAPH_WIDTH} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`temp-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={`h-${fraction}`}
            x1={0}
            x2={GRAPH_WIDTH}
            y1={height * fraction}
            y2={height * fraction}
            stroke="var(--border-hairline)"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={`v-${fraction}`}
            y1={0}
            y2={height}
            x1={GRAPH_WIDTH * fraction}
            x2={GRAPH_WIDTH * fraction}
            stroke="var(--border-hairline)"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <line
          x1={0}
          x2={GRAPH_WIDTH}
          y1={limitY}
          y2={limitY}
          stroke="var(--status-warn)"
          strokeDasharray="5 4"
          strokeOpacity="0.7"
          vectorEffect="non-scaling-stroke"
        />
        {area && <path d={area} fill={`url(#temp-grad-${uid})`} />}
        {line && (
          <path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </div>
  );
}

function sensorStatus(tempC: number, spec: ThermalSensorSpec) {
  if (tempC >= spec.highC) {
    return { label: 'high', tone: 'critical' as const, color: 'var(--status-crit)' };
  }
  if (tempC > spec.normalMaxC) {
    return { label: 'warm', tone: 'warning' as const, color: 'var(--status-warn)' };
  }
  return { label: 'normal', tone: 'healthy' as const, color: 'var(--status-good)' };
}

function fanStatus(rpm: number, maxRpm: number) {
  const pct = maxRpm > 0 ? Math.round((rpm / maxRpm) * 100) : 0;
  if (pct < 25) return { label: 'Idle', pillTone: 'neutral' as const, barTone: 'default' as const, pct };
  if (pct >= 75) return { label: 'High', pillTone: 'warning' as const, barTone: 'warn' as const, pct };
  return { label: 'Normal', pillTone: 'healthy' as const, barTone: 'good' as const, pct };
}

export function TemperaturePage() {
  const navigate = useNavigate();
  const addLogEntry = useActionLogStore((s) => s.addEntry);

  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState<ThermalSnapshot | null>(null);
  const [thresholds, setThresholds] = useState<AlertThresholdItem[]>([]);
  const [selectedSensor, setSelectedSensor] = useState<ThermalSensorKey>('cpu');
  const [historyOpen, setHistoryOpen] = useState(false);

  const [liveTemps, setLiveTemps] = useState<Record<'cpu' | 'gpu' | 'ssd' | 'battery', number>>({
    cpu: 0,
    gpu: 0,
    ssd: 0,
    battery: 0,
  });
  const [series, setSeries] = useState<Record<ThermalSensorKey, number[]>>({
    cpu: [],
    gpu: [],
    ssd: [],
  });
  const [liveFans, setLiveFans] = useState<ThermalSnapshot['fans']>([]);

  useEffect(() => {
    let active = true;
    Promise.all([thermalApi.getSnapshot(), automationApi.getAlertThresholds()]).then(
      ([snap, alertRows]) => {
        if (!active) return;
        setSnapshot(snap);
        setThresholds(alertRows);
        setLiveFans(snap.fans);
        const byKey = Object.fromEntries(snap.sensors.map((s) => [s.key, s])) as Record<
          'cpu' | 'gpu' | 'ssd' | 'battery',
          ThermalSensorSpec
        >;
        setLiveTemps({
          cpu: byKey.cpu.currentC,
          gpu: byKey.gpu.currentC,
          ssd: byKey.ssd.currentC,
          battery: byKey.battery.currentC,
        });
        setSeries({
          cpu: byKey.cpu.history60s ?? [byKey.cpu.currentC],
          gpu: byKey.gpu.history60s ?? [byKey.gpu.currentC],
          ssd: byKey.ssd.history60s ?? [byKey.ssd.currentC],
        });
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  // Simulated 1-second live temperature & fan updates derived from loaded snapshot
  useEffect(() => {
    if (!snapshot) return;
    const bases = Object.fromEntries(snapshot.sensors.map((s) => [s.key, s.currentC])) as Record<
      'cpu' | 'gpu' | 'ssd' | 'battery',
      number
    >;

    const timer = window.setInterval(() => {
      const jitter = (val: number, base: number, spread: number, min: number, max: number) => {
        const pull = (base - val) * 0.22;
        const delta = (Math.random() - 0.5) * spread + pull;
        return Math.round(Math.min(max, Math.max(min, val + delta)));
      };

      setLiveTemps((prev) => {
        const next = {
          cpu: jitter(prev.cpu, bases.cpu, 3.2, 32, 98),
          gpu: jitter(prev.gpu, bases.gpu, 2.4, 30, 92),
          ssd: jitter(prev.ssd, bases.ssd, 1.4, 28, 72),
          battery: jitter(prev.battery, bases.battery, 0.8, 24, 52),
        };
        setSeries((s) => ({
          cpu: [...s.cpu.slice(-59), next.cpu],
          gpu: [...s.gpu.slice(-59), next.gpu],
          ssd: [...s.ssd.slice(-59), next.ssd],
        }));
        return next;
      });

      setLiveFans((prev) =>
        prev.map((fan, i) => {
          const baseRpm = snapshot.fans[i]?.rpm ?? fan.rpm;
          const nextRpm = Math.round(
            Math.min(fan.maxRpm, Math.max(600, fan.rpm + (Math.random() - 0.5) * 140 + (baseRpm - fan.rpm) * 0.2)),
          );
          return { ...fan, rpm: nextRpm };
        }),
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [snapshot]);

  const cpuLimit = useMemo(() => {
    const match = thresholds.find((t) => t.id === 'cpu');
    const parsed = match ? Number(match.val) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : (snapshot?.cpuLimitDefaultC ?? 85);
  }, [thresholds, snapshot]);

  const ssdLimit = useMemo(() => {
    const match = thresholds.find((t) => t.id === 'ssd');
    const parsed = match ? Number(match.val) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : (snapshot?.ssdLimitDefaultC ?? 60);
  }, [thresholds, snapshot]);

  const sensorSpecs = useMemo(() => {
    if (!snapshot) return {} as Record<'cpu' | 'gpu' | 'ssd' | 'battery', ThermalSensorSpec>;
    return Object.fromEntries(snapshot.sensors.map((s) => [s.key, s])) as Record<
      'cpu' | 'gpu' | 'ssd' | 'battery',
      ThermalSensorSpec
    >;
  }, [snapshot]);

  const hottest = useMemo(() => {
    if (!snapshot) return null;
    return snapshot.sensors
      .map((s) => ({ spec: s, temp: liveTemps[s.key] }))
      .sort((a, b) => b.temp - a.temp)[0];
  }, [snapshot, liveTemps]);

  const verdict = useMemo(() => {
    if (!hottest) return null;
    const status = sensorStatus(hottest.temp, hottest.spec);
    if (status.tone === 'critical') {
      return { title: 'Hot', detail: `${hottest.spec.label} is running hot at ${hottest.temp}°C.`, tone: status.tone };
    }
    if (status.tone === 'warning') {
      return { title: 'Warm', detail: `${hottest.spec.label} is warming up at ${hottest.temp}°C.`, tone: status.tone };
    }
    return { title: 'Running cool', detail: `Hottest part is ${hottest.spec.label} at ${hottest.temp}°C.`, tone: status.tone };
  }, [hottest]);

  const exceededWarning = useMemo(() => {
    if (!snapshot) return null;
    const topApp = snapshot.heatApps[0]?.name;
    if (liveTemps.cpu >= cpuLimit) {
      return { component: 'CPU', temp: liveTemps.cpu, limit: cpuLimit, severe: liveTemps.cpu >= cpuLimit + 5, topApp };
    }
    if (liveTemps.ssd >= ssdLimit) {
      return { component: 'SSD', temp: liveTemps.ssd, limit: ssdLimit, severe: liveTemps.ssd >= ssdLimit + 5, topApp };
    }
    return null;
  }, [snapshot, liveTemps, cpuLimit, ssdLimit]);

  const activeSpec = sensorSpecs[selectedSensor];
  const activeTemp = liveTemps[selectedSensor];
  const activeStatus = activeSpec ? sensorStatus(activeTemp, activeSpec) : null;
  const activeLimit = selectedSensor === 'ssd' ? ssdLimit : cpuLimit;

  const handleOpenProcesses = () => {
    addLogEntry({
      operation: 'Inspect thermals',
      source: `Opened Processes from Temperature & fans (${hottest?.spec.label ?? 'CPU'} ${hottest?.temp ?? 0}°C)`,
      destination: 'Processes',
      sizeBytes: 0,
      status: 'Completed',
      undoable: false,
    });
    toast.show('Opening Processes', 'Check live CPU and GPU usage.');
    navigate('/performance/processes');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="System"
        title="Temperature and fans"
        subtitle="How hot the PC is right now, and what is heating it up."
      />

      <PageStateBoundary loading={loading || !snapshot}>
        {snapshot && verdict && (
          <div className="space-y-5">
            {/* Over-limit warning banner */}
            {exceededWarning && (
              <Card
                className="flex flex-wrap items-center justify-between gap-3"
                style={{
                  borderColor: exceededWarning.severe ? 'var(--status-crit-border)' : 'var(--status-warn-border)',
                  backgroundColor: exceededWarning.severe ? 'var(--status-crit-bg)' : 'var(--status-warn-bg)',
                }}
              >
                <div className="flex items-start gap-2.5 text-[13px] text-[var(--text-primary)]">
                  <AlertTriangle
                    size={16}
                    className={`shrink-0 mt-0.5 ${exceededWarning.severe ? 'text-[var(--status-crit)]' : 'text-[var(--status-warn)]'}`}
                  />
                  <span>
                    <strong>{exceededWarning.component} passed your alert limit</strong> ({exceededWarning.temp}°C vs {exceededWarning.limit}°C limit).
                    {exceededWarning.topApp ? ` ${exceededWarning.topApp} is contributing the most heat right now.` : ''}
                  </span>
                </div>
                <Button size="sm" variant="secondary" onClick={handleOpenProcesses}>
                  Open in Processes
                </Button>
              </Card>
            )}

            {/* Verdict card */}
            <Card
              className="flex flex-wrap items-center justify-between gap-4"
              style={{
                borderColor:
                  verdict.tone === 'critical'
                    ? 'var(--status-crit-border)'
                    : verdict.tone === 'warning'
                      ? 'var(--status-warn-border)'
                      : 'var(--status-good-border)',
              }}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="w-10 h-10 rounded-[var(--radius-control)] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor:
                      verdict.tone === 'critical'
                        ? 'var(--status-crit-bg)'
                        : verdict.tone === 'warning'
                          ? 'var(--status-warn-bg)'
                          : 'var(--status-good-bg)',
                    color:
                      verdict.tone === 'critical'
                        ? 'var(--status-crit)'
                        : verdict.tone === 'warning'
                          ? 'var(--status-warn)'
                          : 'var(--status-good)',
                  }}
                >
                  <Thermometer size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                      {verdict.title}
                    </span>
                    <Pill tone={verdict.tone} hideDot>
                      Live
                    </Pill>
                  </div>
                  <div className="text-[13px] text-[var(--text-secondary)]">{verdict.detail}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[12px] text-[var(--text-tertiary)]">Alert limits</div>
                <div className="text-[13px] tabular-nums text-[var(--text-secondary)]">
                  CPU {cpuLimit}°C · SSD {ssdLimit}°C
                </div>
              </div>
            </Card>

            {/* Summary tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {snapshot.sensors.map((spec) => {
                const temp = liveTemps[spec.key];
                const st = sensorStatus(temp, spec);
                return (
                  <Card key={spec.key} className="px-4 py-3.5 min-w-0">
                    <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{spec.label}</div>
                    <div className={`${metricClass} truncate`}>{temp}°C</div>
                    <div className="flex items-center gap-1.5 mt-1.5 text-[12px]">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                      <span className="text-[var(--text-secondary)]">{st.label}</span>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Live graph card */}
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold">Live temperature</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Last 60 seconds, updated every second. Dashed amber line marks the alert limit.
                  </div>
                </div>
                <SegmentedControl
                  size="sm"
                  value={selectedSensor}
                  onChange={setSelectedSensor}
                  options={[
                    { value: 'cpu', label: 'CPU' },
                    { value: 'gpu', label: 'GPU' },
                    { value: 'ssd', label: 'SSD' },
                  ]}
                />
              </div>

              {series[selectedSensor].length > 1 && activeStatus && (
                <TemperatureAreaGraph
                  samples={series[selectedSensor]}
                  color={activeStatus.color}
                  limitC={activeLimit}
                  height={176}
                />
              )}
            </Card>

            {/* Fans & Top heating apps */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <Card className="lg:col-span-5 space-y-4">
                <div>
                  <div className="text-[14px] font-semibold">Fans</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Current fan speed and cooling status.
                  </div>
                </div>
                <div className="space-y-4">
                  {liveFans.map((fan) => {
                    const st = fanStatus(fan.rpm, fan.maxRpm);
                    return (
                      <div key={fan.id} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                            <Fan size={14} className="text-[var(--text-tertiary)]" />
                            {fan.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                              {fan.rpm.toLocaleString()} RPM
                            </span>
                            <Pill tone={st.pillTone} hideDot>
                              {st.label}
                            </Pill>
                          </div>
                        </div>
                        <SegmentedProgress value={st.pct} segments={24} tone={st.barTone} />
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card className="lg:col-span-7 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[14px] font-semibold">What is heating it up</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Top apps ranked by their share of CPU and GPU heat.
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      iconRight={<ArrowUpRight size={13} />}
                      onClick={handleOpenProcesses}
                    >
                      Open in Processes
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {snapshot.heatApps.slice(0, 5).map((app) => (
                      <div key={app.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-[13px]">
                          <span className="font-medium text-[var(--text-primary)] truncate">
                            {app.name}
                          </span>
                          <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                            CPU {app.cpuPercent}% · GPU {app.gpuPercent}%
                          </span>
                        </div>
                        <SegmentedProgress
                          value={app.heatSharePercent}
                          segments={28}
                          tone={app.heatSharePercent >= 30 ? 'warn' : 'default'}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            {/* Collapsible 24-hour History */}
            <Card padding="none" className="overflow-hidden">
              <button
                type="button"
                onClick={() => setHistoryOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  {historyOpen ? (
                    <ChevronDown size={15} className="text-[var(--text-tertiary)]" />
                  ) : (
                    <ChevronRight size={15} className="text-[var(--text-tertiary)]" />
                  )}
                  <div>
                    <div className="text-[14px] font-semibold">History</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Hourly readings from the last 24 hours.
                    </div>
                  </div>
                </div>
                <span className="text-xs text-[var(--text-secondary)]">
                  {historyOpen ? 'Hide' : 'Show'}
                </span>
              </button>

              {historyOpen && (
                <div className="border-t border-[var(--border-hairline)]">
                  <DataTable
                    rows={snapshot.hourlyHistory}
                    getRowId={(r) => r.hour}
                    columns={[
                      {
                        id: 'hour',
                        header: 'Time',
                        cell: (r) => <span className="font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">{r.hour}</span>,
                      },
                      {
                        id: 'cpu',
                        header: 'CPU',
                        align: 'right',
                        sortValue: (r) => r.cpuC,
                        cell: (r) => <span className="font-mono text-[12px] tabular-nums">{r.cpuC}°C</span>,
                      },
                      {
                        id: 'gpu',
                        header: 'GPU',
                        align: 'right',
                        sortValue: (r) => r.gpuC,
                        cell: (r) => <span className="font-mono text-[12px] tabular-nums">{r.gpuC}°C</span>,
                      },
                      {
                        id: 'ssd',
                        header: 'SSD',
                        align: 'right',
                        sortValue: (r) => r.ssdC,
                        cell: (r) => <span className="font-mono text-[12px] tabular-nums">{r.ssdC}°C</span>,
                      },
                      {
                        id: 'battery',
                        header: 'Battery',
                        align: 'right',
                        sortValue: (r) => r.batteryC,
                        cell: (r) => <span className="font-mono text-[12px] tabular-nums">{r.batteryC}°C</span>,
                      },
                      {
                        id: 'fan',
                        header: 'Fan speed',
                        align: 'right',
                        sortValue: (r) => r.fanRpm,
                        cell: (r) => (
                          <span className="font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">
                            {r.fanRpm.toLocaleString()} RPM
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              )}
            </Card>
          </div>
        )}
      </PageStateBoundary>
    </div>
  );
}
