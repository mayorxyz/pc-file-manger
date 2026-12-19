import type {
  ArrangeBatch,
  ArrangePreviewItem,
  ArrangeRule,
  FileEntry,
  FileTag,
  PhoneDevice,
  SavedSearch,
  SmartCollection,
  TransferJob,
} from '../types';
import { GB, MB } from '../lib/format';

export const mockFileEntries: FileEntry[] = [
  { id: 'f-docs', name: 'Documents', path: 'C:\\Users\\alex\\Documents', parentPath: 'C:\\Users\\alex', isDir: true, ext: '', type: 'Folder', sizeBytes: 18.4 * GB, modified: '2026-12-17', tags: ['Work'] },
  { id: 'f-down', name: 'Downloads', path: 'C:\\Users\\alex\\Downloads', parentPath: 'C:\\Users\\alex', isDir: true, ext: '', type: 'Folder', sizeBytes: 24.8 * GB, modified: '2026-12-18', tags: [] },
  { id: 'f-vid', name: 'Videos', path: 'C:\\Users\\alex\\Videos', parentPath: 'C:\\Users\\alex', isDir: true, ext: '', type: 'Folder', sizeBytes: 21.4 * GB, modified: '2026-12-16', tags: ['Media'] },
  { id: 'f-proj', name: 'Projects', path: 'C:\\Users\\alex\\Projects', parentPath: 'C:\\Users\\alex', isDir: true, ext: '', type: 'Folder', sizeBytes: 19.2 * GB, modified: '2026-12-18', tags: ['Dev'] },
  {
    id: 'f-1',
    name: 'release_notes_v2.md',
    path: 'C:\\Users\\alex\\Documents\\release_notes_v2.md',
    parentPath: 'C:\\Users\\alex\\Documents',
    isDir: false,
    ext: 'md',
    type: 'Markdown',
    sizeBytes: 42 * 1024,
    modified: '2026-12-18',
    tags: ['Work'],
    sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    previewText: '# DiskPilot 2.0 Notes\n\n- Improved NVMe scan throughput by 34%\n- Added safe Recycle Bin confirmation sheet\n- Refined per-app updater watch daemon\n- Reduced idle memory footprint under 42 MB',
  },
  {
    id: 'f-2',
    name: 'q4_invoice_summary.pdf',
    path: 'C:\\Users\\alex\\Downloads\\q4_invoice_summary.pdf',
    parentPath: 'C:\\Users\\alex\\Downloads',
    isDir: false,
    ext: 'pdf',
    type: 'PDF Document',
    sizeBytes: 3.8 * MB,
    modified: '2026-12-17',
    tags: ['Finance'],
    sha256: 'e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683',
  },
  {
    id: 'f-3',
    name: 'windows_11_24h2.iso',
    path: 'C:\\Users\\alex\\Downloads\\windows_11_24h2.iso',
    parentPath: 'C:\\Users\\alex\\Downloads',
    isDir: false,
    ext: 'iso',
    type: 'Disk Image',
    sizeBytes: 5.4 * GB,
    modified: '2026-12-10',
    tags: ['Installers'],
    lockedBy: 'None',
    sha256: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451',
  },
  {
    id: 'f-4',
    name: 'workspace_hero.png',
    path: 'C:\\Users\\alex\\Downloads\\workspace_hero.png',
    parentPath: 'C:\\Users\\alex\\Downloads',
    isDir: false,
    ext: 'png',
    type: 'PNG Image',
    sizeBytes: 6.4 * MB,
    modified: '2026-12-16',
    tags: ['Media'],
    sha256: '2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',
  },
  {
    id: 'f-5',
    name: 'backup_config.json',
    path: 'C:\\Users\\alex\\Documents\\backup_config.json',
    parentPath: 'C:\\Users\\alex\\Documents',
    isDir: false,
    ext: 'json',
    type: 'JSON Config',
    sizeBytes: 12 * 1024,
    modified: '2026-12-15',
    tags: ['Dev'],
    sha256: '19581e27de7ced00ff1ce50b2047e7a567c76b1cbaebabe5ef03f7c3017bb5b7',
    previewText: '{\n  "targetDrive": "D:\\\\Backups",\n  "retentionDays": 30,\n  "verifyChecksums": true,\n  "exclude": ["node_modules", "target", ".venv"]\n}',
  },
  {
    id: 'f-6',
    name: 'product_demo_final.mp4',
    path: 'C:\\Users\\alex\\Videos\\product_demo_final.mp4',
    parentPath: 'C:\\Users\\alex\\Videos',
    isDir: false,
    ext: 'mp4',
    type: 'MP4 Video',
    sizeBytes: 1.8 * GB,
    modified: '2026-12-14',
    tags: ['Media', 'Work'],
    lockedBy: 'vlc.exe (PID 8144)',
    sha256: '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce',
  },
];

export const mockSavedSearches: SavedSearch[] = [
  { id: 'ss-1', name: 'Videos over 500 MB', query: 'ext:mp4 OR ext:mkv', scope: 'C:\\Users\\alex', typeFilter: 'Video', matchCount: 28 },
  { id: 'ss-2', name: 'Old installers', query: 'ext:exe OR ext:msi OR ext:iso', scope: 'Downloads', typeFilter: 'Installer', matchCount: 19 },
  { id: 'ss-3', name: 'Invoices 2026', query: 'invoice 2026', scope: 'Documents', typeFilter: 'Document', matchCount: 14 },
  { id: 'ss-4', name: 'Modified this week', query: 'age:<7d', scope: 'All drives', typeFilter: 'Any', matchCount: 342 },
];

export const mockTags: FileTag[] = [
  { id: 'tag-1', name: 'Work', color: '#141414', count: 148 },
  { id: 'tag-2', name: 'Finance', color: '#1F7A4D', count: 42 },
  { id: 'tag-3', name: 'Media', color: '#A36312', count: 214 },
  { id: 'tag-4', name: 'Dev', color: '#6B6B66', count: 312 },
  { id: 'tag-5', name: 'Installers', color: '#B33A3A', count: 19 },
];

export const mockCollections: SmartCollection[] = [
  { id: 'col-1', name: 'Unopened downloads', ruleSummary: 'In Downloads · Age > 60 days · Size > 50 MB', count: 34, sizeBytes: 11.2 * GB, updatedAt: 'Today, 09:00' },
  { id: 'col-2', name: 'Tax & receipts', ruleSummary: 'Tagged Finance · PDF or CSV · Year 2026', count: 42, sizeBytes: 184 * MB, updatedAt: 'Yesterday' },
  { id: 'col-3', name: 'Raw camera exports', ruleSummary: 'Extension RAW / DNG / MOV · Size > 20 MB', count: 186, sizeBytes: 38.6 * GB, updatedAt: '2 days ago' },
  { id: 'col-4', name: 'Project archives', ruleSummary: 'Extension ZIP / 7Z · Path contains Projects', count: 18, sizeBytes: 6.4 * GB, updatedAt: '2026-12-10' },
];

export const mockArrangeRules: ArrangeRule[] = [
  {
    id: 'ar-1',
    name: 'Sort PDFs by year',
    enabled: true,
    lastRun: 'Today, 08:00',
    filesMoved: 142,
    sourceFolder: 'C:\\Users\\alex\\Downloads',
    conditions: [
      { id: 'cond-1', field: 'extension', operator: 'is', value: 'pdf' },
      { id: 'cond-2', field: 'ageDays', operator: 'gt', value: '3' },
    ],
    destinationTemplate: 'C:\\Users\\alex\\Documents\\PDFs\\{year}',
    conflictPolicy: 'rename',
  },
  {
    id: 'ar-2',
    name: 'Move installers to archive',
    enabled: true,
    lastRun: 'Yesterday, 22:00',
    filesMoved: 38,
    sourceFolder: 'C:\\Users\\alex\\Downloads',
    conditions: [
      { id: 'cond-3', field: 'extension', operator: 'is', value: 'exe,msi,iso' },
    ],
    destinationTemplate: 'D:\\Installers\\{year}\\{ext}',
    conflictPolicy: 'skip',
  },
  {
    id: 'ar-3',
    name: 'Group screenshots monthly',
    enabled: true,
    lastRun: '2026-12-16',
    filesMoved: 284,
    sourceFolder: 'C:\\Users\\alex\\Pictures',
    conditions: [
      { id: 'cond-4', field: 'name', operator: 'contains', value: 'Screenshot' },
    ],
    destinationTemplate: 'C:\\Users\\alex\\Pictures\\Screenshots\\{year}-{month}',
    conflictPolicy: 'rename',
  },
  {
    id: 'ar-4',
    name: 'Archive large media',
    enabled: false,
    lastRun: 'Never',
    filesMoved: 0,
    sourceFolder: 'C:\\Users\\alex\\Videos',
    conditions: [
      { id: 'cond-5', field: 'size', operator: 'gt', value: '1000 MB' },
    ],
    destinationTemplate: 'D:\\Raw Footage\\{year}',
    conflictPolicy: 'overwrite_older',
  },
];

export const mockArrangePreview: ArrangePreviewItem[] = [
  { id: 'ap-1', source: 'C:\\Users\\alex\\Downloads\\q4_invoice_summary.pdf', destination: 'C:\\Users\\alex\\Documents\\PDFs\\2026\\q4_invoice_summary.pdf', ruleName: 'Sort PDFs by year', conflict: false, sizeBytes: 3.8 * MB },
  { id: 'ap-2', source: 'C:\\Users\\alex\\Downloads\\windows_11_24h2.iso', destination: 'D:\\Installers\\2026\\iso\\windows_11_24h2.iso', ruleName: 'Move installers to archive', conflict: false, sizeBytes: 5.4 * GB },
  { id: 'ap-3', source: 'C:\\Users\\alex\\Downloads\\contract_signed.pdf', destination: 'C:\\Users\\alex\\Documents\\PDFs\\2026\\contract_signed.pdf', ruleName: 'Sort PDFs by year', conflict: true, sizeBytes: 1.2 * MB },
  { id: 'ap-4', source: 'C:\\Users\\alex\\Pictures\\Screenshot_20261218.png', destination: 'C:\\Users\\alex\\Pictures\\Screenshots\\2026-12\\Screenshot_20261218.png', ruleName: 'Group screenshots monthly', conflict: false, sizeBytes: 840 * 1024 },
];

export const mockArrangeHistory: ArrangeBatch[] = [
  { id: 'ab-1', runAt: 'Today, 08:00', ruleName: 'Sort PDFs by year', filesMoved: 14, totalBytes: 62 * MB, undone: false },
  { id: 'ab-2', runAt: 'Yesterday, 22:00', ruleName: 'Move installers to archive', filesMoved: 6, totalBytes: 1.9 * GB, undone: false },
  { id: 'ab-3', runAt: '2026-12-16 18:10', ruleName: 'Group screenshots monthly', filesMoved: 28, totalBytes: 42 * MB, undone: true },
];

export const mockTransferJobs: TransferJob[] = [
  {
    id: 'tr-1',
    name: 'Client_Videos_2026',
    source: 'C:\\Users\\alex\\Videos\\Client_2026',
    destination: 'D:\\Raw Footage\\Client_2026',
    totalBytes: 14.2 * GB,
    copiedBytes: 9.8 * GB,
    speedMBs: 142.4,
    etaSec: 31,
    status: 'Running',
    verifyAfterCopy: true,
    conflicts: [
      { id: 'cf-1', fileName: 'intro_cut_v2.mp4', sourceDate: '2026-12-18 09:10', destDate: '2026-12-16 14:22', resolution: 'replace' },
      { id: 'cf-2', fileName: 'audio_mix.wav', sourceDate: '2026-12-15 11:40', destDate: '2026-12-15 11:40', resolution: 'skip' },
    ],
  },
  {
    id: 'tr-2',
    name: 'Design_Kit_Backup',
    source: 'C:\\Users\\alex\\Documents\\Design',
    destination: 'E:\\Backups\\Design',
    totalBytes: 3.6 * GB,
    copiedBytes: 1.1 * GB,
    speedMBs: 0,
    etaSec: 0,
    status: 'Paused',
    verifyAfterCopy: true,
  },
  {
    id: 'tr-3',
    name: 'Tax_2026_Archive.zip',
    source: 'C:\\Users\\alex\\Documents\\Finance',
    destination: 'D:\\Backups\\Tax_2026_Archive.zip',
    totalBytes: 420 * MB,
    copiedBytes: 420 * MB,
    speedMBs: 0,
    etaSec: 0,
    status: 'Completed',
    verifyAfterCopy: true,
  },
];

export const mockPhoneDevices: PhoneDevice[] = [
  { id: 'ph-1', name: 'Pixel 9 Pro', model: 'Android 16', connectedAt: 'Today, 09:12', status: 'Connected' },
  { id: 'ph-2', name: 'iPad Air', model: 'iPadOS 19', connectedAt: 'Yesterday', status: 'Idle' },
];
