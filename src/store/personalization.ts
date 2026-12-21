import { create } from 'zustand';
import {
  DEFAULT_PERSONALIZATION,
  PERSONALIZATION_STORAGE_KEY,
  findTheme,
  loadPersonalization,
  pickAccentFromBackground,
  resetDefaultSection,
  savePersonalization,
  updateDocumentStyles,
} from '../lib/personalization';
import type {
  PersonalizationSection,
  PersonalizationSettings,
  PersonalizationTheme,
} from '../types/personalization';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

interface PersonalizationState {
  settings: PersonalizationSettings;
  updateSection: <K extends PersonalizationSection>(
    section: K,
    patch: Partial<PersonalizationSettings[K]>,
  ) => void;
  resetSection: (section: PersonalizationSection) => void;
  resetAll: () => void;
  applyTheme: (theme: PersonalizationTheme) => void;
  saveCurrentTheme: (name: string) => void;
  removeTheme: (id: string) => void;
  importTheme: (raw: unknown) => boolean;
  setFolderIcon: (path: string, icon: string) => void;
  pickAccentFromBackground: () => Promise<void>;
  addPinnedFolder: (path: string) => void;
  removePinnedFolder: (path: string) => void;
  movePinnedFolder: (path: string, direction: -1 | 1) => void;
}

function isTheme(raw: unknown): raw is PersonalizationTheme {
  if (!raw || typeof raw !== 'object') return false;
  const t = raw as Partial<PersonalizationTheme>;
  return (
    typeof t.name === 'string' &&
    (t.mode === 'light' || t.mode === 'dark' || t.mode === 'system') &&
    typeof t.accent === 'string'
  );
}

const initialSettings = loadPersonalization();

export const usePersonalizationStore = create<PersonalizationState>((set, get) => {
  const commit = (next: PersonalizationSettings) => {
    savePersonalization(next);
    updateDocumentStyles(next);
    set({ settings: next });
  };

  return {
    settings: initialSettings,
    updateSection: (section, patch) => {
      const current = get().settings;
      const next = { ...current, [section]: { ...current[section], ...patch } } as PersonalizationSettings;
      commit(next);
    },
    resetSection: (section) => {
      const current = get().settings;
      const next = { ...current, [section]: resetDefaultSection(section) } as PersonalizationSettings;
      commit(next);
    },
    resetAll: () => commit(clone(DEFAULT_PERSONALIZATION)),
    applyTheme: (theme) => {
      const current = get().settings;
      commit({
        ...current,
        colors: { ...current.colors, mode: theme.mode, accent: theme.accent },
      });
    },
    saveCurrentTheme: (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const current = get().settings;
      const theme: PersonalizationTheme = {
        id: `user-${Date.now()}`,
        name: trimmed,
        mode: current.colors.mode,
        accent: current.colors.accent,
      };
      commit({
        ...current,
        themes: { ...current.themes, userThemes: [...current.themes.userThemes, theme] },
      });
    },
    removeTheme: (id) => {
      const current = get().settings;
      const t = current.themes;
      const presets = t.presets;
      const userThemes = t.userThemes.filter((theme) => theme.id !== id);
      const fallback = presets[0]?.id ?? '';
      commit({
        ...current,
        themes: {
          ...t,
          userThemes,
          dayTheme: t.dayTheme === id ? fallback : t.dayTheme,
          nightTheme: t.nightTheme === id ? (presets[1]?.id ?? fallback) : t.nightTheme,
        },
      });
    },
    importTheme: (raw) => {
      if (!isTheme(raw)) return false;
      const current = get().settings;
      const theme: PersonalizationTheme = {
        id: `imported-${Date.now()}`,
        name: raw.name.trim() || 'Imported theme',
        mode: raw.mode,
        accent: raw.accent,
      };
      commit({
        ...current,
        colors: { ...current.colors, mode: theme.mode, accent: theme.accent },
        themes: { ...current.themes, userThemes: [...current.themes.userThemes, theme] },
      });
      return true;
    },
    setFolderIcon: (path, icon) => {
      const current = get().settings;
      const folderIcons = { ...current.icons.folderIcons };
      const trimmed = icon.trim();
      if (trimmed) folderIcons[path] = trimmed;
      else delete folderIcons[path];
      commit({ ...current, icons: { ...current.icons, folderIcons } });
    },
    pickAccentFromBackground: async () => {
      const current = get().settings;
      const accent = await pickAccentFromBackground(current);
      const latest = get().settings;
      commit({ ...latest, colors: { ...latest.colors, accent } });
    },
    addPinnedFolder: (path) => {
      const trimmed = path.trim();
      if (!trimmed) return;
      const current = get().settings;
      if (current.startup.pinnedFolders.includes(trimmed)) return;
      commit({
        ...current,
        startup: { ...current.startup, pinnedFolders: [...current.startup.pinnedFolders, trimmed] },
      });
    },
    removePinnedFolder: (path) => {
      const current = get().settings;
      commit({
        ...current,
        startup: {
          ...current.startup,
          pinnedFolders: current.startup.pinnedFolders.filter((p) => p !== path),
        },
      });
    },
    movePinnedFolder: (path, direction) => {
      const current = get().settings;
      const list = [...current.startup.pinnedFolders];
      const index = list.indexOf(path);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= list.length) return;
      [list[index], list[target]] = [list[target], list[index]];
      commit({ ...current, startup: { ...current.startup, pinnedFolders: list } });
    },
  };
});

function parseMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

let lastAutoPeriod: 'day' | 'night' | null = null;

export function runAutoTheme(force = false) {
  const state = usePersonalizationStore.getState();
  const themes = state.settings.themes;
  if (!themes.autoSwitch) {
    lastAutoPeriod = null;
    return;
  }
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const dayStart = parseMinutes(themes.dayStart);
  const nightStart = parseMinutes(themes.nightStart);
  const isDay = dayStart <= nightStart
    ? minutes >= dayStart && minutes < nightStart
    : minutes >= dayStart || minutes < nightStart;
  const period: 'day' | 'night' = isDay ? 'day' : 'night';
  if (!force && period === lastAutoPeriod) return;
  lastAutoPeriod = period;
  const theme = findTheme(state.settings, period === 'day' ? themes.dayTheme : themes.nightTheme);
  if (theme && (state.settings.colors.mode !== theme.mode || state.settings.colors.accent !== theme.accent)) {
    state.applyTheme(theme);
  }
}

let initialized = false;

/** Loads stored personalization and applies it before first render. */
export function initPersonalization() {
  const state = usePersonalizationStore.getState();
  updateDocumentStyles(state.settings);
  runAutoTheme(true);
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.setInterval(() => runAutoTheme(), 30_000);
  try {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', () => updateDocumentStyles(usePersonalizationStore.getState().settings));
  } catch {
    // ignore unsupported media query listeners
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== PERSONALIZATION_STORAGE_KEY) return;
    const next = loadPersonalization();
    savePersonalization(next);
    updateDocumentStyles(next);
    usePersonalizationStore.setState({ settings: next });
  });
}
