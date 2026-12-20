import {
  WIDGET_CATEGORIES,
  WIDGET_SIZE_DIMENSIONS,
  mockDefaultPlacedWidgets,
  mockDefaultWidgetsGlobal,
  mockWidgetCatalog,
} from '../mock/widgets';
import { mockDelay } from './_delay';

export const widgetsApi = {
  getCatalog: () => mockDelay(mockWidgetCatalog.map((w) => ({ ...w, availableSizes: [...w.availableSizes] }))),
  getCategories: () => mockDelay([...WIDGET_CATEGORIES]),
  getSizeDimensions: () => mockDelay({ ...WIDGET_SIZE_DIMENSIONS }),
  getDefaultLayout: () => mockDelay(mockDefaultPlacedWidgets.map((p) => ({ ...p }))),
  getDefaultGlobalSettings: () => mockDelay({ ...mockDefaultWidgetsGlobal }),
};
