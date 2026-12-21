import { useEffect, useState } from 'react';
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
import { CompressModal } from '../../components/explorer/CompressExtractModals';
import { BatchRenameModal } from '../../components/explorer/BatchRenameModal';
import { CompareModal } from '../../components/explorer/CompareModal';
import { ShredModal } from '../../components/explorer/ShredDialog';
import { HexViewer, PropertiesModal } from '../../components/explorer/PropertiesAndPreview';
import { ConflictCompareModal } from '../../components/explorer/ExtraDialogs';
import { TerminalPane } from '../../components/explorer/TerminalPane';
import { useVfsStore } from '../../store/vfs';
import { filesApi } from '../../api/files';
import { storageApi } from '../../api/storage';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { DriveInfo, ExplorerMetadata } from '../../types';

export function KitPage() {
  const [meta, setMeta] = useState<ExplorerMetadata | null>(null);
  const [drive, setDrive] = useState<DriveInfo | null>(null);
  const [cleanupOv, setCleanupOv] = useState<{ freeDeltaWeekGB: number } | null>(null);

  useEffect(() => {
    filesApi.getExplorerMetadata().then(setMeta);
    storageApi.getDrive('c').then(setDrive);
    storageApi.getCleanupOverview().then(setCleanupOv);
  }, []);
  const [toggle, setToggle] = useState(true);
  const [checked, setChecked] = useState(true);
  const [seg, setSeg] = useState<'tree' | 'map' | 'list'>('tree');
  const [tab, setTab] = useState('overview');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const nodes = useVfsStore((s) => s.nodes);
  const transfers = useVfsStore((s) => s.transfers);
  const sampleItems = nodes.filter((n) => n.kind === 'file').slice(0, 6);
  const [compressOpen, setCompressOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [shredOpen, setShredOpen] = useState(false);
  const [propsOpen, setPropsOpen] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [termOpen, setTermOpen] = useState(false);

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
          <Input placeholder={meta?.defaultUserRoot ?? 'Path…'} mono className="w-56" />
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
        <StatTile
          label="FREE SPACE"
          value={drive ? formatBytes(drive.freeBytes) : '—'}
          sublabel={drive ? `of ${formatBytes(drive.totalBytes)}` : undefined}
          delta={cleanupOv ? `${cleanupOv.freeDeltaWeekGB} GB` : undefined}
          deltaTone="bad"
          deltaCaption="vs last week"
        />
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

      <Card className="space-y-4">
        <div className="font-mono-label">EXPLORER DIALOGS & TOOLS (UI-10)</div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setCompressOpen(true)}>Compress dialog</Button>
          <Button size="sm" variant="secondary" onClick={() => setRenameOpen(true)}>Batch rename</Button>
          <Button size="sm" variant="secondary" onClick={() => setCompareOpen(true)}>Compare folders / diff</Button>
          <Button size="sm" variant="secondary" onClick={() => setShredOpen(true)}>Shred dialog</Button>
          <Button size="sm" variant="secondary" onClick={() => setPropsOpen(true)}>Properties modal</Button>
          <Button size="sm" variant="secondary" onClick={() => setConflictOpen(true)}>Conflict modal</Button>
          <Button size="sm" variant={termOpen ? 'primary' : 'secondary'} onClick={() => setTermOpen((v) => !v)}>
            {termOpen ? 'Hide terminal' : 'Show terminal'}
          </Button>
        </div>
        <div className="pt-2 border-t border-[var(--border-hairline)]">
          <div className="font-mono-label mb-2">HEX VIEWER (4 KB MOCK SLICE)</div>
          <HexViewer name="diskpilot_sample.bin" seedBytes={42} />
        </div>
        {termOpen && (
          <div className="border border-[var(--border-hairline)] rounded-[var(--radius-control)] overflow-hidden">
            <TerminalPane open={termOpen} onClose={() => setTermOpen(false)} explorerPath={meta?.defaultDocsPath ?? ''} onNavigateExplorer={() => {}} />
          </div>
        )}
      </Card>

      <EmptyState
        title="Sample empty state"
        description="Every view supports consistent loading, empty, and error states controlled via Ctrl+Shift+D."
        actionLabel="Run action"
        onAction={() => toast.show('Action triggered')}
      />

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => toast.success('Confirmed deletion', 'Cleared selected items (simulated).')}
        title="Clean selected junk?"
        body="These items are safe temporary caches and will be cleared."
        summary={`${sampleItems.length} item${sampleItems.length === 1 ? '' : 's'}`}
        confirmLabel="Clean junk"
        destructive
        deleteHint="recycle"
      />
      <CompressModal open={compressOpen} onClose={() => setCompressOpen(false)} items={sampleItems} defaultDir={meta?.defaultTabs[1]?.path ?? ''} />
      <BatchRenameModal open={renameOpen} onClose={() => setRenameOpen(false)} items={sampleItems} />
      <CompareModal open={compareOpen} onClose={() => setCompareOpen(false)} />
      <ShredModal open={shredOpen} onClose={() => setShredOpen(false)} items={sampleItems.slice(0, 2)} />
      <PropertiesModal open={propsOpen} onClose={() => setPropsOpen(false)} items={sampleItems.slice(0, 1)} />
      <ConflictCompareModal
        open={conflictOpen}
        onClose={() => setConflictOpen(false)}
        title="Sample conflict comparison"
        conflicts={transfers.find((t) => t.conflicts && t.conflicts.length > 0)?.conflicts ?? []}
        onApply={() => toast.success('Applied sample choices')}
      />
    </div>
  );
}
