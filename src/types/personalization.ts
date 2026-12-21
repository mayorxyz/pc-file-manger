export type BackgroundFit = 'fill' | 'fit' | 'stretch' | 'tile' | 'center';
export type BackgroundType = 'image' | 'solid' | 'gradient';
export type ColorMode = 'light' | 'dark' | 'system';
export type AccentTarget = 'selection' | 'progress' | 'titleBar' | 'folderIcons';
export type RowHeight = 'compact' | 'normal' | 'spacious';
export type DefaultView = 'list' | 'grid' | 'details';
export type SidebarSide = 'left' | 'right';
export type AnimationsMode = 'on' | 'reduced' | 'off';
export type OpenMode = 'single' | 'double';
export type SizeUnits = 'KB' | 'KiB';
export type SortOrder = 'name-asc' | 'name-desc' | 'date-desc' | 'date-asc' | 'size-desc' | 'size-asc';

export interface PersonalizationTheme {
  id: string;
  name: string;
  mode: ColorMode;
  accent: string;
}

export interface BackgroundSettings {
  image: string | null;
  lockScreenImage: string | null;
  fit: BackgroundFit;
  type: BackgroundType;
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  slideshow: boolean;
  slideshowInterval: number;
  dim: number;
  blur: number;
}

export interface ColorsSettings {
  mode: ColorMode;
  accent: string;
  accentTargets: Record<AccentTarget, boolean>;
  highContrast: boolean;
}

export interface ThemesSettings {
  presets: PersonalizationTheme[];
  userThemes: PersonalizationTheme[];
  autoSwitch: boolean;
  dayTheme: string;
  nightTheme: string;
  dayStart: string;
  nightStart: string;
}

export interface LayoutSettings {
  rowHeight: RowHeight;
  defaultView: DefaultView;
  iconSize: number;
  thumbnailSize: number;
  sidebarWidth: number;
  sidebarSide: SidebarSide;
}

export interface FontsSettings {
  uiFont: string;
  textScale: number;
}

export interface IconsSettings {
  pack: string;
  folderColor: string;
  fileTypeColors: Record<string, string>;
  folderIcons: Record<string, string>;
}

export interface EffectsSettings {
  cornerRadius: number;
  transparency: boolean;
  blur: boolean;
  animations: AnimationsMode;
}

export interface FileDisplaySettings {
  showExtensions: boolean;
  showHidden: boolean;
  dateFormat: string;
  timeFormat: string;
  sizeUnits: SizeUnits;
  sortOrder: SortOrder;
}

export interface StartupBehaviorSettings {
  openOnLaunch: string;
  openMode: OpenMode;
  pinnedFolders: string[];
}

export interface PersonalizationSettings {
  background: BackgroundSettings;
  colors: ColorsSettings;
  themes: ThemesSettings;
  layout: LayoutSettings;
  fonts: FontsSettings;
  icons: IconsSettings;
  effects: EffectsSettings;
  fileDisplay: FileDisplaySettings;
  startup: StartupBehaviorSettings;
}

export type PersonalizationSection = keyof PersonalizationSettings;
