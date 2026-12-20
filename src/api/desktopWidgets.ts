import { useSettingsStore } from '../store/settings';
import { toast } from '../store/toasts';
import { mockDelay } from './_delay';
import type { PlacedWidgetConfig } from '../types';

/**
 * Simulated desktop window API for floating widgets.
 * Each method updates the persisted settings store and displays a toast.
 */

export async function createWidgetWindow(config: PlacedWidgetConfig): Promise<PlacedWidgetConfig> {
  // TODO: Replace with a Tauri window command.
  useSettingsStore.getState().addPlacedWidget(config);
  toast.success('Widget added to desktop', 'You can drag and resize it in the preview below.');
  return mockDelay(config, 40);
}

export async function closeWidgetWindow(id: string): Promise<void> {
  // TODO: Replace with a Tauri window command.
  useSettingsStore.getState().removePlacedWidget(id);
  toast.show('Widget removed from desktop');
  return mockDelay(undefined, 40);
}

export async function updateWidgetWindow(
  id: string,
  changes: Partial<PlacedWidgetConfig>,
): Promise<PlacedWidgetConfig | null> {
  // TODO: Replace with a Tauri window command.
  useSettingsStore.getState().updatePlacedWidget(id, changes);
  const updated = useSettingsStore.getState().placedWidgets.find((w) => w.id === id) ?? null;
  if (changes.locked !== undefined) {
    toast.show(changes.locked ? 'Widget position locked' : 'Widget position unlocked');
  } else if (changes.size) {
    toast.show('Widget resized', `Size set to ${changes.size}.`);
  }
  return mockDelay(updated, 20);
}

export async function listWidgetWindows(): Promise<PlacedWidgetConfig[]> {
  // TODO: Replace with a Tauri window command.
  const list = useSettingsStore.getState().placedWidgets.map((w) => ({ ...w }));
  return mockDelay(list, 30);
}
