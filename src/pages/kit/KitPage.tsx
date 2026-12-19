import { useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import {
  Button,
  Card,
  Checkbox,
  ConfirmModal,
  EmptyState,
  Input,
  KbdChip,
  Pill,
  ProgressBar,
  SegmentedControl,
  Select,
  Skeleton,
  Tabs,
  Toggle,
} from '../../components/ui';
import { GaugeArc, LiveGraph, SegmentBars, Sparkline, StatTile } from '../../components/data';
import { toast } from '../../store/toasts';

export function KitPage() {
  const [toggle, setToggle] = useState(true);
  const [checked, setChecked] = useState(true);
  const [seg, setSeg] = useState<'tree' | 'map' | 'list'>('tree');
  const [tab, setTab] = useState('overview');
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="DESIGN SYSTEM"
        title="Component Kit"
        subtitle="Reference gallery of DiskPilot tokens, controls, status pills, and data visualizations."
      />

      <Card className="space-y-4">
        <div className="font-mono-label">BUTTONS & SHORTCUTS</div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" shortcut="Ctrl+K" onClick={() => toast.show('Primary clicked')}>
            Scan now
          </Button>
          <Button variant="secondary" onClick={() => toast.success('Saved settings')}>
            Secondary
          </Button>
          <Button variant="ghost">Ghost action</Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Delete permanently
          </Button>
          <KbdChip>Alt+Left</KbdChip>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="font-mono-label">STATUS PILLS</div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Pill tone="healthy">Healthy</Pill>
          <Pill tone="warning">Warning</Pill>
          <Pill tone="critical">Critical</Pill>
          <Pill tone="idle">Paused</Pill>
          <Pill tone="running">Running</Pill>
          <Pill tone="neutral">Not measured</Pill>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="font-mono-label">FORM CONTROLS & NAVIGATION</div>
        <div className="flex flex-wrap items-center gap-4">
          <Toggle checked={toggle} onChange={setToggle} label="Sample toggle" />
          <Checkbox checked={checked} onChange={setChecked} label="Sample checkbox" />
          <Checkbox checked={false} indeterminate onChange={() => {}} label="Indeterminate" />
          <SegmentedControl
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'tree', label: 'Tree' },
              { value: 'map', label: 'Treemap' },
              { value: 'list', label: 'Top files' },
            ]}
          />
          <Select defaultValue="7d">
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </Select>
          <Input placeholder="C:\\Users\\alex" mono className="w-56" />
        </div>
        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            { id: 'overview', label: 'Overview' },
            { id: 'updates', label: 'Updates', count: 3 },
            { id: 'network', label: 'Network' },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatTile label="FREE SPACE" value="41 GB" sublabel="of 237 GB" delta="-6.2 GB" deltaTone="bad" deltaCaption="vs last week" />
        <Card className="flex items-center justify-center">
          <GaugeArc value={42} label="CPU" size={180} />
        </Card>
        <Card className="space-y-3">
          <div className="font-mono-label">PROGRESS & SPARKLINE</div>
          <ProgressBar value={72} segmented showMarkers />
          <ProgressBar value={86} tone="warn" height="sm" />
          <Sparkline data={[12, 18, 16, 24, 29, 25, 34, 41]} width={160} height={32} />
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <div className="font-mono-label">SEGMENT BARS</div>
          <SegmentBars
            height={120}
            blockRows={12}
            data={[10, 14, 18, 16, 22, 19, 24, 21, 26, 29].map((v, i) => ({
              label: `D${i + 1}`,
              total: v,
              segments: [
                { key: 'a', label: 'Apps', value: v * 0.5, color: 'var(--series-1)' },
                { key: 'b', label: 'Media', value: v * 0.3, color: 'var(--series-2)' },
                { key: 'c', label: 'Other', value: v * 0.2, color: 'var(--series-3)' },
              ],
            }))}
          />
        </Card>
        <Card className="space-y-3">
          <div className="font-mono-label">LIVE GRAPH & SKELETON</div>
          <LiveGraph data={[18, 22, 34, 29, 44, 38, 52, 48, 39, 45, 51, 47]} height={72} showGrid />
          <div className="space-y-2 pt-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </Card>
      </div>

      <EmptyState
        title="Sample empty state"
        description="Every view supports consistent loading, empty, and error states controlled via Ctrl+Shift+D."
        actionLabel="Run action"
        onAction={() => toast.show('Action triggered')}
      />

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => toast.success('Confirmed deletion', 'Freed 8.2 GB (simulated).')}
        title="Clean selected junk?"
        body="These items are safe temporary caches and will be cleared."
        summary="12,431 files · 8.2 GB"
        confirmLabel="Clean 8.2 GB"
        destructive
        deleteHint="recycle"
      />
    </div>
  );
}
