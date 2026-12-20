import { create } from 'zustand';
import type {
  AccentTone,
  DensityMode,
  FontSizeMode,
  PlacedWidgetConfig,
  ThemeMode,
  WidgetsGlobalSettings,
} from '../types';
import { mockDefaultExclusions } from '../mock/settings';
import { mockDefaultPlacedWidgets, mockDefaultWidgetsGlobal } from '../mock/widgets';

const WIDGET_LAYOUT_KEY = 'dp_widgets_layout';
const WIDGET_GLOBAL_KEY = 'dp_widgets_global';

function loadInitialWidgets(): PlacedWidgetConfig[] {
  try {
    const raw = localStorage.getItem(WIDGET_LAYOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return mockDefaultPlacedWidgets.map((w) => ({ ...w }));
}

function loadInitialWidgetGlobal(): WidgetsGlobalSettings {
  try {
    const raw = localStorage.getItem(WIDGET_GLOBAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...mockDefaultWidgetsGlobal, ...parsed };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...mockDefaultWidgetsGlobal };
}

function saveWidgets(widgets: PlacedWidgetConfig[]) {
  try {
    localStorage.setItem(WIDGET_LAYOUT_KEY, JSON.stringify(widgets));
  } catch {
    // ignore
  }
}

function saveWidgetGlobal(settings: WidgetsGlobalSettings) {
  try {
    localStorage.setItem(WIDGET_GLOBAL_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

interface SettingsState {
  theme: ThemeMode;
  density: DensityMode;
  accent: AccentTone;
  fontSize: FontSizeMode;
  startWithWindows: boolean;
  minimizeToTray: boolean;
  language: string;
  unitBase: 'decimal' | 'binary';
  deleteMode: 'recycle' | 'permanent_junk';
  confirmLevel: 'all' | 'destructive' | 'minimal';
  alwaysDryRun: boolean;
  exclusions: string[];
  notifyLowDisk: boolean;
  notifyBatteryWear: boolean;
  notifyBgData: boolean;
  notifyUpdates: boolean;
  animations: boolean;
  showHidden: boolean;
  showExtensions: boolean;
  readOnlyMode: boolean;
  folderViews: Record<string, { viewMode: 'details' | 'grid'; sortKey: 'name' | 'modified' | 'size' | 'kind'; sortDir: 'asc' | 'desc' }>;
  placedWidgets: PlacedWidgetConfig[];
  widgetGlobalSettings: WidgetsGlobalSettings;
  setTheme: (theme: ThemeMode) => void;
  setDensity: (density: DensityMode) => void;
  setAccent: (accent: AccentTone) => void;
  setFontSize: (fontSize: FontSizeMode) => void;
  setFolderView: (path: string, prefs: { viewMode: 'details' | 'grid'; sortKey: 'name' | 'modified' | 'size' | 'kind'; sortDir: 'asc' | 'desc' }) => void;
  update: (partial: Partial<Omit<SettingsState, 'setTheme' | 'setDensity' | 'setAccent' | 'setFontSize' | 'setFolderView' | 'update' | 'addExclusion' | 'removeExclusion' | 'addPlacedWidget' | 'removePlacedWidget' | 'updatePlacedWidget' | 'resetWidgetLayout' | 'updateWidgetGlobalSettings'>>) => void;
  addExclusion: (path: string) => void;
  removeExclusion: (path: string) => void;
  addPlacedWidget: (config: PlacedWidgetConfig) => void;
  removePlacedWidget: (id: string) => void;
  updatePlacedWidget: (id: string, changes: Partial<PlacedWidgetConfig>) => void;
  resetWidgetLayout: () => void;
  updateWidgetGlobalSettings: (changes: Partial<WidgetsGlobalSettings>) => void;
}

const getInitialTheme = (): ThemeMode => {
  try {
    const saved = localStorage.getItem('dp_theme') as ThemeMode | null;
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // ignore
  }
  return 'light';
};

export function applyThemeToDocument(theme: ThemeMode, density: DensityMode, accent: AccentTone, fontSize: FontSizeMode) {
  const root = document.documentElement;
  const resolvedDark =
    theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', resolvedDark);
  root.setAttribute('data-density', density);
  root.setAttribute('data-accent', accent);
  const scale = fontSize === 'small' ? '0.93' : fontSize === 'large' ? '1.08' : '1';
  root.style.setProperty('--font-scale', scale);
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  theme: getInitialTheme(),
  density: 'default',
  accent: 'obsidian',
  fontSize: 'default',
  startWithWindows: true,
  minimizeToTray: true,
  language: 'English (US)',
  unitBase: 'decimal',
  deleteMode: 'recycle',
  confirmLevel: 'destructive',
  alwaysDryRun: true,
  exclusions: mockDefaultExclusions,
  notifyLowDisk: true,
  notifyBatteryWear: true,
  notifyBgData: true,
  notifyUpdates: false,
  animations: true,
  showHidden: false,
  showExtensions: true,
  readOnlyMode: false,
  folderViews: {},
  placedWidgets: loadInitialWidgets(),
  widgetGlobalSettings: loadInitialWidgetGlobal(),
  setTheme: (theme) => {
    try {
      localStorage.setItem('dp_theme', theme);
    } catch {
      // ignore
    }
    const s = get();
    applyThemeToDocument(theme, s.density, s.accent, s.fontSize);
    set({ theme });
  },
  setDensity: (density) => {
    const s = get();
    applyThemeToDocument(s.theme, density, s.accent, s.fontSize);
    set({ density });
  },
  setAccent: (accent) => {
    const s = get();
    applyThemeToDocument(s.theme, s.density, accent, s.fontSize);
    set({ accent });
  },
  setFontSize: (fontSize) => {
    const s = get();
    applyThemeToDocument(s.theme, s.density, s.accent, fontSize);
    set({ fontSize });
  },
  setFolderView: (path, prefs) =>
    set((s) => ({ folderViews: { ...s.folderViews, [path]: prefs } })),
  update: (partial) => set(partial),
  addExclusion: (path) =>
    set((s) => (s.exclusions.includes(path) ? s : { exclusions: [...s.exclusions, path] })),
  removeExclusion: (path) =>
    set((s) => ({ exclusions: s.exclusions.filter((p) => p !== path) })),
  addPlacedWidget: (config) =>
    set((s) => {
      const next = [...s.placedWidgets, config];
      saveWidgets(next);
      return { placedWidgets: next };
    }),
  removePlacedWidget: (id) =>
    set((s) => {
      const next = s.placedWidgets.filter((w) => w.id !== id);
      saveWidgets(next);
      return { placedWidgets: next };
    }),
  updatePlacedWidget: (id, changes) =>
    set((s) => {
      const next = s.placedWidgets.map((w) => (w.id === id ? { ...w, ...changes } : w));
      saveWidgets(next);
      return { placedWidgets: next };
    }),
  resetWidgetLayout: () => {
    const defaults = mockDefaultPlacedWidgets.map((w) => ({ ...w }));
    saveWidgets(defaults);
    set({ placedWidgets: defaults });
  },
  updateWidgetGlobalSettings: (changes) =>
    set((s) => {
      const next = { ...s.widgetGlobalSettings, ...changes };
      saveWidgetGlobal(next);
      return { widgetGlobalSettings: next };
    }),
}));
