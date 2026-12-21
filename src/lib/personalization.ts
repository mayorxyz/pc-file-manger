import type { PersonalizationSettings, PersonalizationTheme } from '../types/personalization';

export const PERSONALIZATION_STORAGE_KEY = 'personalization';

export const DEFAULT_PERSONALIZATION: PersonalizationSettings = {
  background: {
    image: null,
    lockScreenImage: null,
    fit: 'fill',
    type: 'image',
    solidColor: '#161617',
    gradientFrom: '#1e293b',
    gradientTo: '#0f172a',
    slideshow: false,
    slideshowInterval: 300,
    dim: 0,
    blur: 0,
  },
  colors: {
    mode: 'system',
    accent: '#3b82f6',
    accentTargets: { selection: true, progress: true, titleBar: false, folderIcons: false },
    highContrast: false,
  },
  themes: {
    presets: [
      { id: 'preset-dawn', name: 'Dawn', mode: 'light', accent: '#f97316' },
      { id: 'preset-slate', name: 'Slate', mode: 'dark', accent: '#64748b' },
      { id: 'preset-forest', name: 'Forest', mode: 'dark', accent: '#22c55e' },
    ],
    userThemes: [],
    autoSwitch: false,
    dayTheme: 'preset-dawn',
    nightTheme: 'preset-slate',
    dayStart: '07:00',
    nightStart: '19:00',
  },
  layout: {
    rowHeight: 'normal',
    defaultView: 'details',
    iconSize: 20,
    thumbnailSize: 48,
    sidebarWidth: 232,
    sidebarSide: 'left',
  },
  fonts: {
    uiFont: 'Inter',
    textScale: 100,
  },
  icons: {
    pack: 'outline',
    folderColor: '#eab308',
    fileTypeColors: {
      document: '#3b82f6',
      image: '#22c55e',
      video: '#a855f7',
      audio: '#f97316',
      archive: '#eab308',
      code: '#14b8a6',
      other: '#9ca3af',
    },
    folderIcons: {},
  },
  effects: {
    cornerRadius: 8,
    transparency: false,
    blur: false,
    animations: 'on',
  },
  fileDisplay: {
    showExtensions: true,
    showHidden: false,
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '24h',
    sizeUnits: 'KB',
    sortOrder: 'name-asc',
  },
  startup: {
    openOnLaunch: '/',
    openMode: 'double',
    pinnedFolders: [],
  },
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function loadPersonalization(): PersonalizationSettings {
  try {
    const raw = localStorage.getItem(PERSONALIZATION_STORAGE_KEY);
    if (!raw) return clone(DEFAULT_PERSONALIZATION);
    const parsed = JSON.parse(raw) as Partial<PersonalizationSettings>;
    const merged = clone(DEFAULT_PERSONALIZATION);
    (Object.keys(merged) as (keyof PersonalizationSettings)[]).forEach((section) => {
      const stored = parsed?.[section];
      if (stored && typeof stored === 'object') {
        (merged[section] as unknown) = { ...(merged[section] as unknown as object), ...(stored as object) };
      }
    });
    merged.colors.accentTargets = { ...DEFAULT_PERSONALIZATION.colors.accentTargets, ...(parsed?.colors?.accentTargets ?? {}) };
    merged.icons.fileTypeColors = { ...DEFAULT_PERSONALIZATION.icons.fileTypeColors, ...(parsed?.icons?.fileTypeColors ?? {}) };
    merged.icons.folderIcons = { ...(parsed?.icons?.folderIcons ?? {}) };
    return merged;
  } catch {
    return clone(DEFAULT_PERSONALIZATION);
  }
}

export function savePersonalization(settings: PersonalizationSettings) {
  try {
    localStorage.setItem(PERSONALIZATION_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage quota or unavailable
  }
}

export function resetDefaultSection<K extends keyof PersonalizationSettings>(section: K): PersonalizationSettings[K] {
  return clone(DEFAULT_PERSONALIZATION[section]);
}

export function updateDocumentStyles(settings: PersonalizationSettings) {
  const root = document.documentElement;
  const { background: bg, colors, themes, layout, fonts, icons, effects, fileDisplay, startup } = settings;
  const setVar = (name: string, value: string) => root.style.setProperty(name, value);
  const setAttr = (name: string, value: string) => root.setAttribute(name, value);

  // Background
  setAttr('data-pers-bg-type', bg.type);
  setAttr('data-pers-bg-fit', bg.fit);
  setAttr('data-pers-slideshow', String(bg.slideshow));
  setVar('--pers-bg-image', bg.image ? `url("${bg.image}")` : 'none');
  setVar('--pers-lock-bg-image', bg.lockScreenImage ? `url("${bg.lockScreenImage}")` : 'none');
  setVar('--pers-bg-solid', bg.solidColor);
  setVar('--pers-bg-gradient', `linear-gradient(135deg, ${bg.gradientFrom}, ${bg.gradientTo})`);
  setVar('--pers-bg-dim', String(bg.dim / 100));
  setVar('--pers-bg-blur', `${bg.blur}px`);
  setAttr('data-pers-slideshow-interval', String(bg.slideshowInterval));

  // Colors
  const systemDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolvedDark = colors.mode === 'dark' || (colors.mode === 'system' && systemDark);
  root.classList.toggle('dark', resolvedDark);
  setAttr('data-pers-color-mode', colors.mode);
  setAttr('data-pers-high-contrast', String(colors.highContrast));
  setVar('--pers-accent', colors.accent);
  setVar('--pers-accent-selection', colors.accentTargets.selection ? colors.accent : 'inherit');
  setVar('--pers-accent-progress', colors.accentTargets.progress ? colors.accent : 'inherit');
  setVar('--pers-accent-titlebar', colors.accentTargets.titleBar ? colors.accent : 'inherit');
  setVar('--pers-accent-folder', colors.accentTargets.folderIcons ? colors.accent : 'inherit');
  (Object.keys(colors.accentTargets) as (keyof typeof colors.accentTargets)[]).forEach((key) => {
    setAttr(`data-pers-accent-${key}`, String(colors.accentTargets[key]));
  });

  // Themes
  setAttr('data-pers-auto-theme', String(themes.autoSwitch));
  setAttr('data-pers-day-theme', themes.dayTheme);
  setAttr('data-pers-night-theme', themes.nightTheme);
  setAttr('data-pers-day-start', themes.dayStart);
  setAttr('data-pers-night-start', themes.nightStart);

  // Layout
  const rowHeightPx = layout.rowHeight === 'compact' ? '28px' : layout.rowHeight === 'spacious' ? '44px' : '36px';
  setAttr('data-pers-row-height', layout.rowHeight);
  setAttr('data-pers-default-view', layout.defaultView);
  setAttr('data-pers-sidebar-side', layout.sidebarSide);
  setVar('--pers-row-height', rowHeightPx);
  setVar('--pers-icon-size', `${layout.iconSize}px`);
  setVar('--pers-thumbnail-size', `${layout.thumbnailSize}px`);
  setVar('--pers-sidebar-width', `${layout.sidebarWidth}px`);

  // Fonts
  setVar('--pers-font-ui', fonts.uiFont);
  setVar('--pers-text-scale', String(fonts.textScale / 100));
  setAttr('data-pers-ui-font', fonts.uiFont);

  // Icons
  setAttr('data-pers-icon-pack', icons.pack);
  setVar('--pers-folder-color', icons.folderColor);
  Object.entries(icons.fileTypeColors).forEach(([type, color]) => setVar(`--pers-icon-color-${type}`, color));
  setAttr('data-pers-folder-icons', JSON.stringify(icons.folderIcons));

  // Window effects
  setVar('--pers-radius', `${effects.cornerRadius}px`);
  setAttr('data-pers-transparency', String(effects.transparency));
  setAttr('data-pers-blur', String(effects.blur));
  setAttr('data-pers-animations', effects.animations);

  // File display
  setAttr('data-pers-show-extensions', String(fileDisplay.showExtensions));
  setAttr('data-pers-show-hidden', String(fileDisplay.showHidden));
  setAttr('data-pers-date-format', fileDisplay.dateFormat);
  setAttr('data-pers-time-format', fileDisplay.timeFormat);
  setAttr('data-pers-size-units', fileDisplay.sizeUnits);
  setAttr('data-pers-sort-order', fileDisplay.sortOrder);

  // Startup and behavior
  setAttr('data-pers-open-on-launch', startup.openOnLaunch);
  setAttr('data-pers-open-mode', startup.openMode);
  setAttr('data-pers-pinned-folders', JSON.stringify(startup.pinnedFolders));
}

export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function allThemes(settings: PersonalizationSettings): PersonalizationTheme[] {
  return [...settings.themes.presets, ...settings.themes.userThemes];
}

export function findTheme(settings: PersonalizationSettings, id: string): PersonalizationTheme | undefined {
  return allThemes(settings).find((t) => t.id === id);
}

function hexToRgb(hex: string): [number, number, number] | null {
  const value = hex.replace('#', '').trim();
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Picks a representative accent from the current background image or fallback colors. */
export async function pickAccentFromBackground(settings: PersonalizationSettings): Promise<string> {
  const bg = settings.background;
  if (bg.type === 'image' && bg.image) {
    try {
      const color = await new Promise<string>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const size = 24;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(bg.solidColor);
          ctx.drawImage(img, 0, 0, size, size);
          const data = ctx.getImageData(0, 0, size, size).data;
          let r = 0; let g = 0; let b = 0; let count = 0;
          for (let i = 0; i < data.length; i += 4) {
            r += data[i]; g += data[i + 1]; b += data[i + 2]; count += 1;
          }
          resolve(count ? rgbToHex(r / count, g / count, b / count) : bg.solidColor);
        };
        img.onerror = () => resolve(bg.solidColor);
        img.src = bg.image as string;
      });
      return color;
    } catch {
      return bg.solidColor;
    }
  }
  if (bg.type === 'gradient') {
    const a = hexToRgb(bg.gradientFrom) ?? [30, 41, 59];
    const b = hexToRgb(bg.gradientTo) ?? [15, 23, 42];
    return rgbToHex((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  return bg.solidColor;
}
