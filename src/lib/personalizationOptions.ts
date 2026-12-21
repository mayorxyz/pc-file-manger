import type {
  AccentTarget,
  AnimationsMode,
  BackgroundFit,
  BackgroundType,
  ColorMode,
  DefaultView,
  OpenMode,
  RowHeight,
  SidebarSide,
  SortOrder,
} from '../types/personalization';

export const BACKGROUND_TYPES: { value: BackgroundType; label: string }[] = [
  { value: 'image', label: 'Image' },
  { value: 'solid', label: 'Solid color' },
  { value: 'gradient', label: 'Gradient' },
];

export const BACKGROUND_FITS: { value: BackgroundFit; label: string }[] = [
  { value: 'fill', label: 'Fill' },
  { value: 'fit', label: 'Fit' },
  { value: 'stretch', label: 'Stretch' },
  { value: 'tile', label: 'Tile' },
  { value: 'center', label: 'Center' },
];

export const COLOR_MODES: { value: ColorMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export const ACCENT_TARGETS: { key: AccentTarget; label: string }[] = [
  { key: 'selection', label: 'Selection' },
  { key: 'progress', label: 'Progress bars' },
  { key: 'titleBar', label: 'Title bar' },
  { key: 'folderIcons', label: 'Folder icons' },
];

export const ROW_HEIGHTS: { value: RowHeight; label: string }[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'normal', label: 'Normal' },
  { value: 'spacious', label: 'Spacious' },
];

export const DEFAULT_VIEWS: { value: DefaultView; label: string }[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
  { value: 'details', label: 'Details' },
];

export const SIDEBAR_SIDES: { value: SidebarSide; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

export const UI_FONTS = ['Inter', 'Segoe UI', 'Roboto', 'Arial', 'Georgia', 'Consolas'];

export const TEXT_SCALE_LIMITS = { min: 85, max: 120, step: 1 };

export const ICON_PACKS = [
  { value: 'outline', label: 'Outline' },
  { value: 'filled', label: 'Filled' },
  { value: 'color', label: 'Color' },
];

export const FILE_TYPE_COLORS: { key: string; label: string }[] = [
  { key: 'document', label: 'Documents' },
  { key: 'image', label: 'Images' },
  { key: 'video', label: 'Videos' },
  { key: 'audio', label: 'Audio' },
  { key: 'archive', label: 'Archives' },
  { key: 'code', label: 'Code' },
  { key: 'other', label: 'Other' },
];

export const ANIMATION_MODES: { value: AnimationsMode; label: string }[] = [
  { value: 'on', label: 'On' },
  { value: 'reduced', label: 'Reduced' },
  { value: 'off', label: 'Off' },
];

export const DATE_FORMATS = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD MMM YYYY'];

export const TIME_FORMATS = [
  { value: '24h', label: '24-hour' },
  { value: '12h', label: '12-hour' },
];

export const SIZE_UNITS: { value: 'KB' | 'KiB'; label: string }[] = [
  { value: 'KB', label: 'KB' },
  { value: 'KiB', label: 'KiB' },
];

export const SORT_ORDERS: { value: SortOrder; label: string }[] = [
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'size-desc', label: 'Largest first' },
  { value: 'size-asc', label: 'Smallest first' },
];

export const OPEN_MODES: { value: OpenMode; label: string }[] = [
  { value: 'single', label: 'Single-click' },
  { value: 'double', label: 'Double-click' },
];
