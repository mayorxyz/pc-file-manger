import {
  DEFAULT_WIDGETS_GLOBAL,
  WIDGET_CATALOG,
  WIDGET_CATEGORIES,
  WIDGET_SIZE_DIMENSIONS,
} from '../lib/catalog';
import { invokeOr } from '../lib/desktop';
import type { PlacedWidgetConfig, WidgetsGlobalSettings } from '../types';

export const widgetsApi = {
  getCatalog: () => Promise.resolve(WIDGET_CATALOG.map((w) => ({ ...w, availableSizes: [...w.availableSizes] }))),
  getCategories: () => Promise.resolve([...WIDGET_CATEGORIES]),
  getSizeDimensions: () => Promise.resolve({ ...WIDGET_SIZE_DIMENSIONS }),
  getDefaultLayout: (): Promise<PlacedWidgetConfig[]> => Promise.resolve([]),
  getDefaultGlobalSettings: (): Promise<WidgetsGlobalSettings> => Promise.resolve({ ...DEFAULT_WIDGETS_GLOBAL }),
  getSnapshot: () => invokeOr((api) => api.widgets.getSnapshot(), {}),
};
