import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanSearch, Trash2, Copy, Power, ArrowUpRight } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { Button, Card, Pill } from '../../components/ui';
import { GaugeArc, SegmentBars, Sparkline, StatTile } from '../../components/data';
import { storageApi } from '../../api/storage';
import { automationApi } from '../../api/automation';
import { useTickerStore } from '../../store/ticker';
import { toast } from '../../store/toasts';
import { formatBytes } from '../../lib/format';
import type { AlertItem, FolderSummary, StorageDayPoint } from '../../types';

export function HomePage() {
  const navigate = useNavigate();
  const [days, setDays] = useState<StorageDayPoint[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const cpu = useTickerStore((s) => s.cpu);
  const ramPercent = useTickerStore((s) => s.ramPercent);
  const ramUsedGB = useTickerStore((s) => s.ramUsedGB);
  const ramTotalGB = useTickerStore((s) => s.ramTotalGB);
  const diskActive = useTickerStore((s) => s.diskActive);
  const diskReadMBs = useTickerStore((s) => s.diskReadMBs);
  const netDownMbps = useTickerStore((s) => s.netDownMbps);

  useEffect(() => {
    storageApi.getStorage30Days().then(setDays);
    storageApi.getLargestFolders().then(setFolders);
    automationApi.getAlerts().then((list) => setAlerts(list.slice(0, 3)));
  }, []);

  const segmentData = days.map((d) => ({
    label: d.label,
    total: d.totalGB,
    segments: [
      { key: 'apps', label: 'Apps', value: d.appsGB, color: 'var(--series-1)' },
      { key: 'media', label: 'Media', value: d.mediaGB, color: 'var(--series-2)' },
      { key: 'system', label: 'System', value: d.systemGB, color: 'var(--series-3)' },
      { key: 'other', label: 'Other', value: d.otherGB, color: 'var(--series-4)' },
    ],
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="DESKTOP-ALEX-X1 · WINDOWS 11 PRO"
        title="Overview"
        subtitle="Calm summary of disk capacity, live load, and items worth reviewing."
      />

      <PageStateBoundary>
        <div className="space-y-6">
          {/* Row 1: Headline KPI tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile
              label="FREE SPACE"
              value="41 GB"
              sublabel="of 237 GB"
              delta="-6.2 GB"
              deltaTone="bad"
              deltaCaption="vs last week"
            />
            <StatTile
              label="RECLAIMABLE"
              value="18.4 GB"
              sublabel="ready"
              delta="+3.1 GB"
              deltaTone="good"
              deltaCaption="since last clean"
            />
            <StatTile
              label="DATA TODAY"
              value="2.1 GB"
              sublabel="Wi-Fi"
              delta="-14%"
              deltaTone="good"
              deltaCaption="vs daily avg"
            />
            <StatTile
              label="BATTERY HEALTH"
              value="86%"
              sublabel="46.8 Wh"
              delta="-2%"
              deltaTone="bad"
              deltaCaption="this month"
            />
          </div>

          {/* Row 2: Segmented storage chart + Live gauge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <Card className="lg:col-span-8 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <div className="font-mono-label">STORAGE · LAST 30 DAYS</div>
                  <div className="text-[15px] font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
                    196.0 GB used on C:
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                  {[
                    { label: 'Apps', color: 'var(--series-1)' },
                    { label: 'Media', color: 'var(--series-2)' },
                    { label: 'System', color: 'var(--series-3)' },
                    { label: 'Other', color: 'var(--series-4)' },
                  ].map((item) => (
                    <span key={item.label} className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-[2px]" style={{ backgroundColor: item.color }} />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
              {segmentData.length > 0 && <SegmentBars data={segmentData} height={184} blockRows={16} />}
            </Card>

            <Card className="lg:col-span-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-mono-label">LIVE NOW</span>
                <Pill tone="running">Sampling 1s</Pill>
              </div>
              <div className="my-2 flex justify-center">
                <GaugeArc value={cpu} label="CPU LOAD" size={208} />
              </div>
              <div className="divide-y divide-[var(--border-hairline)] text-[13px]">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">RAM</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {ramUsedGB} / {ramTotalGB} GB ({ramPercent}%)
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">Disk C:</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {diskActive}% · {diskReadMBs} MB/s
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[var(--text-secondary)]">Network</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {netDownMbps} Mbps down
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Row 3: Largest folders + Needs attention */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <Card padding="none" className="lg:col-span-7 overflow-hidden flex flex-col">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
                <span className="font-mono-label">LARGEST FOLDERS</span>
                <button
                  type="button"
                  onClick={() => navigate('/storage/analyzer')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open analyzer <ArrowUpRight size={13} />
                </button>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-[13px] border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] h-9">
                      <th className="px-5 text-left font-mono-label">Folder</th>
                      <th className="px-3 text-right font-mono-label">Size</th>
                      <th className="px-3 text-right font-mono-label hidden sm:table-cell">30d growth</th>
                      <th className="px-5 text-right font-mono-label">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {folders.map((f) => (
                      <tr
                        key={f.id}
                        style={{ height: 'var(--row-height)' }}
                        className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-surface-hover)] transition-colors"
                      >
                        <td className="px-5 min-w-0">
                          <div className="font-medium text-[var(--text-primary)] truncate">{f.name}</div>
                          <div className="font-mono text-[11px] text-[var(--text-tertiary)] truncate">{f.path}</div>
                        </td>
                        <td className="px-3 text-right font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {formatBytes(f.sizeBytes)}
                        </td>
                        <td className="px-3 text-right hidden sm:table-cell">
                          <div className="flex justify-end">
                            <Sparkline data={f.growth30d} width={76} height={22} />
                          </div>
                        </td>
                        <td className="px-5 text-right">
                          <Button size="sm" variant="secondary" onClick={() => navigate('/storage/analyzer')}>
                            Review
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card padding="none" className="lg:col-span-5 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
                <span className="font-mono-label">NEEDS ATTENTION</span>
                <button
                  type="button"
                  onClick={() => {
                    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
                    toast.show('All alerts marked read');
                  }}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-[var(--border-hairline)] flex-1">
                {alerts.map((al) => (
                  <div key={al.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Pill tone={al.tone === 'critical' ? 'critical' : al.tone === 'warning' ? 'warning' : 'healthy'}>
                          {al.tone === 'critical' ? 'Action' : al.tone === 'warning' ? 'Warning' : 'OK'}
                        </Pill>
                        <span className="font-mono text-[10px] text-[var(--text-tertiary)]">{al.time}</span>
                      </div>
                      <div className="text-[13.5px] font-medium text-[var(--text-primary)]">{al.title}</div>
                      <p className="text-[12px] text-[var(--text-secondary)] leading-snug">{al.detail}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => navigate(al.actionPath)}>
                      {al.actionLabel}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Row 4: Quick actions strip */}
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-label px-2">QUICK ACTIONS</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                iconLeft={<ScanSearch size={14} />}
                onClick={() => navigate('/storage/drives/c')}
              >
                Scan C:
              </Button>
              <Button
                variant="secondary"
                size="sm"
                iconLeft={<Trash2 size={14} />}
                onClick={() => navigate('/storage/cleanup/junk')}
              >
                Clean junk
              </Button>
              <Button
                variant="secondary"
                size="sm"
                iconLeft={<Copy size={14} />}
                onClick={() => navigate('/storage/cleanup/duplicates')}
              >
                Find duplicates
              </Button>
              <Button
                variant="secondary"
                size="sm"
                iconLeft={<Power size={14} />}
                onClick={() => navigate('/system/firmware')}
              >
                Restart to firmware
              </Button>
            </div>
          </Card>
        </div>
      </PageStateBoundary>
    </div>
  );
}
