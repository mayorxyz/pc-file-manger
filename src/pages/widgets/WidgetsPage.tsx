import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Layers,
  Lock,
  Monitor,
  MousePointerClick,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import {
  Button,
  Card,
  EmptyState,
  GlassRange,
  Input,
  Modal,
  Pill,
  SegmentedControl,
  Select,
  Toggle,
} from '../../components/ui';
import { WidgetRenderer } from '../../components/widgets/WidgetRenderer';
import { widgetsApi } from '../../api/widgets';
import { sysinfoApi } from '../../api/sysinfo';
import {
  closeWidgetWindow,
  createWidgetWindow,
  updateWidgetWindow,
} from '../../api/desktopWidgets';
import { useSettingsStore } from '../../store/settings';
import { toast } from '../../store/toasts';
import { cn } from '../../lib/cn';
import type {
  DisplayDevice,
  PlacedWidgetConfig,
  WidgetCatalogItem,
  WidgetCategory,
  WidgetRefreshIntervalSec,
  WidgetSize,
  WidgetVisualStyle,
} from '../../types';

const GRID_SIZE = 16;
const TASKBAR_H = 40;

const REFRESH_OPTIONS: { value: string; label: string }[] = [
  { value: '1', label: '1s' },
  { value: '5', label: '5s' },
  { value: '30', label: '30s' },
  { value: '60', label: '1 min' },
];

const statValueClass =
  'text-[clamp(20px,2.2vw,24px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--text-primary)]';

function snap(value: number): number {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

function getLogicalCanvas(display?: DisplayDevice): { width: number; height: number; aspectLabel: string } {
  const ratio = display && display.h > 0 ? display.w / display.h : 16 / 10;
  if (ratio > 1.7) {
    return { width: 960, height: 540, aspectLabel: '16:9' };
  }
  return { width: 928, height: 580, aspectLabel: '16:10' };
}

function findNextSlot(
  existing: PlacedWidgetConfig[],
  size: WidgetSize,
  dimensions: Record<WidgetSize, { width: number; height: number }>,
  canvasW: number,
  canvasH: number,
): { x: number; y: number } {
  const dim = dimensions[size];
  const maxX = Math.max(0, canvasW - dim.width - GRID_SIZE);
  const maxY = Math.max(0, canvasH - TASKBAR_H - dim.height - GRID_SIZE);

  for (let y = GRID_SIZE; y <= maxY; y += GRID_SIZE * 2) {
    for (let x = GRID_SIZE; x <= maxX; x += GRID_SIZE * 2) {
      const overlaps = existing.some((w) => {
        const wDim = dimensions[w.size];
        return !(
          x + dim.width + 8 <= w.x ||
          x >= w.x + wDim.width + 8 ||
          y + dim.height + 8 <= w.y ||
          y >= w.y + wDim.height + 8
        );
      });
      if (!overlaps) return { x: snap(x), y: snap(y) };
    }
  }
  const offset = (existing.length % 5) * GRID_SIZE * 2;
  return {
    x: snap(Math.min(maxX, GRID_SIZE + offset)),
    y: snap(Math.min(maxY, GRID_SIZE + offset)),
  };
}

interface ModalDraft {
  meta: WidgetCatalogItem;
  existingId: string | null;
  size: WidgetSize;
  style: WidgetVisualStyle;
  opacity: number;
  alwaysOnTop: boolean;
  locked: boolean;
  clickThrough: boolean;
  refreshIntervalSec: WidgetRefreshIntervalSec;
}

export function WidgetsPage() {
  const navigate = useNavigate();

  const placedWidgets = useSettingsStore((s) => s.placedWidgets);
  const globalSettings = useSettingsStore((s) => s.widgetGlobalSettings);
  const resetWidgetLayout = useSettingsStore((s) => s.resetWidgetLayout);
  const updateWidgetGlobalSettings = useSettingsStore((s) => s.updateWidgetGlobalSettings);

  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState<WidgetCatalogItem[]>([]);
  const [categories, setCategories] = useState<WidgetCategory[]>([]);
  const [dimensions, setDimensions] = useState<Record<WidgetSize, { width: number; height: number }>>({
    Small: { width: 208, height: 120 },
    Medium: { width: 296, height: 152 },
    Large: { width: 368, height: 210 },
  });
  const [displays, setDisplays] = useState<DisplayDevice[]>([]);
  const [selectedMonitorId, setSelectedMonitorId] = useState<string>('');
  const [selectedPlacedId, setSelectedPlacedId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | WidgetCategory>('All');
  const [modalDraft, setModalDraft] = useState<ModalDraft | null>(null);

  // Dragging state for desktop preview
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [canvasPixelWidth, setCanvasPixelWidth] = useState(720);
  const [dragState, setDragState] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      widgetsApi.getCatalog(),
      widgetsApi.getCategories(),
      widgetsApi.getSizeDimensions(),
      sysinfoApi.getDisplays(),
    ])
      .then(([cat, cats, dims, disps]) => {
        if (!active) return;
        setCatalog(cat);
        setCategories(cats);
        setDimensions(dims);
        setDisplays(disps);
        const primary = disps.find((d) => !d.external) ?? disps[0];
        if (primary) setSelectedMonitorId(primary.id);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = canvasHostRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 120) setCanvasPixelWidth(width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading]);

  const catalogById = useMemo(
    () => new Map(catalog.map((item) => [item.id, item])),
    [catalog],
  );

  const selectedDisplay = useMemo(
    () => displays.find((d) => d.id === selectedMonitorId) ?? displays[0],
    [displays, selectedMonitorId],
  );

  const logicalCanvas = useMemo(() => getLogicalCanvas(selectedDisplay), [selectedDisplay]);
  const scale = canvasPixelWidth / logicalCanvas.width;

  const monitorWidgets = useMemo(
    () => placedWidgets.filter((w) => w.monitorId === (selectedDisplay?.id ?? selectedMonitorId)),
    [placedWidgets, selectedDisplay, selectedMonitorId],
  );

  const selectedPlaced = useMemo(
    () => placedWidgets.find((w) => w.id === selectedPlacedId) ?? null,
    [placedWidgets, selectedPlacedId],
  );

  const selectedMeta = selectedPlaced ? catalogById.get(selectedPlaced.widgetId) ?? null : null;

  // Auto-clear selectedPlacedId if removed or switched monitor
  useEffect(() => {
    if (selectedPlacedId && !monitorWidgets.some((w) => w.id === selectedPlacedId)) {
      setSelectedPlacedId(monitorWidgets[0]?.id ?? null);
    } else if (!selectedPlacedId && monitorWidgets.length > 0) {
      setSelectedPlacedId(monitorWidgets[0].id);
    }
  }, [monitorWidgets, selectedPlacedId]);

  // Global pointer listeners during drag
  useEffect(() => {
    if (!dragState) return;
    const placed = placedWidgets.find((w) => w.id === dragState.id);
    if (!placed) {
      setDragState(null);
      return;
    }
    const dim = dimensions[placed.size];
    const maxX = Math.max(0, logicalCanvas.width - dim.width);
    const maxY = Math.max(0, logicalCanvas.height - TASKBAR_H - dim.height);

    const onMove = (e: PointerEvent) => {
      const dx = (e.clientX - dragState.startClientX) / scale;
      const dy = (e.clientY - dragState.startClientY) / scale;
      const nextX = Math.max(0, Math.min(maxX, snap(dragState.originX + dx)));
      const nextY = Math.max(0, Math.min(maxY, snap(dragState.originY + dy)));
      setDragState((prev) => (prev ? { ...prev, currentX: nextX, currentY: nextY } : null));
    };

    const onUp = () => {
      const finalX = dragState.currentX;
      const finalY = dragState.currentY;
      const id = dragState.id;
      setDragState(null);
      if (finalX !== dragState.originX || finalY !== dragState.originY) {
        void updateWidgetWindow(id, { x: finalX, y: finalY });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragState, placedWidgets, dimensions, logicalCanvas, scale]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      const matchCat = activeCategory === 'All' || item.category === activeCategory;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [catalog, activeCategory, search]);

  const handleQuickAdd = async (meta: WidgetCatalogItem) => {
    const monitorId = selectedDisplay?.id ?? displays[0]?.id ?? 'disp-1';
    const existingOnMonitor = placedWidgets.filter((w) => w.monitorId === monitorId);
    const pos = findNextSlot(existingOnMonitor, meta.defaultSize, dimensions, logicalCanvas.width, logicalCanvas.height);
    const created = await createWidgetWindow({
      id: `pw-${meta.id}-${Date.now().toString(36)}`,
      widgetId: meta.id,
      monitorId,
      size: meta.defaultSize,
      x: pos.x,
      y: pos.y,
      style: meta.defaultStyle,
      opacity: 92,
      locked: false,
      alwaysOnTop: false,
      clickThrough: false,
      refreshIntervalSec: meta.id === 'clock-date' || meta.id === 'cpu-memory' || meta.id === 'network-speed' ? 1 : 30,
    });
    setSelectedPlacedId(created.id);
  };

  const openWidgetModal = (meta: WidgetCatalogItem) => {
    const existing = placedWidgets.find(
      (w) => w.widgetId === meta.id && w.monitorId === (selectedDisplay?.id ?? selectedMonitorId),
    ) ?? placedWidgets.find((w) => w.widgetId === meta.id) ?? null;

    if (existing) {
      setModalDraft({
        meta,
        existingId: existing.id,
        size: existing.size,
        style: existing.style,
        opacity: existing.opacity,
        alwaysOnTop: existing.alwaysOnTop,
        locked: existing.locked,
        clickThrough: existing.clickThrough,
        refreshIntervalSec: existing.refreshIntervalSec,
      });
    } else {
      setModalDraft({
        meta,
        existingId: null,
        size: meta.defaultSize,
        style: meta.defaultStyle,
        opacity: 92,
        alwaysOnTop: false,
        locked: false,
        clickThrough: false,
        refreshIntervalSec: meta.id === 'clock-date' || meta.id === 'cpu-memory' || meta.id === 'network-speed' ? 1 : 30,
      });
    }
  };

  const handleSaveModal = async () => {
    if (!modalDraft) return;
    if (modalDraft.existingId) {
      const existing = placedWidgets.find((w) => w.id === modalDraft.existingId);
      const targetDim = dimensions[modalDraft.size];
      const maxX = Math.max(0, logicalCanvas.width - targetDim.width);
      const maxY = Math.max(0, logicalCanvas.height - TASKBAR_H - targetDim.height);
      await updateWidgetWindow(modalDraft.existingId, {
        size: modalDraft.size,
        style: modalDraft.style,
        opacity: modalDraft.opacity,
        alwaysOnTop: modalDraft.alwaysOnTop,
        locked: modalDraft.locked,
        clickThrough: modalDraft.clickThrough,
        refreshIntervalSec: modalDraft.refreshIntervalSec,
        x: existing ? Math.min(maxX, existing.x) : 16,
        y: existing ? Math.min(maxY, existing.y) : 16,
      });
      toast.success('Widget updated', `${modalDraft.meta.name} settings saved.`);
    } else {
      const monitorId = selectedDisplay?.id ?? displays[0]?.id ?? 'disp-1';
      const existingOnMonitor = placedWidgets.filter((w) => w.monitorId === monitorId);
      const pos = findNextSlot(existingOnMonitor, modalDraft.size, dimensions, logicalCanvas.width, logicalCanvas.height);
      const created = await createWidgetWindow({
        id: `pw-${modalDraft.meta.id}-${Date.now().toString(36)}`,
        widgetId: modalDraft.meta.id,
        monitorId,
        size: modalDraft.size,
        x: pos.x,
        y: pos.y,
        style: modalDraft.style,
        opacity: modalDraft.opacity,
        locked: modalDraft.locked,
        alwaysOnTop: modalDraft.alwaysOnTop,
        clickThrough: modalDraft.clickThrough,
        refreshIntervalSec: modalDraft.refreshIntervalSec,
      });
      setSelectedPlacedId(created.id);
    }
    setModalDraft(null);
  };

  const handleResizeSelected = (nextSize: WidgetSize) => {
    if (!selectedPlaced) return;
    const targetDim = dimensions[nextSize];
    const maxX = Math.max(0, logicalCanvas.width - targetDim.width);
    const maxY = Math.max(0, logicalCanvas.height - TASKBAR_H - targetDim.height);
    void updateWidgetWindow(selectedPlaced.id, {
      size: nextSize,
      x: Math.min(maxX, selectedPlaced.x),
      y: Math.min(maxY, selectedPlaced.y),
    });
  };

  const handleResetLayout = () => {
    resetWidgetLayout();
    setSelectedPlacedId(null);
    toast.success('Layout reset', 'Default desktop widgets have been restored.');
  };

  const displayOptions = displays.map((d) => ({
    value: d.id,
    label: `${d.name} (${d.w} × ${d.h})`,
  }));

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Widgets"
        subtitle="Put live information on your desktop."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetLayout}
            iconLeft={<RotateCcw size={14} />}
          >
            Reset layout
          </Button>
        }
      />

      <PageStateBoundary loading={loading}>
        {/* Summary tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Card className="p-4">
            <div className="text-[12.5px] text-[var(--text-secondary)]">Widgets available</div>
            <div className={cn(statValueClass, 'mt-2')}>{catalog.length}</div>
          </Card>
          <Card className="p-4">
            <div className="text-[12.5px] text-[var(--text-secondary)]">On your desktop</div>
            <div className={cn(statValueClass, 'mt-2')}>{placedWidgets.length}</div>
          </Card>
          <Card className="p-4">
            <div className="text-[12.5px] text-[var(--text-secondary)]">Categories</div>
            <div className={cn(statValueClass, 'mt-2')}>{categories.length}</div>
          </Card>
        </div>

        {/* Desktop layout editor */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_304px] gap-4 items-start">
          <Card className="p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-medium text-[var(--text-primary)] tracking-[-0.015em]">
                  Desktop preview
                </h2>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Drag widgets to arrange them. They snap to a 16 px grid and stay clear of the taskbar.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Monitor size={14} className="text-[var(--text-tertiary)] shrink-0" />
                <Select
                  value={selectedDisplay?.id ?? ''}
                  onChange={(e) => setSelectedMonitorId(e.target.value)}
                  className="min-w-[220px]"
                  aria-label="Select monitor"
                >
                  {displayOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
                <Pill tone="neutral">{logicalCanvas.aspectLabel}</Pill>
              </div>
            </div>

            {/* Mock desktop canvas */}
            <div
              ref={canvasHostRef}
              className="relative w-full rounded-[14px] overflow-hidden border border-[var(--border-hairline)] select-none"
              style={{
                aspectRatio: `${logicalCanvas.width} / ${logicalCanvas.height}`,
                background:
                  'radial-gradient(120% 90% at 15% 15%, rgba(148,163,184,0.28) 0%, rgba(100,116,139,0.16) 42%, rgba(30,41,59,0.52) 100%), linear-gradient(135deg, #2b3545 0%, #3a4659 45%, #232c3b 100%)',
              }}
              onClick={() => setSelectedPlacedId(null)}
            >
              {/* Subtle snap grid shown while dragging */}
              {dragState && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-35"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, rgba(255,255,255,0.45) 1px, transparent 1px)',
                    backgroundSize: `${GRID_SIZE * scale}px ${GRID_SIZE * scale}px`,
                  }}
                />
              )}

              {/* Placed widgets */}
              {monitorWidgets.map((placed) => {
                const meta = catalogById.get(placed.widgetId);
                if (!meta) return null;
                const dim = dimensions[placed.size];
                const isSelected = placed.id === selectedPlacedId;
                const isDragging = dragState?.id === placed.id;
                const x = isDragging ? dragState.currentX : placed.x;
                const y = isDragging ? dragState.currentY : placed.y;

                return (
                  <div
                    key={placed.id}
                    className={cn(
                      'absolute top-0 left-0 origin-top-left transition-shadow',
                      placed.locked ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab',
                      isSelected && 'z-20',
                    )}
                    style={{
                      width: dim.width,
                      height: dim.height,
                      transform: `translate(${x * scale}px, ${y * scale}px) scale(${scale})`,
                      zIndex: isDragging ? 40 : placed.alwaysOnTop ? 25 : isSelected ? 20 : 10,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlacedId(placed.id);
                    }}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      // Ignore clicks on buttons inside the widget menu/controls
                      if ((e.target as HTMLElement).closest('button')) return;
                      e.stopPropagation();
                      setSelectedPlacedId(placed.id);
                      if (placed.locked) return;
                      setDragState({
                        id: placed.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        originX: placed.x,
                        originY: placed.y,
                        currentX: placed.x,
                        currentY: placed.y,
                      });
                    }}
                  >
                    <div
                      className={cn(
                        'w-full h-full rounded-[16px]',
                        isSelected && 'ring-2 ring-white/85 ring-offset-2 ring-offset-transparent',
                      )}
                    >
                      <WidgetRenderer
                        meta={meta}
                        size={placed.size}
                        styleMode={placed.style}
                        opacity={placed.opacity}
                        locked={placed.locked}
                        refreshIntervalSec={placed.refreshIntervalSec}
                        showHoverControls={!isDragging}
                        onResize={(nextSize) => handleResizeSelected(nextSize)}
                        onToggleLock={() => void updateWidgetWindow(placed.id, { locked: !placed.locked })}
                        onOpenInApp={() => navigate(meta.sourceRoute)}
                        onOpenSettings={() => openWidgetModal(meta)}
                        onRemove={() => void closeWidgetWindow(placed.id)}
                      />
                    </div>
                  </div>
                );
              })}

              {monitorWidgets.length === 0 && (
                <div
                  className="absolute inset-x-0 top-0 flex items-center justify-center text-center px-6 pointer-events-none"
                  style={{ bottom: TASKBAR_H * scale }}
                >
                  <div className="px-4 py-2.5 rounded-[12px] bg-black/30 backdrop-blur-md text-[13px] text-white/85 border border-white/15">
                    No widgets on this monitor yet. Add one from the catalog below.
                  </div>
                </div>
              )}

              {/* Mock taskbar strip */}
              <div
                className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 bg-black/35 backdrop-blur-md border-t border-white/10 pointer-events-none"
                style={{ height: Math.max(24, TASKBAR_H * scale) }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-white/40" />
                  <span className="w-10 h-1.5 rounded-full bg-white/25" />
                </div>
                <div className="flex items-center gap-2">
                  {[0, 1, 2, 3].map((dot) => (
                    <span key={dot} className="w-3 h-3 rounded-[4px] bg-white/30" />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white/40" />
                  <span className="w-6 h-1.5 rounded-full bg-white/35" />
                </div>
              </div>
            </div>
          </Card>

          {/* Per-widget options side panel */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-medium text-[var(--text-primary)] tracking-[-0.015em]">
                Widget options
              </h2>
              {selectedPlaced && selectedMeta && (
                <Pill tone="neutral">{selectedMeta.category}</Pill>
              )}
            </div>

            {!selectedPlaced || !selectedMeta ? (
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed py-6">
                Select a widget on the desktop preview to change its size, style, opacity, placement, and update schedule.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="text-[14px] font-medium text-[var(--text-primary)]">
                    {selectedMeta.name}
                  </div>
                  <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    {selectedMeta.description}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[12px] text-[var(--text-secondary)]">Size</div>
                  <SegmentedControl
                    value={selectedPlaced.size}
                    onChange={(v) => handleResizeSelected(v as WidgetSize)}
                    options={selectedMeta.availableSizes.map((s) => ({ value: s, label: s }))}
                    className="w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-[12px] text-[var(--text-secondary)]">Style</div>
                  <SegmentedControl
                    value={selectedPlaced.style}
                    onChange={(v) => void updateWidgetWindow(selectedPlaced.id, { style: v as WidgetVisualStyle })}
                    options={[
                      { value: 'glass', label: 'Glass' },
                      { value: 'solid', label: 'Solid' },
                    ]}
                    className="w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[var(--text-secondary)]">Opacity</span>
                    <span className="tabular-nums text-[var(--text-primary)] font-medium">
                      {selectedPlaced.opacity}%
                    </span>
                  </div>
                  <GlassRange
                    min={30}
                    max={100}
                    step={2}
                    value={selectedPlaced.opacity}
                    onChange={(opacity) => void updateWidgetWindow(selectedPlaced.id, { opacity })}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-[12px] text-[var(--text-secondary)]">Layer</div>
                  <SegmentedControl
                    value={selectedPlaced.alwaysOnTop ? 'top' : 'desktop'}
                    onChange={(v) => void updateWidgetWindow(selectedPlaced.id, { alwaysOnTop: v === 'top' })}
                    options={[
                      { value: 'desktop', label: 'Stay on desktop' },
                      { value: 'top', label: 'Always on top' },
                    ]}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2.5 pt-1 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[13px] text-[var(--text-primary)]">
                      {selectedPlaced.locked ? <Lock size={14} className="text-[var(--text-tertiary)]" /> : <Unlock size={14} className="text-[var(--text-tertiary)]" />}
                      <span>Lock position</span>
                    </div>
                    <Toggle
                      checked={selectedPlaced.locked}
                      onChange={(locked) => void updateWidgetWindow(selectedPlaced.id, { locked })}
                      label="Lock position"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[13px] text-[var(--text-primary)]">
                      <MousePointerClick size={14} className="text-[var(--text-tertiary)]" />
                      <span>Click-through</span>
                    </div>
                    <Toggle
                      checked={selectedPlaced.clickThrough}
                      onChange={(clickThrough) => void updateWidgetWindow(selectedPlaced.id, { clickThrough })}
                      label="Click-through"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[12px] text-[var(--text-secondary)]">Update every</div>
                  <Select
                    value={String(selectedPlaced.refreshIntervalSec)}
                    onChange={(e) =>
                      void updateWidgetWindow(selectedPlaced.id, {
                        refreshIntervalSec: Number(e.target.value) as WidgetRefreshIntervalSec,
                      })
                    }
                    className="w-full"
                    aria-label="Update interval"
                  >
                    {REFRESH_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/widget/${selectedMeta.id}?size=${selectedPlaced.size}`)}
                    iconLeft={<ExternalLink size={14} />}
                    className="w-full justify-center"
                  >
                    Open standalone
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void closeWidgetWindow(selectedPlaced.id)}
                    iconLeft={<Trash2 size={14} />}
                    className="w-full justify-center text-[var(--status-danger)]"
                  >
                    Remove from desktop
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Global widget settings */}
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div>
              <h2 className="text-[15px] font-medium text-[var(--text-primary)] tracking-[-0.015em]">
                Global options
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Apply to every widget across all connected monitors.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
              <Layers size={14} className="text-[var(--text-tertiary)]" />
              <span>{displays.length} monitors ready</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface-sunken)]">
              <div>
                <div className="text-[13px] font-medium text-[var(--text-primary)]">Show widgets on startup</div>
                <div className="text-[12px] text-[var(--text-secondary)]">Restore your layout when you sign in.</div>
              </div>
              <Toggle
                checked={globalSettings.showOnStartup}
                onChange={(showOnStartup) => updateWidgetGlobalSettings({ showOnStartup })}
                label="Show widgets on startup"
              />
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface-sunken)]">
              <div>
                <div className="text-[13px] font-medium text-[var(--text-primary)]">Hide during full-screen apps</div>
                <div className="text-[12px] text-[var(--text-secondary)]">Keep videos and games distraction-free.</div>
              </div>
              <Toggle
                checked={globalSettings.hideOnFullscreen}
                onChange={(hideOnFullscreen) => updateWidgetGlobalSettings({ hideOnFullscreen })}
                label="Hide widgets when a full-screen app runs"
              />
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface-sunken)]">
              <div>
                <div className="text-[13px] font-medium text-[var(--text-primary)]">Show only with hotkey</div>
                <div className="text-[12px] text-[var(--text-secondary)] mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>Press</span>
                  <span className="px-1.5 py-0.5 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--text-primary)]">
                    {globalSettings.hotkeyLabel}
                  </span>
                </div>
              </div>
              <Toggle
                checked={globalSettings.hotkeyOnly}
                onChange={(hotkeyOnly) => updateWidgetGlobalSettings({ hotkeyOnly })}
                label="Show widgets only when I press a hotkey"
              />
            </div>
          </div>
        </Card>

        {/* Catalog */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-medium text-[var(--text-primary)] tracking-[-0.015em]">
                Widget library
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Browse live panels powered by the same data as each page in DiskPilot.
              </p>
            </div>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search widgets..."
              iconLeft={<Search size={14} />}
              className="w-full sm:w-[260px]"
            />
          </div>

          {/* Category filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            {(['All', ...categories] as const).map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    'px-3 py-1.5 rounded-[var(--radius-control)] text-[12.5px] font-medium border transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--bg-glass-selected,var(--bg-surface))] border-[var(--border-strong)] text-[var(--text-primary)] shadow-[var(--shadow-subtle)] backdrop-blur-md'
                      : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredCatalog.length === 0 ? (
            <EmptyState
              title="No matching widgets"
              description="Try a different search term or clear your category filter."
              actionLabel="Show all widgets"
              onAction={() => {
                setSearch('');
                setActiveCategory('All');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCatalog.map((meta) => {
                const placedEntry =
                  placedWidgets.find((w) => w.widgetId === meta.id && w.monitorId === (selectedDisplay?.id ?? selectedMonitorId)) ??
                  placedWidgets.find((w) => w.widgetId === meta.id) ??
                  null;

                return (
                  <Card
                    key={meta.id}
                    className="p-4 flex flex-col gap-3.5 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                    onClick={() => openWidgetModal(meta)}
                  >
                    {/* Live mini preview stage */}
                    <div
                      className="rounded-[12px] p-3 flex items-center justify-center overflow-hidden border border-[var(--border-hairline)]"
                      style={{
                        minHeight: 152,
                        background:
                          'linear-gradient(135deg, rgba(148,163,184,0.18) 0%, rgba(100,116,139,0.10) 50%, rgba(51,65,85,0.16) 100%)',
                      }}
                    >
                      <div className="w-full max-w-[290px] h-[126px] pointer-events-none">
                        <WidgetRenderer
                          meta={meta}
                          size={meta.defaultSize === 'Large' ? 'Medium' : meta.defaultSize}
                          styleMode={meta.defaultStyle}
                          opacity={94}
                          interactive={false}
                          showHoverControls={false}
                          refreshIntervalSec={30}
                        />
                      </div>
                    </div>

                    <div className="space-y-1 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[14px] font-medium text-[var(--text-primary)]">
                          {meta.name}
                        </div>
                        <Pill tone="neutral">{meta.category}</Pill>
                      </div>
                      <p className="text-[12.5px] text-[var(--text-secondary)] leading-snug">
                        {meta.description}
                      </p>
                      <div className="text-[12px] text-[var(--text-tertiary)] pt-0.5">
                        Sizes: {meta.availableSizes.join(', ')}
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {placedEntry ? (
                        <>
                          <Pill tone="healthy">On desktop</Pill>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void closeWidgetWindow(placedEntry.id)}
                            iconLeft={<Trash2 size={13} />}
                            className="text-[var(--status-danger)]"
                          >
                            Remove
                          </Button>
                        </>
                      ) : (
                        <>
                          <span className="text-[12px] text-[var(--text-tertiary)]">
                            Default: {meta.defaultSize}
                          </span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleQuickAdd(meta)}
                            iconLeft={<Plus size={13} />}
                          >
                            Add to desktop
                          </Button>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </PageStateBoundary>

      {/* Widget detail & customization modal */}
      <Modal
        open={!!modalDraft}
        onClose={() => setModalDraft(null)}
        title={modalDraft?.meta.name ?? ''}
        subtitle={modalDraft?.meta.description}
        size="lg"
        footer={
          modalDraft ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(`/widget/${modalDraft.meta.id}?size=${modalDraft.size}`)}
                iconLeft={<ExternalLink size={14} />}
              >
                Open standalone
              </Button>
              <div className="flex-1" />
              {modalDraft.existingId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void closeWidgetWindow(modalDraft.existingId!);
                    setModalDraft(null);
                  }}
                  iconLeft={<Trash2 size={14} />}
                  className="text-[var(--status-danger)]"
                >
                  Remove
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => void handleSaveModal()}>
                {modalDraft.existingId ? 'Save changes' : 'Add to desktop'}
              </Button>
            </>
          ) : null
        }
      >
        {modalDraft && (
          <div className="space-y-5">
            {/* Large preview stage */}
            <div
              className="rounded-[14px] p-5 flex items-center justify-center border border-[var(--border-hairline)] overflow-auto"
              style={{
                minHeight: 240,
                background:
                  'linear-gradient(135deg, #2b3545 0%, #3a4659 50%, #232c3b 100%)',
              }}
            >
              <div
                className="shrink-0"
                style={{
                  width: dimensions[modalDraft.size].width,
                  height: dimensions[modalDraft.size].height,
                }}
              >
                <WidgetRenderer
                  meta={modalDraft.meta}
                  size={modalDraft.size}
                  styleMode={modalDraft.style}
                  opacity={modalDraft.opacity}
                  locked={modalDraft.locked}
                  refreshIntervalSec={modalDraft.refreshIntervalSec}
                  showHoverControls={false}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="text-[12px] text-[var(--text-secondary)]">Size</div>
                <SegmentedControl
                  value={modalDraft.size}
                  onChange={(v) => setModalDraft((d) => (d ? { ...d, size: v as WidgetSize } : null))}
                  options={modalDraft.meta.availableSizes.map((s) => ({ value: s, label: s }))}
                  className="w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[12px] text-[var(--text-secondary)]">Style</div>
                <SegmentedControl
                  value={modalDraft.style}
                  onChange={(v) => setModalDraft((d) => (d ? { ...d, style: v as WidgetVisualStyle } : null))}
                  options={[
                    { value: 'glass', label: 'Glass' },
                    { value: 'solid', label: 'Solid' },
                  ]}
                  className="w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[var(--text-secondary)]">Opacity</span>
                  <span className="tabular-nums font-medium text-[var(--text-primary)]">{modalDraft.opacity}%</span>
                </div>
                <GlassRange
                  min={30}
                  max={100}
                  step={2}
                  value={modalDraft.opacity}
                  onChange={(opacity) => setModalDraft((d) => (d ? { ...d, opacity } : null))}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[12px] text-[var(--text-secondary)]">Update every</div>
                <Select
                  value={String(modalDraft.refreshIntervalSec)}
                  onChange={(e) =>
                    setModalDraft((d) =>
                      d ? { ...d, refreshIntervalSec: Number(e.target.value) as WidgetRefreshIntervalSec } : null,
                    )
                  }
                  className="w-full"
                  aria-label="Update interval"
                >
                  {REFRESH_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-primary)]">
                <span>Always on top</span>
                <Toggle
                  checked={modalDraft.alwaysOnTop}
                  onChange={(alwaysOnTop) => setModalDraft((d) => (d ? { ...d, alwaysOnTop } : null))}
                  label="Always on top"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-primary)]">
                <span>Lock position</span>
                <Toggle
                  checked={modalDraft.locked}
                  onChange={(locked) => setModalDraft((d) => (d ? { ...d, locked } : null))}
                  label="Lock position"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-primary)]">
                <span>Click-through</span>
                <Toggle
                  checked={modalDraft.clickThrough}
                  onChange={(clickThrough) => setModalDraft((d) => (d ? { ...d, clickThrough } : null))}
                  label="Click-through"
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
