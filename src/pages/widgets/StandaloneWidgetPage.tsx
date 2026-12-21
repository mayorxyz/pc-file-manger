import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { WidgetRenderer } from '../../components/widgets/WidgetRenderer';
import { ToastViewport } from '../../components/ui/Toast';
import { widgetsApi } from '../../api/widgets';
import { closeWidgetWindow, updateWidgetWindow } from '../../api/desktopWidgets';
import { applyThemeToDocument, useSettingsStore } from '../../store/settings';
import { startLiveTicker, stopLiveTicker } from '../../store/ticker';
import type { WidgetCatalogItem, WidgetSize } from '../../types';

/**
 * Chromeless standalone widget view (/widget/:id).
 * Renders with a transparent background, no sidebar, no header, and no scrollbars
 * so each widget can be loaded directly inside its own Tauri desktop window.
 */
export function StandaloneWidgetPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const theme = useSettingsStore((s) => s.theme);
  const density = useSettingsStore((s) => s.density);
  const accent = useSettingsStore((s) => s.accent);
  const fontSize = useSettingsStore((s) => s.fontSize);
  const placedWidgets = useSettingsStore((s) => s.placedWidgets);

  const [meta, setMeta] = useState<WidgetCatalogItem | null>(null);
  const [dims, setDims] = useState<Record<WidgetSize, { width: number; height: number }> | null>(null);

  useEffect(() => {
    applyThemeToDocument(theme, density, accent, fontSize);
  }, [theme, density, accent, fontSize]);

  useEffect(() => {
    startLiveTicker();
    const prevBodyBg = document.body.style.background;
    const prevOverflow = document.body.style.overflow;
    document.body.style.background = 'transparent';
    document.body.style.overflow = 'hidden';
    return () => {
      stopLiveTicker();
      document.body.style.background = prevBodyBg;
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const placedIdParam = searchParams.get('placedId');
  const hydrateFromDesktop = useSettingsStore((s) => s.hydrateFromDesktop);

  useEffect(() => {
    hydrateFromDesktop().catch(() => undefined);
  }, [hydrateFromDesktop]);

  useEffect(() => {
    Promise.all([widgetsApi.getCatalog(), widgetsApi.getSizeDimensions()]).then(([cat, d]) => {
      setMeta(cat.find((w) => w.id === id) ?? null);
      setDims(d);
    });
  }, [id]);

  if (!meta || !dims) return null;

  const placed =
    (placedIdParam ? placedWidgets.find((p) => p.id === placedIdParam) : undefined) ??
    placedWidgets.find((p) => p.widgetId === meta.id);
  const sizeParam = searchParams.get('size') as WidgetSize | null;
  const size: WidgetSize =
    sizeParam && meta.availableSizes.includes(sizeParam)
      ? sizeParam
      : (placed?.size ?? meta.defaultSize);
  const { width, height } = dims[size];
  const canDrag = !(placed?.locked ?? false);

  return (
    <div
      className={`fixed inset-0 flex items-center justify-center bg-transparent overflow-hidden select-none ${canDrag ? 'widget-drag' : ''}`}
    >
      <div style={{ width, height }} className="shrink-0">
        <WidgetRenderer
          meta={meta}
          size={size}
          styleMode={placed?.style ?? meta.defaultStyle}
          opacity={placed?.opacity ?? 92}
          locked={placed?.locked ?? false}
          refreshIntervalSec={placed?.refreshIntervalSec ?? 5}
          onResize={placed ? (nextSize) => updateWidgetWindow(placed.id, { size: nextSize }) : undefined}
          onToggleLock={placed ? () => updateWidgetWindow(placed.id, { locked: !placed.locked }) : undefined}
          onOpenInApp={() => navigate(meta.sourceRoute)}
          onOpenSettings={() => navigate('/widgets')}
          onRemove={
            placed
              ? async () => {
                  await closeWidgetWindow(placed.id);
                  if (!window.api) navigate('/widgets');
                }
              : undefined
          }
        />
      </div>
      <ToastViewport />
    </div>
  );
}
