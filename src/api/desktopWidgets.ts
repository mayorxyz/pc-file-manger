import { useSettingsStore } from '../store/settings';
import { toast } from '../store/toasts';
import { getDesktopApi } from '../lib/desktop';
import type { PlacedWidgetConfig } from '../types';

async function syncLayout() {
  const api = getDesktopApi();
  if (!api) return;
  const s = useSettingsStore.getState();
  await api.widgets.saveLayout({ placed: s.placedWidgets, global: s.widgetGlobalSettings }).catch(() => undefined);
}

export async function createWidgetWindow(config: PlacedWidgetConfig): Promise<PlacedWidgetConfig> {
  useSettingsStore.getState().addPlacedWidget(config);
  const api = getDesktopApi();
  if (api) {
    const res = await api.widgets.openWindow({
      id: config.id,
      widgetId: config.widgetId,
      monitorId: config.monitorId,
      size: config.size,
      x: config.x,
      y: config.y,
      style: config.style,
      opacity: config.opacity,
      locked: config.locked,
      alwaysOnTop: config.alwaysOnTop,
      clickThrough: config.clickThrough,
      refreshIntervalSec: config.refreshIntervalSec,
    });
    if (res.ok && res.data) {
      useSettingsStore.getState().updatePlacedWidget(config.id, { x: res.data.x, y: res.data.y });
    }
  }
  await syncLayout();
  toast.success('Widget pinned to desktop', api ? 'Opened floating desktop window.' : 'Layout saved.');
  return config;
}

export async function closeWidgetWindow(id: string): Promise<void> {
  const api = getDesktopApi();
  if (api) {
    await api.widgets.closeWindow(id).catch(() => undefined);
  }
  useSettingsStore.getState().removePlacedWidget(id);
  await syncLayout();
  toast.show('Widget removed');
}

export async function updateWidgetWindow(
  id: string,
  changes: Partial<PlacedWidgetConfig>,
): Promise<PlacedWidgetConfig | null> {
  useSettingsStore.getState().updatePlacedWidget(id, changes);
  const api = getDesktopApi();
  if (api) {
    await api.widgets.updateWindow(id, changes).catch(() => undefined);
  }
  await syncLayout();
  const updated = useSettingsStore.getState().placedWidgets.find((w) => w.id === id) ?? null;
  if (changes.locked !== undefined) {
    toast.show(changes.locked ? 'Widget position locked' : 'Widget position unlocked');
  } else if (changes.size) {
    toast.show('Widget resized', `Size set to ${changes.size}.`);
  }
  return updated;
}

export async function listWidgetWindows(): Promise<PlacedWidgetConfig[]> {
  const api = getDesktopApi();
  if (api) {
    const res = await api.widgets.getLayout();
    if (res.ok && res.data && Array.isArray(res.data.placed)) {
      return res.data.placed as PlacedWidgetConfig[];
    }
  }
  return useSettingsStore.getState().placedWidgets.map((w) => ({ ...w }));
}
