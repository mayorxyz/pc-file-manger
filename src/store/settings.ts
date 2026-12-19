import { create } from 'zustand';
import type { AccentTone, DensityMode, FontSizeMode, ThemeMode } from '../types';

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
  setTheme: (theme: ThemeMode) => void;
  setDensity: (density: DensityMode) => void;
  setAccent: (accent: AccentTone) => void;
  setFontSize: (fontSize: FontSizeMode) => void;
  setFolderView: (path: string, prefs: { viewMode: 'details' | 'grid'; sortKey: 'name' | 'modified' | 'size' | 'kind'; sortDir: 'asc' | 'desc' }) => void;
  update: (partial: Partial<Omit<SettingsState, 'setTheme' | 'setDensity' | 'setAccent' | 'setFontSize' | 'setFolderView' | 'update' | 'addExclusion' | 'removeExclusion'>>) => void;
  addExclusion: (path: string) => void;
  removeExclusion: (path: string) => void;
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
  exclusions: [
    'C:\\Users\\alex\\Documents\\Archive',
    'D:\\Backups\\Weekly',
    'C:\\Program Files\\WindowsApps',
  ],
  notifyLowDisk: true,
  notifyBatteryWear: true,
  notifyBgData: true,
  notifyUpdates: false,
  animations: true,
  showHidden: false,
  showExtensions: true,
  readOnlyMode: false,
  folderViews: {},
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
}));
