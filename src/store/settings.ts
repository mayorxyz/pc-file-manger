import { create } from 'zustand';
import type {
  AccentTone,
  DensityMode,
  FontSizeMode,
  PlacedWidgetConfig,
  ThemeMode,
  WidgetsGlobalSettings,
} from '../types';
import type { FolderViewPrefs } from '../types/vfs';
import { DEFAULT_EXCLUSIONS, DEFAULT_WIDGETS_GLOBAL } from '../lib/catalog';
import { getDesktopApi } from '../lib/desktop';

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
  return [];
}

function loadInitialWidgetGlobal(): WidgetsGlobalSettings {
  try {
    const raw = localStorage.getItem(WIDGET_GLOBAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_WIDGETS_GLOBAL, ...parsed };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_WIDGETS_GLOBAL };
}

function saveWidgets(widgets: PlacedWidgetConfig[], global: WidgetsGlobalSettings) {
  try {
    localStorage.setItem(WIDGET_LAYOUT_KEY, JSON.stringify(widgets));
  } catch {
    // ignore
  }
  const api = getDesktopApi();
  if (api) {
    api.widgets.saveLayout({ placed: widgets, global }).catch(() => undefined);
  }
}

function saveWidgetGlobal(widgets: PlacedWidgetConfig[], settings: WidgetsGlobalSettings) {
  try {
    localStorage.setItem(WIDGET_GLOBAL_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
  const api = getDesktopApi();
  if (api) {
    api.widgets.saveLayout({ placed: widgets, global: settings }).catch(() => undefined);
  }
}

const SETTING_ALIASES: Record<string, string> = {
  startWithWindows: 'launchAtStartup',
  minimizeToTray: 'keepInTray',
  alwaysDryRun: 'previewArrangeFirst',
  notifyBgData: 'notifyBackgroundData',
};

function persistSetting(key: string, value: unknown) {
  const api = getDesktopApi();
  if (!api) return;
  api.settings.set(key, value).catch(() => undefined);
  const alias = SETTING_ALIASES[key];
  if (alias) {
    api.settings.set(alias, value).catch(() => undefined);
  } else if (key === 'unitBase') {
    api.settings.set('storageUnit', value === 'binary' ? 'GiB' : 'GB').catch(() => undefined);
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
  folderViews: Record<string, FolderViewPrefs>;
  placedWidgets: PlacedWidgetConfig[];
  widgetGlobalSettings: WidgetsGlobalSettings;
  hydrateFromDesktop: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  setDensity: (density: DensityMode) => void;
  setAccent: (accent: AccentTone) => void;
  setFontSize: (fontSize: FontSizeMode) => void;
  setFolderView: (path: string, prefs: FolderViewPrefs) => void;
  update: (partial: Partial<Omit<SettingsState, 'hydrateFromDesktop' | 'setTheme' | 'setDensity' | 'setAccent' | 'setFontSize' | 'setFolderView' | 'update' | 'addExclusion' | 'removeExclusion' | 'addPlacedWidget' | 'removePlacedWidget' | 'updatePlacedWidget' | 'resetWidgetLayout' | 'updateWidgetGlobalSettings'>>) => void;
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
  startWithWindows: false,
  minimizeToTray: true,
  language: 'English (US)',
  unitBase: 'decimal',
  deleteMode: 'recycle',
  confirmLevel: 'destructive',
  alwaysDryRun: true,
  exclusions: [...DEFAULT_EXCLUSIONS],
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
  hydrateFromDesktop: async () => {
    const api = getDesktopApi();
    if (!api) return;
    const [settingsRes, layoutRes] = await Promise.all([
      api.settings.getAll().catch(() => null),
      api.widgets.getLayout().catch(() => null),
    ]);
    if (settingsRes?.ok && settingsRes.data) {
      const d = settingsRes.data;
      const next: Partial<SettingsState> = {};
      if (d.theme === 'light' || d.theme === 'dark' || d.theme === 'system') next.theme = d.theme;
      if (d.density === 'compact' || d.density === 'default' || d.density === 'comfortable') next.density = d.density;
      if (d.accent === 'obsidian' || d.accent === 'graphite' || d.accent === 'slate' || d.accent === 'stone') next.accent = d.accent;
      if (d.fontSize === 'small' || d.fontSize === 'default' || d.fontSize === 'large') next.fontSize = d.fontSize;
      if (typeof d.startWithWindows === 'boolean') next.startWithWindows = d.startWithWindows;
      else if (typeof d.launchAtStartup === 'boolean') next.startWithWindows = d.launchAtStartup;
      if (typeof d.minimizeToTray === 'boolean') next.minimizeToTray = d.minimizeToTray;
      else if (typeof d.keepInTray === 'boolean') next.minimizeToTray = d.keepInTray;
      if (d.unitBase === 'decimal' || d.unitBase === 'binary') next.unitBase = d.unitBase;
      else if (d.storageUnit === 'GiB' || d.storageUnit === 'binary') next.unitBase = 'binary';
      else if (d.storageUnit === 'GB' || d.storageUnit === 'decimal') next.unitBase = 'decimal';
      if (d.deleteMode === 'recycle' || d.deleteMode === 'permanent_junk') next.deleteMode = d.deleteMode;
      if (d.confirmLevel === 'all' || d.confirmLevel === 'destructive' || d.confirmLevel === 'minimal') next.confirmLevel = d.confirmLevel;
      if (typeof d.alwaysDryRun === 'boolean') next.alwaysDryRun = d.alwaysDryRun;
      else if (typeof d.previewArrangeFirst === 'boolean') next.alwaysDryRun = d.previewArrangeFirst;
      if (Array.isArray(d.exclusions)) next.exclusions = d.exclusions as string[];
      if (typeof d.notifyLowDisk === 'boolean') next.notifyLowDisk = d.notifyLowDisk;
      if (typeof d.notifyBatteryWear === 'boolean') next.notifyBatteryWear = d.notifyBatteryWear;
      if (typeof d.notifyBgData === 'boolean') next.notifyBgData = d.notifyBgData;
      else if (typeof d.notifyBackgroundData === 'boolean') next.notifyBgData = d.notifyBackgroundData;
      if (typeof d.notifyUpdates === 'boolean') next.notifyUpdates = d.notifyUpdates;
      if (typeof d.showHidden === 'boolean') next.showHidden = d.showHidden;
      if (typeof d.showExtensions === 'boolean') next.showExtensions = d.showExtensions;
      if (typeof d.readOnlyMode === 'boolean') next.readOnlyMode = d.readOnlyMode;
      set(next);
      const merged = get();
      applyThemeToDocument(merged.theme, merged.density, merged.accent, merged.fontSize);
    }
    if (layoutRes?.ok && layoutRes.data) {
      if (Array.isArray(layoutRes.data.placed)) {
        set({ placedWidgets: layoutRes.data.placed as PlacedWidgetConfig[] });
      }
      if (layoutRes.data.global && typeof layoutRes.data.global === 'object') {
        set({ widgetGlobalSettings: { ...DEFAULT_WIDGETS_GLOBAL, ...(layoutRes.data.global as Partial<WidgetsGlobalSettings>) } });
      }
    }
  },
  setTheme: (theme) => {
    try {
      localStorage.setItem('dp_theme', theme);
    } catch {
      // ignore
    }
    persistSetting('theme', theme);
    const s = get();
    applyThemeToDocument(theme, s.density, s.accent, s.fontSize);
    set({ theme });
  },
  setDensity: (density) => {
    persistSetting('density', density);
    const s = get();
    applyThemeToDocument(s.theme, density, s.accent, s.fontSize);
    set({ density });
  },
  setAccent: (accent) => {
    persistSetting('accent', accent);
    const s = get();
    applyThemeToDocument(s.theme, s.density, accent, s.fontSize);
    set({ accent });
  },
  setFontSize: (fontSize) => {
    persistSetting('fontSize', fontSize);
    const s = get();
    applyThemeToDocument(s.theme, s.density, s.accent, fontSize);
    set({ fontSize });
  },
  setFolderView: (path, prefs) =>
    set((s) => ({ folderViews: { ...s.folderViews, [path]: prefs } })),
  update: (partial) => {
    Object.entries(partial).forEach(([k, v]) => persistSetting(k, v));
    set(partial);
  },
  addExclusion: (path) =>
    set((s) => {
      if (s.exclusions.includes(path)) return s;
      const next = [...s.exclusions, path];
      persistSetting('exclusions', next);
      return { exclusions: next };
    }),
  removeExclusion: (path) =>
    set((s) => {
      const next = s.exclusions.filter((p) => p !== path);
      persistSetting('exclusions', next);
      return { exclusions: next };
    }),
  addPlacedWidget: (config) =>
    set((s) => {
      const next = [...s.placedWidgets, config];
      saveWidgets(next, s.widgetGlobalSettings);
      return { placedWidgets: next };
    }),
  removePlacedWidget: (id) =>
    set((s) => {
      const next = s.placedWidgets.filter((w) => w.id !== id);
      saveWidgets(next, s.widgetGlobalSettings);
      return { placedWidgets: next };
    }),
  updatePlacedWidget: (id, changes) =>
    set((s) => {
      const next = s.placedWidgets.map((w) => (w.id === id ? { ...w, ...changes } : w));
      saveWidgets(next, s.widgetGlobalSettings);
      return { placedWidgets: next };
    }),
  resetWidgetLayout: () => {
    const s = get();
    saveWidgets([], s.widgetGlobalSettings);
    set({ placedWidgets: [] });
  },
  updateWidgetGlobalSettings: (changes) =>
    set((s) => {
      const next = { ...s.widgetGlobalSettings, ...changes };
      saveWidgetGlobal(s.placedWidgets, next);
      return { widgetGlobalSettings: next };
    }),
}));
