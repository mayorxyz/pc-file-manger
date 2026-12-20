import type {
  AnalyzedFileRow,
  DevCacheProject,
  DriveInfo,
  DriveWipeConfig,
  DuplicateGroup,
  FolderSummary,
  JunkCategory,
  RecycleItem,
  StorageCategoryBreakdown,
  StorageDayPoint,
  StorageForecastMeta,
  StorageForecastPoint,
} from '../types';
import { GB, MB } from '../lib/format';

export const mockFolderTree: FolderSummary = {
  id: 'root-c',
  name: 'C:\\',
  path: 'C:\\',
  sizeBytes: 196 * GB,
  itemCount: 412840,
  percentOfParent: 100,
  modified: '2026-12-18',
  growth30d: [181, 183, 184, 187, 189, 191, 193, 196],
  children: [
    {
      id: 'users',
      name: 'Users',
      path: 'C:\\Users',
      sizeBytes: 84.2 * GB,
      itemCount: 164220,
      percentOfParent: 43,
      modified: '2026-12-18',
      growth30d: [74, 76, 77, 79, 80, 81, 83, 84.2],
      children: [
        {
          id: 'downloads',
          name: 'Downloads',
          path: 'C:\\Users\\alex\\Downloads',
          sizeBytes: 24.8 * GB,
          itemCount: 1412,
          percentOfParent: 29,
          modified: '2026-12-18',
          growth30d: [18, 19, 21, 20, 22, 23, 24, 24.8],
        },
        {
          id: 'videos',
          name: 'Videos',
          path: 'C:\\Users\\alex\\Videos',
          sizeBytes: 21.4 * GB,
          itemCount: 284,
          percentOfParent: 25,
          modified: '2026-12-16',
          growth30d: [17, 17.5, 18.2, 19, 19.5, 20.1, 21, 21.4],
        },
        {
          id: 'appdata',
          name: 'AppData',
          path: 'C:\\Users\\alex\\AppData',
          sizeBytes: 19.6 * GB,
          itemCount: 118420,
          percentOfParent: 23,
          modified: '2026-12-18',
          growth30d: [16.8, 17.2, 17.9, 18.1, 18.6, 19, 19.3, 19.6],
        },
        {
          id: 'documents',
          name: 'Documents',
          path: 'C:\\Users\\alex\\Documents',
          sizeBytes: 18.4 * GB,
          itemCount: 44104,
          percentOfParent: 22,
          modified: '2026-12-17',
          growth30d: [16.1, 16.4, 16.8, 17.1, 17.4, 17.9, 18.1, 18.4],
        },
      ],
    },
    {
      id: 'windows',
      name: 'Windows',
      path: 'C:\\Windows',
      sizeBytes: 42.6 * GB,
      itemCount: 142100,
      percentOfParent: 22,
      modified: '2026-12-15',
      growth30d: [40.2, 40.4, 41.1, 41.2, 41.8, 42.1, 42.4, 42.6],
      children: [
        {
          id: 'winsxs',
          name: 'WinSxS',
          path: 'C:\\Windows\\WinSxS',
          sizeBytes: 18.2 * GB,
          itemCount: 84210,
          percentOfParent: 43,
          modified: '2026-12-12',
          growth30d: [16.8, 17, 17.1, 17.4, 17.6, 17.8, 18, 18.2],
        },
        {
          id: 'system32',
          name: 'System32',
          path: 'C:\\Windows\\System32',
          sizeBytes: 12.1 * GB,
          itemCount: 28400,
          percentOfParent: 28,
          modified: '2026-12-14',
          growth30d: [12, 12, 12, 12.1, 12.1, 12.1, 12.1, 12.1],
        },
      ],
    },
    {
      id: 'program-files',
      name: 'Program Files',
      path: 'C:\\Program Files',
      sizeBytes: 38.4 * GB,
      itemCount: 58420,
      percentOfParent: 20,
      modified: '2026-12-17',
      growth30d: [34.2, 34.5, 35.1, 35.8, 36.4, 37.2, 37.9, 38.4],
      children: [
        {
          id: 'adobe',
          name: 'Adobe',
          path: 'C:\\Program Files\\Adobe',
          sizeBytes: 14.2 * GB,
          itemCount: 19240,
          percentOfParent: 37,
          modified: '2026-12-10',
          growth30d: [14.0, 14.0, 14.1, 14.1, 14.1, 14.2, 14.2, 14.2],
        },
        {
          id: 'docker',
          name: 'Docker',
          path: 'C:\\Program Files\\Docker',
          sizeBytes: 9.8 * GB,
          itemCount: 4120,
          percentOfParent: 26,
          modified: '2026-12-18',
          growth30d: [7.2, 7.6, 8.0, 8.4, 8.8, 9.2, 9.5, 9.8],
        },
      ],
    },
    {
      id: 'projects',
      name: 'Projects',
      path: 'C:\\Projects',
      sizeBytes: 19.2 * GB,
      itemCount: 38120,
      percentOfParent: 10,
      modified: '2026-12-18',
      growth30d: [14.5, 15.1, 15.8, 16.4, 17.2, 17.9, 18.6, 19.2],
      children: [
        {
          id: 'diskpilot-app',
          name: 'diskpilot-desktop',
          path: 'C:\\Projects\\diskpilot-desktop',
          sizeBytes: 6.4 * GB,
          itemCount: 18200,
          percentOfParent: 33,
          modified: '2026-12-18',
          growth30d: [4.2, 4.6, 4.9, 5.2, 5.6, 5.9, 6.1, 6.4],
        },
        {
          id: 'web-studio',
          name: 'web-studio',
          path: 'C:\\Projects\\web-studio',
          sizeBytes: 5.1 * GB,
          itemCount: 12910,
          percentOfParent: 27,
          modified: '2026-12-16',
          growth30d: [3.8, 4.0, 4.2, 4.4, 4.6, 4.8, 4.9, 5.1],
        },
      ],
    },
    {
      id: 'programdata',
      name: 'ProgramData',
      path: 'C:\\ProgramData',
      sizeBytes: 11.6 * GB,
      itemCount: 9980,
      percentOfParent: 5,
      modified: '2026-12-17',
      growth30d: [10.4, 10.6, 10.8, 11.0, 11.1, 11.3, 11.5, 11.6],
    },
  ],
};

export const mockDrives: DriveInfo[] = [
  {
    id: 'c',
    letter: 'C:',
    label: 'Windows',
    type: 'SSD',
    bus: 'NVMe PCIe 4.0',
    fileSystem: 'NTFS',
    totalBytes: 237 * GB,
    usedBytes: 196 * GB,
    freeBytes: 41 * GB,
    health: 'warning',
    healthLabel: 'Low space',
    temperatureC: 41,
    powerOnHours: 3842,
    wearPercent: 4,
    tbwUsed: 18.4,
    tbwRated: 400,
    readSpeedMBs: 3420,
    writeSpeedMBs: 2810,
    lastScan: 'Today, 09:14',
    categories: [
      { name: 'Apps', bytes: 64.2 * GB, colorVar: 'var(--series-1)' },
      { name: 'Media', bytes: 48.6 * GB, colorVar: 'var(--series-2)' },
      { name: 'System', bytes: 52.8 * GB, colorVar: 'var(--series-3)' },
      { name: 'Other', bytes: 30.4 * GB, colorVar: 'var(--series-4)' },
    ],
    topFolders: mockFolderTree.children ?? [],
    scanHistory: [
      { date: '2026-12-18 09:14', durationSec: 18, files: 412840, usedBytes: 196 * GB },
      { date: '2026-12-11 21:05', durationSec: 21, files: 406210, usedBytes: 191 * GB },
      { date: '2026-12-04 18:40', durationSec: 19, files: 398140, usedBytes: 184 * GB },
      { date: '2026-11-27 14:22', durationSec: 20, files: 392400, usedBytes: 179 * GB },
    ],
    smartAttributes: [
      { id: '01', name: 'Critical Warning', current: 100, worst: 100, threshold: 0, raw: '0x00', status: 'healthy' },
      { id: '02', name: 'Composite Temperature', current: 41, worst: 58, threshold: 80, raw: '41 °C', status: 'healthy' },
      { id: '05', name: 'Percentage Used', current: 4, worst: 4, threshold: 100, raw: '4%', status: 'healthy' },
      { id: '09', name: 'Power-On Hours', current: 100, worst: 100, threshold: 0, raw: '3,842 h', status: 'healthy' },
      { id: '0C', name: 'Data Units Written', current: 100, worst: 100, threshold: 0, raw: '18.4 TB', status: 'healthy' },
      { id: '0E', name: 'Media Errors', current: 100, worst: 100, threshold: 0, raw: '0', status: 'healthy' },
    ],
  },
  {
    id: 'd',
    letter: 'D:',
    label: 'Projects & Archive',
    type: 'HDD',
    bus: 'SATA III',
    fileSystem: 'NTFS',
    totalBytes: 1000 * GB,
    usedBytes: 612 * GB,
    freeBytes: 388 * GB,
    health: 'healthy',
    healthLabel: 'Healthy',
    temperatureC: 34,
    powerOnHours: 7120,
    wearPercent: 11,
    tbwUsed: 41.2,
    tbwRated: 500,
    readSpeedMBs: 162,
    writeSpeedMBs: 148,
    lastScan: 'Yesterday, 20:40',
    categories: [
      { name: 'Media', bytes: 294 * GB, colorVar: 'var(--series-1)' },
      { name: 'Backups', bytes: 186 * GB, colorVar: 'var(--series-2)' },
      { name: 'Projects', bytes: 98 * GB, colorVar: 'var(--series-3)' },
      { name: 'Other', bytes: 34 * GB, colorVar: 'var(--series-4)' },
    ],
    topFolders: [
      { id: 'd-vid', name: 'Raw Footage', path: 'D:\\Raw Footage', sizeBytes: 241 * GB, itemCount: 1940, percentOfParent: 39, modified: '2026-12-16', growth30d: [210, 214, 218, 222, 228, 232, 236, 241] },
      { id: 'd-bkp', name: 'Backups', path: 'D:\\Backups', sizeBytes: 186 * GB, itemCount: 42810, percentOfParent: 30, modified: '2026-12-14', growth30d: [170, 174, 175, 178, 180, 183, 184, 186] },
      { id: 'd-arc', name: 'Client Archives', path: 'D:\\Client Archives', sizeBytes: 118 * GB, itemCount: 84120, percentOfParent: 19, modified: '2026-11-28', growth30d: [115, 115, 116, 116, 117, 117, 118, 118] },
    ],
    scanHistory: [
      { date: '2026-12-17 20:40', durationSec: 54, files: 198420, usedBytes: 612 * GB },
      { date: '2026-12-01 19:15', durationSec: 51, files: 194120, usedBytes: 598 * GB },
    ],
    smartAttributes: [
      { id: '05', name: 'Reallocated Sectors', current: 100, worst: 100, threshold: 10, raw: '0', status: 'healthy' },
      { id: '09', name: 'Power-On Hours', current: 92, worst: 92, threshold: 0, raw: '7,120 h', status: 'healthy' },
      { id: 'C2', name: 'Temperature', current: 34, worst: 44, threshold: 60, raw: '34 °C', status: 'healthy' },
      { id: 'C5', name: 'Current Pending Sector', current: 100, worst: 100, threshold: 0, raw: '0', status: 'healthy' },
    ],
  },
  {
    id: 'e',
    letter: 'E:',
    label: 'SanDisk USB',
    type: 'Removable',
    bus: 'USB 3.2 Gen 1',
    fileSystem: 'exFAT',
    totalBytes: 64 * GB,
    usedBytes: 22 * GB,
    freeBytes: 42 * GB,
    health: 'healthy',
    healthLabel: 'Healthy',
    temperatureC: 31,
    powerOnHours: 148,
    wearPercent: 2,
    tbwUsed: 0.4,
    tbwRated: 32,
    readSpeedMBs: 118,
    writeSpeedMBs: 42,
    lastScan: '3 days ago',
    categories: [
      { name: 'Installers', bytes: 11.4 * GB, colorVar: 'var(--series-1)' },
      { name: 'Documents', bytes: 6.2 * GB, colorVar: 'var(--series-2)' },
      { name: 'Media', bytes: 4.4 * GB, colorVar: 'var(--series-3)' },
    ],
    topFolders: [
      { id: 'e-iso', name: 'ISOs', path: 'E:\\ISOs', sizeBytes: 11.4 * GB, itemCount: 4, percentOfParent: 52, modified: '2026-12-08', growth30d: [8, 8, 11.4, 11.4, 11.4, 11.4, 11.4, 11.4] },
      { id: 'e-doc', name: 'Field Notes', path: 'E:\\Field Notes', sizeBytes: 6.2 * GB, itemCount: 620, percentOfParent: 28, modified: '2026-12-12', growth30d: [4.8, 5, 5.2, 5.6, 5.8, 6.0, 6.1, 6.2] },
    ],
    scanHistory: [
      { date: '2026-12-15 11:02', durationSec: 5, files: 1842, usedBytes: 22 * GB },
    ],
    smartAttributes: [
      { id: '01', name: 'Flash Health', current: 98, worst: 98, threshold: 10, raw: '98%', status: 'healthy' },
      { id: '02', name: 'Controller Status', current: 100, worst: 100, threshold: 0, raw: 'OK', status: 'healthy' },
    ],
  },
];

export const mockStorage30Days: StorageDayPoint[] = Array.from({ length: 30 }, (_, i) => {
  const day = i + 1;
  const dateLabel = i < 12 ? `Nov ${19 + i}` : `Dec ${i - 11}`;
  const appsGB = Number((57 + i * 0.24 + Math.sin(i * 0.5) * 0.8).toFixed(1));
  const mediaGB = Number((43 + i * 0.19 + (i > 18 ? 1.8 : 0)).toFixed(1));
  const systemGB = Number((49 + i * 0.12 + (i > 12 ? 0.9 : 0)).toFixed(1));
  const otherGB = Number((26 + i * 0.14 + Math.cos(i * 0.7) * 0.6).toFixed(1));
  return {
    date: `2026-${i < 12 ? '11' : '12'}-${String(day).padStart(2, '0')}`,
    label: dateLabel,
    appsGB,
    mediaGB,
    systemGB,
    otherGB,
    totalGB: Number((appsGB + mediaGB + systemGB + otherGB).toFixed(1)),
  };
});

export const mockLargestFolders: FolderSummary[] = [
  { id: 'lf-1', name: 'Downloads', path: 'C:\\Users\\alex\\Downloads', sizeBytes: 24.8 * GB, itemCount: 1412, percentOfParent: 13, modified: '2026-12-18', growth30d: [18, 19.2, 20.1, 19.8, 21.4, 22.6, 23.9, 24.8] },
  { id: 'lf-2', name: 'Videos', path: 'C:\\Users\\alex\\Videos', sizeBytes: 21.4 * GB, itemCount: 284, percentOfParent: 11, modified: '2026-12-16', growth30d: [17, 17.5, 18.2, 19, 19.5, 20.1, 21, 21.4] },
  { id: 'lf-3', name: 'AppData', path: 'C:\\Users\\alex\\AppData', sizeBytes: 19.6 * GB, itemCount: 118420, percentOfParent: 10, modified: '2026-12-18', growth30d: [16.8, 17.2, 17.9, 18.1, 18.6, 19, 19.3, 19.6] },
  { id: 'lf-4', name: 'Documents', path: 'C:\\Users\\alex\\Documents', sizeBytes: 18.4 * GB, itemCount: 44104, percentOfParent: 9, modified: '2026-12-17', growth30d: [16.1, 16.4, 16.8, 17.1, 17.4, 17.9, 18.1, 18.4] },
  { id: 'lf-5', name: 'WinSxS', path: 'C:\\Windows\\WinSxS', sizeBytes: 18.2 * GB, itemCount: 84210, percentOfParent: 9, modified: '2026-12-12', growth30d: [16.8, 17, 17.1, 17.4, 17.6, 17.8, 18, 18.2] },
];

export const mockStorageBreakdown: StorageCategoryBreakdown[] = [
  {
    id: 'apps',
    name: 'Apps',
    description: 'Installed programs, app data, and developer tool caches.',
    bytes: 54.2 * GB,
    itemCount: 96420,
    colorVar: 'var(--storage-apps)',
    locations: ['C:\\Program Files', 'C:\\ProgramData', 'C:\\Users\\alex\\AppData'],
    to: '/apps/installed',
  },
  {
    id: 'system',
    name: 'Windows & system',
    description: 'Windows binaries, servicing cache, System32, and page file.',
    bytes: 29.3 * GB,
    itemCount: 142100,
    colorVar: 'var(--storage-system)',
    locations: ['C:\\Windows', 'C:\\Windows\\WinSxS'],
    to: '/system/storage',
  },
  {
    id: 'downloads',
    name: 'Downloads',
    description: 'Installers, archives, and loose files fetched from browsers.',
    bytes: 24.8 * GB,
    itemCount: 1412,
    colorVar: 'var(--series-1)',
    locations: ['C:\\Users\\alex\\Downloads'],
    to: '/files/explorer',
  },
  {
    id: 'projects',
    name: 'Projects & other',
    description: 'Source trees, build output, and remaining uncategorised files.',
    bytes: 21.6 * GB,
    itemCount: 98330,
    colorVar: 'var(--series-2)',
    locations: ['C:\\Projects', 'C:\\Users\\alex\\Documents\\Archive'],
    to: '/storage/analyzer',
  },
  {
    id: 'videos',
    name: 'Videos',
    description: 'Screen recordings, exported edits, and large media captures.',
    bytes: 21.4 * GB,
    itemCount: 284,
    colorVar: 'var(--storage-media)',
    locations: ['C:\\Users\\alex\\Videos'],
    to: '/storage/analyzer',
  },
  {
    id: 'documents',
    name: 'Documents',
    description: 'Office files, PDFs, invoices, and design exports.',
    bytes: 18.4 * GB,
    itemCount: 44104,
    colorVar: 'var(--storage-other)',
    locations: ['C:\\Users\\alex\\Documents'],
    to: '/storage/analyzer',
  },
  {
    id: 'temp',
    name: 'Temporary files',
    description: 'Windows temp, update cache, browser cache, and shader caches.',
    bytes: 9.9 * GB,
    itemCount: 26006,
    colorVar: 'var(--series-3)',
    locations: ['C:\\Windows\\Temp', 'C:\\Users\\alex\\AppData\\Local\\Temp'],
    to: '/storage/cleanup/junk',
    reclaimable: true,
  },
  {
    id: 'pictures',
    name: 'Pictures',
    description: 'Photos, screenshots, and design image assets.',
    bytes: 8.6 * GB,
    itemCount: 4180,
    colorVar: 'var(--series-good)',
    locations: ['C:\\Users\\alex\\Pictures'],
    to: '/storage/analyzer',
  },
  {
    id: 'recycle',
    name: 'Recycle Bin',
    description: 'Deleted files still recoverable until the bin is emptied.',
    bytes: 7.8 * GB,
    itemCount: 4,
    colorVar: 'var(--status-crit)',
    locations: ['C:\\$Recycle.Bin'],
    to: '/storage/cleanup/recycle',
    reclaimable: true,
  },
];

export const mockJunkCategories: JunkCategory[] = [
  {
    id: 'win-temp',
    name: 'Windows temporary files',
    description: 'Installer leftovers, crash dumps, and stale %TEMP% artifacts no longer locked by active processes.',
    sizeBytes: 3.4 * GB,
    fileCount: 4820,
    risk: 'Safe',
    selected: true,
    files: [
      { id: 'j1', path: 'C:\\Users\\alex\\AppData\\Local\\Temp\\setup_19482.tmp', sizeBytes: 412 * MB, modified: '2026-11-28' },
      { id: 'j2', path: 'C:\\Windows\\Temp\\WER_dump_8812.dmp', sizeBytes: 684 * MB, modified: '2026-12-03' },
      { id: 'j3', path: 'C:\\Users\\alex\\AppData\\Local\\Temp\\aria-debug.log', sizeBytes: 148 * MB, modified: '2026-12-11' },
      { id: 'j4', path: 'C:\\Users\\alex\\AppData\\Local\\Temp\\edge_cache_bundle.tmp', sizeBytes: 512 * MB, modified: '2026-12-14' },
    ],
  },
  {
    id: 'win-update',
    name: 'Windows Update cache',
    description: 'Previously downloaded patch payloads under SoftwareDistribution\\Download that have finished installing.',
    sizeBytes: 2.8 * GB,
    fileCount: 1940,
    risk: 'Safe',
    selected: true,
    files: [
      { id: 'j5', path: 'C:\\Windows\\SoftwareDistribution\\Download\\24H2_KB5049.cab', sizeBytes: 1.4 * GB, modified: '2026-12-02' },
      { id: 'j6', path: 'C:\\Windows\\SoftwareDistribution\\Download\\dotnet_8_patch.msu', sizeBytes: 620 * MB, modified: '2026-12-09' },
    ],
  },
  {
    id: 'browser-cache',
    name: 'Browser caches',
    description: 'Cached images, scripts, and media shards from Edge, Chrome, and Brave. Does not touch logins or history.',
    sizeBytes: 1.9 * GB,
    fileCount: 18420,
    risk: 'Safe',
    selected: true,
    files: [
      { id: 'j7', path: 'C:\\Users\\alex\\AppData\\Local\\BraveSoftware\\Cache\\data_3', sizeBytes: 420 * MB, modified: '2026-12-18' },
      { id: 'j8', path: 'C:\\Users\\alex\\AppData\\Local\\Microsoft\\Edge\\Cache\\f_00192', sizeBytes: 290 * MB, modified: '2026-12-18' },
    ],
  },
  {
    id: 'shader-cache',
    name: 'GPU shader cache',
    description: 'DirectX and Vulkan precompiled shaders. Safe to remove; games rebuild them briefly on next launch.',
    sizeBytes: 1.2 * GB,
    fileCount: 642,
    risk: 'Review',
    selected: false,
    files: [
      { id: 'j9', path: 'C:\\Users\\alex\\AppData\\Local\\D3DSCache\\nvidia_pipeline.bin', sizeBytes: 780 * MB, modified: '2026-12-10' },
    ],
  },
  {
    id: 'thumb-cache',
    name: 'Thumbnails & icon cache',
    description: 'Explorer thumbnail databases regenerated automatically as folders are opened.',
    sizeBytes: 640 * MB,
    fileCount: 184,
    risk: 'Safe',
    selected: true,
    files: [
      { id: 'j10', path: 'C:\\Users\\alex\\AppData\\Local\\Microsoft\\Windows\\Explorer\\thumbcache_1280.db', sizeBytes: 340 * MB, modified: '2026-12-17' },
    ],
  },
];

export const mockDuplicateGroups: DuplicateGroup[] = [
  {
    id: 'dup-1',
    name: 'product_launch_master.mp4',
    ext: 'mp4',
    type: 'Video',
    sizeBytes: 1.4 * GB,
    wastedBytes: 1.4 * GB,
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    copies: [
      { id: 'c1', path: 'C:\\Users\\alex\\Videos\\product_launch_master.mp4', modified: '2026-11-18', drive: 'C:', keep: true },
      { id: 'c2', path: 'C:\\Users\\alex\\Downloads\\product_launch_master (1).mp4', modified: '2026-11-22', drive: 'C:', keep: false },
    ],
  },
  {
    id: 'dup-2',
    name: 'studio_hero_4k.png',
    ext: 'png',
    type: 'Image',
    sizeBytes: 28 * MB,
    wastedBytes: 56 * MB,
    sha256: '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
    copies: [
      { id: 'c3', path: 'C:\\Users\\alex\\Documents\\Design\\studio_hero_4k.png', modified: '2026-10-02', drive: 'C:', keep: true },
      { id: 'c4', path: 'C:\\Users\\alex\\Downloads\\studio_hero_4k.png', modified: '2026-10-04', drive: 'C:', keep: false },
      { id: 'c5', path: 'D:\\Backups\\studio_hero_4k.png', modified: '2026-10-05', drive: 'D:', keep: false },
    ],
  },
  {
    id: 'dup-3',
    name: 'q4_financial_pack.zip',
    ext: 'zip',
    type: 'Archive',
    sizeBytes: 420 * MB,
    wastedBytes: 420 * MB,
    sha256: 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3',
    copies: [
      { id: 'c6', path: 'C:\\Users\\alex\\Documents\\Finance\\q4_financial_pack.zip', modified: '2026-12-01', drive: 'C:', keep: true },
      { id: 'c7', path: 'C:\\Users\\alex\\Downloads\\q4_financial_pack.zip', modified: '2026-12-01', drive: 'C:', keep: false },
    ],
  },
  {
    id: 'dup-4',
    name: 'brand_guidelines_v3.pdf',
    ext: 'pdf',
    type: 'Document',
    sizeBytes: 64 * MB,
    wastedBytes: 128 * MB,
    sha256: '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    copies: [
      { id: 'c8', path: 'C:\\Users\\alex\\Documents\\Brand\\brand_guidelines_v3.pdf', modified: '2026-09-14', drive: 'C:', keep: true },
      { id: 'c9', path: 'C:\\Users\\alex\\Downloads\\brand_guidelines_v3_copy.pdf', modified: '2026-11-08', drive: 'C:', keep: false },
      { id: 'c10', path: 'E:\\Field Notes\\brand_guidelines_v3.pdf', modified: '2026-11-12', drive: 'E:', keep: false },
    ],
  },
];

export const mockDevCaches: DevCacheProject[] = [
  { id: 'dc-1', name: 'diskpilot-desktop', path: 'C:\\Projects\\diskpilot-desktop\\target', kind: 'target', sizeBytes: 3.8 * GB, lastModified: '2026-12-17' },
  { id: 'dc-2', name: 'web-studio', path: 'C:\\Projects\\web-studio\\node_modules', kind: 'node_modules', sizeBytes: 1.4 * GB, lastModified: '2026-11-29' },
  { id: 'dc-3', name: 'analytics-notebook', path: 'C:\\Projects\\analytics\\.venv', kind: 'venv', sizeBytes: 980 * MB, lastModified: '2026-10-18' },
  { id: 'dc-4', name: 'Docker build cache', path: 'C:\\ProgramData\\DockerDesktop\\buildkit', kind: 'docker', sizeBytes: 4.6 * GB, lastModified: '2026-12-16' },
  { id: 'dc-5', name: 'mobile-companion', path: 'C:\\Projects\\mobile\\.gradle', kind: 'gradle', sizeBytes: 860 * MB, lastModified: '2026-11-04' },
];

export const mockRecycleItems: RecycleItem[] = [
  { id: 'rb-1', name: 'ubuntu-24.04-desktop.iso', originalPath: 'C:\\Users\\alex\\Downloads\\ubuntu-24.04-desktop.iso', deletedAt: 'Today, 08:20', sizeBytes: 4.9 * GB, type: 'Disk Image' },
  { id: 'rb-2', name: 'recording_draft_04.mkv', originalPath: 'C:\\Users\\alex\\Videos\\recording_draft_04.mkv', deletedAt: 'Yesterday', sizeBytes: 1.8 * GB, type: 'Video' },
  { id: 'rb-3', name: 'old_export_assets.zip', originalPath: 'C:\\Users\\alex\\Documents\\old_export_assets.zip', deletedAt: '2026-12-14', sizeBytes: 740 * MB, type: 'Archive' },
  { id: 'rb-4', name: 'meeting_notes_raw.wav', originalPath: 'C:\\Users\\alex\\Downloads\\meeting_notes_raw.wav', deletedAt: '2026-12-11', sizeBytes: 312 * MB, type: 'Audio' },
];

// Deterministic 5,000-row generator for virtualized Top Files analyzer table
let cached5k: AnalyzedFileRow[] | null = null;
export function getMock5000Files(): AnalyzedFileRow[] {
  if (cached5k) return cached5k;
  const types: AnalyzedFileRow['type'][] = ['Video', 'Archive', 'Installer', 'Document', 'Image', 'Code', 'Audio', 'System'];
  const exts: Record<AnalyzedFileRow['type'], string[]> = {
    Video: ['mp4', 'mkv', 'mov'],
    Archive: ['zip', '7z', 'tar.gz'],
    Installer: ['exe', 'msi', 'iso'],
    Document: ['pdf', 'docx', 'pptx'],
    Image: ['png', 'psd', 'raw'],
    Code: ['ts', 'rs', 'wasm'],
    Audio: ['wav', 'flac', 'mp3'],
    System: ['sys', 'dll', 'bin'],
  };
  const folders = [
    'C:\\Users\\alex\\Downloads',
    'C:\\Users\\alex\\Videos',
    'C:\\Users\\alex\\Documents\\Work',
    'C:\\Projects\\diskpilot-desktop',
    'C:\\Users\\alex\\AppData\\Local',
    'C:\\ProgramData\\Cache',
  ];
  const stems = ['capture', 'backup', 'dataset', 'render', 'bundle', 'release', 'snapshot', 'archive', 'export', 'trace'];

  cached5k = Array.from({ length: 5000 }, (_, i) => {
    const type = types[i % types.length];
    const extList = exts[type];
    const ext = extList[i % extList.length];
    const stem = stems[(i * 7) % stems.length];
    const folder = folders[(i * 3) % folders.length];
    const name = `${stem}_${String(i + 1).padStart(4, '0')}.${ext}`;
    const sizeMB = i < 12 ? 4200 - i * 240 : Math.max(1, Math.round(900 / Math.sqrt(i + 2) + ((i * 19) % 42)));
    const daysAgo = (i * 13) % 420;
    const modDate = new Date(Date.UTC(2026, 11, 18 - daysAgo)).toISOString().slice(0, 10);
    return {
      id: `af_${i}`,
      name,
      path: `${folder}\\${name}`,
      ext,
      type,
      sizeBytes: sizeMB * MB,
      modified: modDate,
      modifiedDaysAgo: daysAgo,
      sha256: `${(i * 2654435761 >>> 0).toString(16).padStart(8, '0')}98fc1c149afbf4c8996fb924`,
      lockedBy: i === 2 ? 'vlc.exe (PID 8144)' : i === 5 ? 'explorer.exe (PID 4112)' : undefined,
    };
  });
  return cached5k;
}

export const mockStorageForecast: StorageForecastPoint[] = [
  { label: 'Nov 1', actual: 162 },
  { label: 'Nov 15', actual: 171 },
  { label: 'Dec 1', actual: 184 },
  { label: 'Dec 18', actual: 196, projected: 196 },
  { label: 'Jan 1', projected: 208 },
  { label: 'Jan 15', projected: 221 },
  { label: 'Feb 5', projected: 237 },
];

export const mockStorageForecastMeta: StorageForecastMeta = {
  weeksRemaining: 7,
  projectedFullDate: 'Feb 5, 2027',
  dailyGrowthGB: 0.82,
  scenarioExtraWeeks: 4,
  reclaimableTargetGB: 18.4,
  driveId: 'c',
};

export const mockDriveWipeConfigs: DriveWipeConfig[] = [
  { id: 'c', path: 'C:\\', label: 'Windows', minutesPerPass: 4 },
  { id: 'd', path: 'D:\\', label: 'Projects & Archive', minutesPerPass: 18 },
  { id: 'e', path: 'E:\\', label: 'SanDisk USB', minutesPerPass: 6 },
];

export const mockCleanupOverview = {
  reclaimableBytes: 18.4 * GB,
  candidateFiles: 41842,
  safeQuickCleanBytes: 9.3 * GB,
  safeQuickCleanFiles: 25364,
  oldUnusedBytes: 8.1 * GB,
  largeFilesCount: 14,
  freeDeltaWeekGB: -6.2,
  reclaimDeltaGB: 3.1,
  dailyGrowthShortGB: 0.8,
  segments: [
    { label: 'Junk', value: 9.9 * GB, color: 'var(--series-1)' },
    { label: 'Dev caches', value: 4.8 * GB, color: 'var(--series-2)' },
    { label: 'Duplicates', value: 2.0 * GB, color: 'var(--series-3)' },
    { label: 'Recycle Bin', value: 1.7 * GB, color: 'var(--series-4)' },
  ],
};
