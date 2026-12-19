import type { RenamePreset, VfsLocation, VfsNode, VfsTransferJob } from '../../types/vfs';
import { GB, KB, MB } from '../../lib/format';

/** Deterministic Mulberry32 PRNG so seeded filesystem and screenshots are repeatable. */
export function createRng(seed = 20261219) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fakeHash(rng: () => number, len = 64): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < len; i++) out += hex[Math.floor(rng() * 16)];
  return out;
}

export function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx <= 0 || idx === name.length - 1) return '';
  return name.slice(idx + 1).toLowerCase();
}

export function joinWinPath(parent: string, name: string): string {
  const clean = parent.replace(/\\+$/, '');
  return `${clean}\\${name}`;
}

export function parentOfPath(p: string): string {
  const clean = p.replace(/\\+$/, '');
  const idx = clean.lastIndexOf('\\');
  if (idx <= 0) return clean;
  const candidate = clean.slice(0, idx);
  if (candidate.startsWith('\\\\') && !candidate.slice(2).includes('\\')) return clean;
  return candidate;
}

function dateOffset(daysAgo: number, hour = 10, min = 15): string {
  const base = new Date('2026-12-19T12:00:00Z').getTime();
  const d = new Date(base - daysAgo * 86400 * 1000);
  d.setUTCHours(hour % 24, min % 60, 0, 0);
  return d.toISOString().slice(0, 16).replace('T', ' ');
}

export const INITIAL_LOCATIONS: VfsLocation[] = [
  { id: 'loc-c', name: 'C:\\ Windows', path: 'C:\\Users\\Mayor', kind: 'local', status: 'Connected', freeBytes: 41 * GB, totalBytes: 237 * GB },
  { id: 'loc-d', name: 'D:\\ Backup', path: 'D:\\Backup', kind: 'local', status: 'Connected', freeBytes: 312 * GB, totalBytes: 1000 * GB },
  { id: 'loc-e', name: 'E:\\ USB Drive', path: 'E:\\', kind: 'usb', status: 'Connected', freeBytes: 46 * GB, totalBytes: 64 * GB, removable: true, ejected: false },
  { id: 'loc-nas', name: '\\\\NAS\\media', path: '\\\\NAS\\media', kind: 'network', protocol: 'SMB', host: 'nas.local', status: 'Connected', freeBytes: 4200 * GB, totalBytes: 8000 * GB },
  { id: 'loc-homepc', name: '\\\\HOME-PC\\Shared', path: '\\\\HOME-PC\\Shared', kind: 'network', protocol: 'SMB', host: 'home-pc.local', status: 'Offline', freeBytes: 180 * GB, totalBytes: 512 * GB },
  { id: 'loc-gdrive', name: 'Google Drive', path: 'Google Drive', kind: 'cloud', status: 'Connected', freeBytes: 64 * GB, totalBytes: 100 * GB },
  { id: 'loc-onedrive', name: 'OneDrive', path: 'OneDrive', kind: 'cloud', status: 'Connected', freeBytes: 710 * GB, totalBytes: 1024 * GB },
  { id: 'loc-dropbox', name: 'Dropbox', path: 'Dropbox', kind: 'cloud', status: 'Connected', freeBytes: 1.2 * GB, totalBytes: 2 * GB },
];

export const INITIAL_RENAME_PRESETS: RenamePreset[] = [
  {
    id: 'rp-1',
    name: 'Screenshots to date',
    mode: 'date',
    config: { format: 'YYYY-MM-DD_HHmm', prefix: 'shot_' },
  },
  {
    id: 'rp-2',
    name: 'Remove spaces',
    mode: 'remove',
    config: { spaces: true, brackets: false, digits: false, replacement: '_' },
  },
  {
    id: 'rp-3',
    name: 'Photos numbered',
    mode: 'template',
    config: { template: 'photo_{n}_{date}.{ext}', start: 1, step: 1, padding: 3 },
  },
];

export const INITIAL_TRANSFERS: VfsTransferJob[] = [
  {
    id: 'tr-1',
    name: 'Client_Videos_2026',
    operation: 'copy',
    source: 'C:\\Users\\Mayor\\Videos\\Client_2026',
    destination: 'D:\\Backup\\Client_2026',
    totalBytes: 1.8 * GB,
    copiedBytes: 1.15 * GB,
    filesTotal: 14,
    filesDone: 9,
    currentFile: 'product_demo_final.mp4',
    speedMBs: 142.4,
    etaSec: 5,
    status: 'Running',
    verifyAfterCopy: true,
    conflicts: [
      {
        id: 'cf-1',
        name: 'intro_cut_v2.mp4',
        sourcePath: 'C:\\Users\\Mayor\\Videos\\intro_cut_v2.mp4',
        destPath: 'D:\\Backup\\Videos\\intro_cut_v2.mp4',
        sourceSize: 842 * MB,
        destSize: 798 * MB,
        sourceModified: '2026-12-18 14:20',
        destModified: '2026-12-16 09:42',
        resolution: 'replace',
      },
      {
        id: 'cf-2',
        name: 'notes.md',
        sourcePath: 'C:\\Users\\Mayor\\Documents\\notes.md',
        destPath: 'D:\\Backup\\Documents\\notes.md',
        sourceSize: 4 * KB,
        destSize: 3.2 * KB,
        sourceModified: '2026-12-19 08:10',
        destModified: '2026-12-12 17:05',
        sourcePreview: '# Release Notes\n- Added VFS undo stack\n- Updated archive reader',
        destPreview: '# Release Notes\n- Initial draft',
        resolution: 'keep_both',
      },
    ],
  },
  {
    id: 'tr-2',
    name: 'USB_Field_Sync',
    operation: 'move',
    source: 'C:\\Users\\Mayor\\Documents\\Finance',
    destination: 'E:\\Finance_Sync',
    totalBytes: 420 * MB,
    copiedBytes: 186 * MB,
    filesTotal: 18,
    filesDone: 8,
    currentFile: 'invoice_q4_2026.pdf',
    speedMBs: 0,
    etaSec: 0,
    status: 'Failed',
    errorMessage: 'Failed: device disconnected',
    verifyAfterCopy: true,
  },
  {
    id: 'tr-3',
    name: 'Design_Kit_Backup',
    operation: 'copy',
    source: 'C:\\Users\\Mayor\\Documents\\Design',
    destination: 'D:\\Backup\\Design',
    totalBytes: 3.6 * GB,
    copiedBytes: 1.1 * GB,
    filesTotal: 42,
    filesDone: 13,
    currentFile: 'brand_guidelines.pdf',
    speedMBs: 0,
    etaSec: 0,
    status: 'Paused',
    verifyAfterCopy: true,
  },
  {
    id: 'tr-4',
    name: 'Tax_2026_Archive.zip',
    operation: 'compress',
    source: 'C:\\Users\\Mayor\\Documents\\Finance',
    destination: 'D:\\Backup\\Tax_2026_Archive.zip',
    totalBytes: 240 * MB,
    copiedBytes: 240 * MB,
    filesTotal: 22,
    filesDone: 22,
    currentFile: 'Completed',
    speedMBs: 0,
    etaSec: 0,
    status: 'Completed',
    ratio: 0.42,
    verifyAfterCopy: true,
  },
];

export function buildSeedNodes(): VfsNode[] {
  const rng = createRng(20261219);
  const nodes: VfsNode[] = [];
  let seq = 1;
  const nextId = (prefix = 'n') => `${prefix}-${seq++}`;

  const addFolder = (
    path: string,
    opts?: Partial<VfsNode>,
  ): VfsNode => {
    const clean = path.replace(/\\+$/, '');
    const name = clean.includes('\\') ? clean.slice(clean.lastIndexOf('\\') + 1) : clean;
    const parentPath = parentOfPath(clean);
    const created = dateOffset(Math.floor(rng() * 180) + 20, Math.floor(rng() * 24));
    const modified = dateOffset(Math.floor(rng() * 20), Math.floor(rng() * 24));
    const node: VfsNode = {
      id: nextId('dir'),
      name: opts?.name ?? name,
      path: clean,
      parentPath,
      kind: 'folder',
      ext: '',
      size: opts?.size ?? 0,
      created,
      modified,
      accessed: dateOffset(Math.floor(rng() * 4), 10),
      attrs: { hidden: false, readOnly: false, system: false, ...(opts?.attrs ?? {}) },
      tags: opts?.tags ?? [],
      cloudStatus: opts?.cloudStatus,
    };
    nodes.push(node);
    return node;
  };

  const addFile = (
    parentPath: string,
    name: string,
    size: number,
    opts?: Partial<VfsNode>,
  ): VfsNode => {
    const path = joinWinPath(parentPath, name);
    const ext = opts?.ext ?? getExt(name);
    const days = Math.floor(rng() * 90);
    const modified = opts?.modified ?? dateOffset(days, Math.floor(rng() * 24), Math.floor(rng() * 60));
    const node: VfsNode = {
      id: nextId('f'),
      name,
      path,
      parentPath,
      kind: opts?.kind ?? 'file',
      ext,
      size: Math.round(size),
      compressedSize: opts?.compressedSize,
      created: opts?.created ?? dateOffset(days + 12, 9),
      modified,
      accessed: dateOffset(Math.floor(rng() * 5), 11),
      attrs: { hidden: false, readOnly: false, system: false, ...(opts?.attrs ?? {}) },
      tags: opts?.tags ?? [],
      hash: opts?.hash ?? fakeHash(rng, 64),
      content: opts?.content,
      lockedBy: opts?.lockedBy,
      encrypted: opts?.encrypted,
      corrupt: opts?.corrupt,
      targetPath: opts?.targetPath,
      linkType: opts?.linkType,
      cloudStatus: opts?.cloudStatus,
      archiveEntriesCount: opts?.archiveEntriesCount,
    };
    nodes.push(node);
    return node;
  };

  /* Root user folders */
  const HOME = 'C:\\Users\\Mayor';
  ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Videos', 'Music', 'Projects'].forEach((folder) => {
    addFolder(`${HOME}\\${folder}`, {
      tags: folder === 'Projects' ? ['Dev'] : folder === 'Pictures' || folder === 'Videos' ? ['Media'] : folder === 'Documents' ? ['Work'] : [],
    });
  });

  // Hidden/system samples inside HOME
  addFile(HOME, 'desktop.ini', 284, { attrs: { hidden: true, readOnly: false, system: true }, content: '[.ShellClassInfo]\nLocalizedResourceName=@%SystemRoot%\\system32\\shell32.dll,-21799' });
  addFile(HOME, '.gitconfig', 412, { attrs: { hidden: true, readOnly: false, system: false }, content: '[user]\n  name = Mayor\n  email = mayor@diskpilot.local\n[core]\n  editor = code --wait' });

  /* Desktop */
  const DESKTOP = `${HOME}\\Desktop`;
  addFile(DESKTOP, 'DiskPilot.lnk', 2 * KB, { kind: 'shortcut', targetPath: 'C:\\Program Files\\DiskPilot\\DiskPilot.exe' });
  addFile(DESKTOP, 'quick_notes.txt', 3.4 * KB, {
    tags: ['Work'],
    content: 'Today:\n- Audit Q4 invoices\n- Compress project archive\n- Verify D:\\Backup diff\n- Clean old installers',
  });
  addFile(DESKTOP, 'sprint_checklist.md', 6.1 * KB, {
    tags: ['Work', 'Dev'],
    content: '# Sprint 14 Checklist\n\n- [x] Explorer VFS store\n- [x] Batch rename preview\n- [ ] Test broken_backup.zip\n- [ ] Eject USB drive safely',
  });
  addFile(DESKTOP, 'demo_script.ps1', 1.8 * KB, {
    tags: ['Dev'],
    content: 'Write-Host "Checking disk health..."\nGet-Volume | Select-Object DriveLetter, SizeRemaining\nWrite-Host "Done."',
  });
  addFile(DESKTOP, 'cleanup_temp.bat', 620, {
    tags: ['Dev'],
    content: '@echo off\necho Clearing temporary preview cache...\necho Done.',
  });
  for (let i = 1; i <= 8; i++) {
    addFile(DESKTOP, `Draft_Note_${i}.txt`, (2 + rng() * 14) * KB, { content: `Draft note #${i}\nPrepared on 2026-12-${String(10 + i).padStart(2, '0')}.\n` });
  }

  /* Documents */
  const DOCS = `${HOME}\\Documents`;
  addFolder(`${DOCS}\\Invoices`, { tags: ['Finance'] });
  addFolder(`${DOCS}\\Backup`, { tags: ['Backup'] });
  addFolder(`${DOCS}\\Reports`, { tags: ['Work'] });

  addFile(DOCS, 'report.xlsx', 4.6 * MB, { tags: ['Work', 'Finance'], lockedBy: 'EXCEL.EXE (PID 6420)' });
  addFile(DOCS, 'release_notes_v2.md', 42 * KB, {
    tags: ['Work', 'Dev'],
    content: '# DiskPilot 2.0 Notes\n\n- Full virtual filesystem Explorer\n- Archive browsing (ZIP/7z/RAR/ISO)\n- Batch rename with regex & templates\n- Folder compare & file diff viewer\n- Docked PowerShell/CMD/WSL terminal',
  });
  addFile(DOCS, 'backup_config.json', 1.4 * KB, {
    tags: ['Dev', 'Backup'],
    content: JSON.stringify({ targetDrive: 'D:\\Backup', retentionDays: 30, verifyChecksums: true, exclude: ['node_modules', 'dist', '.git'] }, null, 2),
  });
  addFile(DOCS, 'inventory.csv', 8.2 * KB, {
    tags: ['Work'],
    content: 'sku,item,qty,unit_price,status\nDP-101,NVMe 1TB SSD,4,89.00,In stock\nDP-102,USB-C Hub,12,34.50,In stock\nDP-103,DDR5 32GB Kit,2,118.00,Low\nDP-104,27in 4K Display,1,429.00,Ordered',
  });
  addFile(DOCS, 'secret_keys.enc', 28 * KB, { encrypted: true, tags: ['Work'] });
  addFile(DOCS, 'quarterly_plan.pdf', 3.2 * MB, { tags: ['Work'] });
  addFile(DOCS, 'hidden_cache.dat', 120 * KB, { attrs: { hidden: true, readOnly: false, system: false } });

  // Invoices PDFs (24)
  for (let i = 1; i <= 24; i++) {
    const month = String(((i - 1) % 12) + 1).padStart(2, '0');
    addFile(`${DOCS}\\Invoices`, `invoice_2026_${month}_${String(i).padStart(2, '0')}.pdf`, (0.6 + rng() * 3.8) * MB, {
      tags: ['Finance'],
      modified: dateOffset(i * 3, 14),
    });
  }

  // Reports
  for (let i = 1; i <= 14; i++) {
    addFile(`${DOCS}\\Reports`, `status_report_w${String(i).padStart(2, '0')}.pdf`, (1.2 + rng() * 5.2) * MB, {
      tags: ['Work'],
    });
  }

  /* Downloads */
  const DOWN = `${HOME}\\Downloads`;
  addFile(DOWN, 'DockerDesktopInstaller.exe', 618 * MB, { tags: ['Installers', 'Dev'] });
  addFile(DOWN, 'VSCodeUserSetup-x64.exe', 104 * MB, { tags: ['Installers', 'Dev'] });
  addFile(DOWN, 'node-v22.14.0-x64.msi', 29.6 * MB, { tags: ['Installers', 'Dev'] });
  addFile(DOWN, '7z2409-x64.exe', 1.6 * MB, { tags: ['Installers'] });
  addFile(DOWN, 'windows_11_24h2.iso', 5.4 * GB, { kind: 'archive', tags: ['Installers'], archiveEntriesCount: 28 });
  addFile(DOWN, 'project.zip', 184 * MB, { kind: 'archive', tags: ['Dev', 'Work'], archiveEntriesCount: 48 });
  addFile(DOWN, 'photos_2026.zip', 412 * MB, { kind: 'archive', tags: ['Media'], archiveEntriesCount: 36 });
  addFile(DOWN, 'nested_bundle.7z', 96 * MB, { kind: 'archive', tags: ['Dev'], archiveEntriesCount: 24 });
  addFile(DOWN, 'secret_docs.zip', 14 * MB, { kind: 'archive', encrypted: true, tags: ['Work'], archiveEntriesCount: 20 });
  addFile(DOWN, 'broken_backup.zip', 68 * MB, { kind: 'archive', corrupt: true, tags: ['Backup'], archiveEntriesCount: 22 });
  addFile(DOWN, 'raw_assets.rar', 128 * MB, { kind: 'archive', tags: ['Media'], archiveEntriesCount: 20 });
  addFile(DOWN, 'q4_summary.pdf', 2.4 * MB, { tags: ['Finance'] });
  addFile(DOWN, 'contract_signed.pdf', 1.9 * MB, { tags: ['Work', 'Finance'] });
  addFile(DOWN, 'dataset_sample.csv', 1.4 * MB, {
    tags: ['Dev'],
    content: 'date,region,downloads,revenue\n2026-12-14,EU,1420,4820\n2026-12-15,US,2180,7190\n2026-12-16,EU,1650,5340\n2026-12-17,APAC,980,3120',
  });
  for (let i = 1; i <= 18; i++) {
    const ext = i % 3 === 0 ? 'pdf' : i % 3 === 1 ? 'zip' : 'png';
    addFile(DOWN, `download_item_${String(i).padStart(2, '0')}.${ext}`, (0.8 + rng() * 32) * MB, {
      tags: ext === 'png' ? ['Media'] : ext === 'pdf' ? ['Work'] : ['Backup'],
    });
  }

  /* Populate archive virtual contents (4+ rich archives, 20-50+ entries each, nested archive inside nested_bundle.7z) */
  const seedArchiveEntries = (archivePath: string, specs: { sub: string; name: string; size: number; ratio: number; kind?: VfsNode['kind']; content?: string }[]) => {
    const seenSubs = new Set<string>();
    specs.forEach((s) => {
      const parent = s.sub ? `${archivePath}\\${s.sub}` : archivePath;
      if (s.sub && !seenSubs.has(s.sub)) {
        seenSubs.add(s.sub);
        addFolder(parent);
      }
      addFile(parent, s.name, s.size, {
        kind: s.kind ?? 'file',
        compressedSize: Math.round(s.size * s.ratio),
        content: s.content,
        attrs: { hidden: false, readOnly: true, system: false },
      });
    });
  };

  // project.zip (48 entries)
  const projSpecs: { sub: string; name: string; size: number; ratio: number; content?: string }[] = [
    { sub: '', name: 'package.json', size: 2240, ratio: 0.31, content: '{\n  "name": "diskpilot-web",\n  "version": "2.0.0"\n}' },
    { sub: '', name: 'README.md', size: 4820, ratio: 0.36, content: '# DiskPilot Project\nArchive snapshot of source files.' },
    { sub: '', name: 'tsconfig.json', size: 920, ratio: 0.41 },
  ];
  for (let i = 1; i <= 25; i++) {
    projSpecs.push({ sub: 'src', name: `module_${String(i).padStart(2, '0')}.ts`, size: (4 + rng() * 28) * KB, ratio: 0.28 + rng() * 0.14, content: `export function module${i}(input: string) {\n  return input.trim();\n}` });
  }
  for (let i = 1; i <= 20; i++) {
    projSpecs.push({ sub: 'assets', name: `icon_${String(i).padStart(2, '0')}.png`, size: (24 + rng() * 180) * KB, ratio: 0.94 + rng() * 0.05 });
  }
  seedArchiveEntries(`${DOWN}\\project.zip`, projSpecs);

  // photos_2026.zip (36 entries)
  seedArchiveEntries(
    `${DOWN}\\photos_2026.zip`,
    Array.from({ length: 36 }, (_, i) => ({
      sub: i < 18 ? 'Trip_Q3' : 'Studio',
      name: `IMG_${4100 + i}.jpg`,
      size: (2.2 + rng() * 6.5) * MB,
      ratio: 0.96 + rng() * 0.03,
    })),
  );

  // nested_bundle.7z (24 entries including a nested archive inner_configs.zip)
  seedArchiveEntries(`${DOWN}\\nested_bundle.7z`, [
    { sub: '', name: 'inner_configs.zip', size: 12 * MB, ratio: 0.85, kind: 'archive' },
    ...Array.from({ length: 23 }, (_, i) => ({
      sub: i < 12 ? 'docs' : 'scripts',
      name: i < 12 ? `spec_${i + 1}.md` : `build_${i - 11}.sh`,
      size: (3 + rng() * 40) * KB,
      ratio: 0.24 + rng() * 0.12,
      content: `# Archive Entry ${i + 1}\nBundled inside nested_bundle.7z.`,
    })),
  ]);
  seedArchiveEntries(`${DOWN}\\nested_bundle.7z\\inner_configs.zip`, Array.from({ length: 8 }, (_, i) => ({
    sub: '',
    name: `env_${i + 1}.json`,
    size: 1800 + i * 240,
    ratio: 0.3,
    content: `{\n  "profile": "env-${i + 1}",\n  "enabled": true\n}`,
  })));

  // secret_docs.zip (20 entries)
  seedArchiveEntries(
    `${DOWN}\\secret_docs.zip`,
    Array.from({ length: 20 }, (_, i) => ({
      sub: i < 10 ? 'Contracts' : 'Legal',
      name: `confidential_${String(i + 1).padStart(2, '0')}.pdf`,
      size: (0.4 + rng() * 4) * MB,
      ratio: 0.48 + rng() * 0.18,
    })),
  );

  // broken_backup.zip (22 entries)
  seedArchiveEntries(
    `${DOWN}\\broken_backup.zip`,
    Array.from({ length: 22 }, (_, i) => ({
      sub: 'snapshots',
      name: `dump_${String(i + 1).padStart(2, '0')}.sql`,
      size: (1.2 + rng() * 5.2) * MB,
      ratio: 0.22 + rng() * 0.1,
    })),
  );

  // windows_11_24h2.iso (28 entries)
  seedArchiveEntries(`${DOWN}\\windows_11_24h2.iso`, [
    { sub: '', name: 'setup.exe', size: 120 * KB, ratio: 1 },
    { sub: '', name: 'autorun.inf', size: 128, ratio: 1, content: '[autorun.amd64]\nopen=setup.exe' },
    ...Array.from({ length: 26 }, (_, i) => ({
      sub: i < 10 ? 'boot' : 'sources',
      name: i < 10 ? `boot_0${i}.efi` : `package_${i - 9}.cab`,
      size: (4 + rng() * 140) * MB,
      ratio: 1,
    })),
  ]);

  /* Pictures */
  const PICS = `${HOME}\\Pictures`;
  for (let i = 1; i <= 28; i++) {
    const day = String(((i - 1) % 19) + 1).padStart(2, '0');
    const isShot = i <= 14;
    addFile(
      PICS,
      isShot ? `Screenshot 2026-12-${day} ${String(8 + (i % 10)).padStart(2, '0')}1500.png` : `DSC_${4200 + i}.jpg`,
      isShot ? (0.4 + rng() * 2.1) * MB : (3.2 + rng() * 9.8) * MB,
      { tags: ['Media'], modified: dateOffset(20 - Number(day), 10 + (i % 8)) },
    );
  }

  /* Videos */
  const VIDS = `${HOME}\\Videos`;
  addFile(VIDS, 'video.mp4', 1.8 * GB, { tags: ['Media', 'Work'], lockedBy: 'vlc.exe (PID 8144)' });
  addFile(VIDS, 'intro_cut_v2.mp4', 842 * MB, { tags: ['Media'] });
  addFile(VIDS, 'drone_coastline_4k.mkv', 4.1 * GB, { tags: ['Media'] });
  for (let i = 1; i <= 12; i++) {
    addFile(VIDS, `clip_${String(i).padStart(2, '0')}.mp4`, (120 + rng() * 900) * MB, { tags: ['Media'] });
  }

  /* Music */
  const MUSIC = `${HOME}\\Music`;
  for (let i = 1; i <= 16; i++) {
    addFile(MUSIC, `track_${String(i).padStart(2, '0')}_studio_mix.flac`, (18 + rng() * 38) * MB, { tags: ['Media'] });
  }

  /* Projects (including site-v1 vs site-v2 for Compare!) */
  const PROJ = `${HOME}\\Projects`;
  addFolder(`${PROJ}\\site-v1`, { tags: ['Dev'] });
  addFolder(`${PROJ}\\site-v2`, { tags: ['Dev'] });
  addFolder(`${PROJ}\\diskpilot`, { tags: ['Dev'] });
  addFolder(`${PROJ}\\diskpilot\\src`, { tags: ['Dev'] });
  addFolder(`${PROJ}\\diskpilot\\node_modules`, { tags: ['Dev'] });

  addFile(`${PROJ}\\diskpilot`, 'package.json', 1.8 * KB, { tags: ['Dev'], content: '{\n  "name": "diskpilot",\n  "version": "2.0.0",\n  "scripts": {\n    "dev": "vite",\n    "build": "vite build"\n  }\n}' });
  addFile(`${PROJ}\\diskpilot`, 'index.js', 980, { tags: ['Dev'], content: 'console.log("DiskPilot CLI v2.0 ready.");' });
  addFile(`${PROJ}\\diskpilot`, 'analyze.py', 1.2 * KB, { tags: ['Dev'], content: 'import sys\nprint("Python analyzer OK:", sys.version.split()[0])' });
  for (let i = 1; i <= 18; i++) {
    addFile(`${PROJ}\\diskpilot\\src`, `view_${i}.tsx`, (2 + rng() * 14) * KB, { tags: ['Dev'], content: `export function View${i}() {\n  return <div>DiskPilot view {${i}}</div>;\n}\n` });
  }
  for (let i = 1; i <= 22; i++) {
    addFile(`${PROJ}\\diskpilot\\node_modules`, `pkg_${i}.js`, (14 + rng() * 480) * KB, { tags: ['Dev'] });
  }

  // Site-v1 vs Site-v2 realistic diffs (40+ paired entries)
  for (let i = 1; i <= 22; i++) {
    const isSame = i <= 6;
    const isOnlyLeft = i === 7 || i === 8 || i === 9;
    const isOnlyRight = i === 10 || i === 11 || i === 12;
    const isText = i % 2 === 0 || i <= 4;
    const name = isText ? `page_${String(i).padStart(2, '0')}.ts` : `banner_${String(i).padStart(2, '0')}.png`;
    const baseContent = `export const page${i} = {\n  title: "DiskPilot Section ${i}",\n  version: "1.0.0",\n  enabled: true,\n  cacheTtl: 300,\n};\n`;
    const v2Content = `export const page${i} = {\n  title: "DiskPilot Section ${i} (Updated)",\n  version: "2.0.0",\n  enabled: true,\n  cacheTtl: 600,\n  telemetry: false,\n};\n`;
    const baseHash = fakeHash(rng, 64);

    if (!isOnlyRight) {
      addFile(`${PROJ}\\site-v1`, name, isText ? baseContent.length : (120 + i * 20) * KB, {
        modified: isSame ? '2026-12-10 10:00' : i % 3 === 0 ? '2026-12-18 16:00' : '2026-12-10 10:00',
        hash: baseHash,
        content: isText ? baseContent : undefined,
      });
    }
    if (!isOnlyLeft) {
      addFile(`${PROJ}\\site-v2`, name, isText ? (isSame ? baseContent.length : v2Content.length) : isSame ? (120 + i * 20) * KB : (180 + i * 24) * KB, {
        modified: isSame ? '2026-12-10 10:00' : i % 3 === 0 ? '2026-12-12 09:00' : '2026-12-19 08:30',
        hash: isSame ? baseHash : fakeHash(rng, 64),
        content: isText ? (isSame ? baseContent : v2Content) : undefined,
      });
    }
  }

  /* Documents\Backup vs D:\Backup\Documents realistic diffs */
  const D_BACKUP = 'D:\\Backup';
  addFolder(D_BACKUP, { tags: ['Backup'] });
  addFolder(`${D_BACKUP}\\Documents`, { tags: ['Backup'] });
  addFolder(`${D_BACKUP}\\Videos`, { tags: ['Backup'] });
  addFile(D_BACKUP, 'Workstation_Snapshot_Dec18.vhdx', 18.6 * GB, { tags: ['Backup'], lockedBy: 'vmms.exe (PID 2190)' });
  addFile(`${D_BACKUP}\\Videos`, 'intro_cut_v2.mp4', 798 * MB, { modified: '2026-12-16 09:42', tags: ['Media', 'Backup'] });

  for (let i = 1; i <= 14; i++) {
    const name = `ledger_2026_${String(i).padStart(2, '0')}.csv`;
    const same = i <= 5;
    const h = fakeHash(rng, 64);
    const body1 = `id,amount,status\n1,${100 + i * 10},paid\n2,${45 + i * 5},pending\n`;
    const body2 = `id,amount,status\n1,${100 + i * 10},paid\n2,${45 + i * 5},paid\n3,${80 + i},cleared\n`;
    if (i !== 13) {
      addFile(`${DOCS}\\Backup`, name, same ? body1.length : body2.length, {
        modified: same ? '2026-12-01 09:00' : '2026-12-18 17:45',
        hash: same ? h : fakeHash(rng, 64),
        content: same ? body1 : body2,
      });
    }
    if (i !== 14) {
      addFile(`${D_BACKUP}\\Documents`, name, body1.length, {
        modified: '2026-12-01 09:00',
        hash: h,
        content: body1,
      });
    }
  }

  /* E:\ USB Drive */
  const USB = 'E:\\';
  addFile(USB, 'Field_Kit_Manual.pdf', 14.2 * MB, { tags: ['Work'] });
  addFile(USB, 'Offline_Recovery_Key.txt', 1.8 * KB, { tags: ['Backup'], content: 'BitLocker Recovery Key ID: 8A4F-2291\nStored offline on removable USB drive.' });
  for (let i = 1; i <= 10; i++) {
    addFile(USB, `usb_photo_${String(i).padStart(2, '0')}.jpg`, (2.5 + rng() * 6) * MB, { tags: ['Media'] });
  }

  /* Network \\NAS\media (80 entries) */
  const NAS = '\\\\NAS\\media';
  addFolder(NAS, { tags: ['Media'] });
  addFolder(`${NAS}\\Movies`);
  addFolder(`${NAS}\\Shows`);
  addFolder(`${NAS}\\Music`);
  for (let i = 1; i <= 77; i++) {
    const bucket = i <= 26 ? 'Movies' : i <= 52 ? 'Shows' : 'Music';
    const ext = bucket === 'Music' ? 'flac' : 'mkv';
    addFile(`${NAS}\\${bucket}`, `${bucket}_${String(i).padStart(3, '0')}.${ext}`, (bucket === 'Music' ? 28 + rng() * 40 : 1200 + rng() * 3400) * MB, {
      tags: ['Media'],
    });
  }

  /* Network \\HOME-PC\Shared (12 entries) */
  const HOMEPC = '\\\\HOME-PC\\Shared';
  addFolder(HOMEPC);
  for (let i = 1; i <= 11; i++) {
    addFile(HOMEPC, `shared_doc_${i}.pdf`, (0.5 + rng() * 4) * MB);
  }

  /* Cloud: Google Drive (120 entries) */
  const GD = 'Google Drive';
  addFolder(GD, { cloudStatus: 'synced' });
  addFolder(`${GD}\\Work`, { cloudStatus: 'synced' });
  addFolder(`${GD}\\Backups`, { cloudStatus: 'cloud_only' });
  const cloudStatuses: VfsNode['cloudStatus'][] = ['synced', 'cloud_only', 'syncing', 'error'];
  for (let i = 1; i <= 117; i++) {
    const sub = i <= 65 ? `${GD}\\Work` : `${GD}\\Backups`;
    const ext = i % 4 === 0 ? 'xlsx' : i % 4 === 1 ? 'pdf' : i % 4 === 2 ? 'png' : 'docx';
    const cs = i % 19 === 0 ? 'error' : i % 11 === 0 ? 'syncing' : cloudStatuses[i % 2];
    addFile(sub, `gdrive_file_${String(i).padStart(3, '0')}.${ext}`, (0.2 + rng() * 24) * MB, {
      cloudStatus: cs,
      tags: i <= 65 ? ['Work'] : ['Backup'],
    });
  }

  /* Cloud: OneDrive (60 entries) */
  const OD = 'OneDrive';
  addFolder(OD, { cloudStatus: 'synced' });
  addFolder(`${OD}\\Documents`, { cloudStatus: 'synced' });
  for (let i = 1; i <= 58; i++) {
    const ext = i % 3 === 0 ? 'docx' : i % 3 === 1 ? 'pptx' : 'jpg';
    const cs = i % 14 === 0 ? 'syncing' : i % 2 === 0 ? 'synced' : 'cloud_only';
    addFile(`${OD}\\Documents`, `onedrive_${String(i).padStart(3, '0')}.${ext}`, (0.4 + rng() * 16) * MB, {
      cloudStatus: cs,
    });
  }

  /* Cloud: Dropbox (14 entries) */
  const DB = 'Dropbox';
  addFolder(DB, { cloudStatus: 'synced' });
  for (let i = 1; i <= 13; i++) {
    addFile(DB, `dropbox_asset_${String(i).padStart(2, '0')}.png`, (0.8 + rng() * 9) * MB, {
      cloudStatus: i % 3 === 0 ? 'cloud_only' : 'synced',
    });
  }

  return nodes;
}

/** Generates a 5,000-item stress folder deterministically on demand to verify virtualized 60fps list. */
export function buildStressFolderNodes(): VfsNode[] {
  const rng = createRng(991177);
  const root = 'C:\\Users\\Mayor\\Projects\\stress_5000';
  const out: VfsNode[] = [
    {
      id: 'stress-root',
      name: 'stress_5000',
      path: root,
      parentPath: 'C:\\Users\\Mayor\\Projects',
      kind: 'folder',
      ext: '',
      size: 0,
      created: '2026-12-01 09:00',
      modified: '2026-12-19 09:00',
      accessed: '2026-12-19 09:00',
      attrs: { hidden: false, readOnly: false, system: false },
      tags: ['Dev'],
    },
  ];
  const exts = ['ts', 'json', 'png', 'log', 'md', 'csv'];
  for (let i = 1; i <= 5000; i++) {
    const ext = exts[i % exts.length];
    const name = `item_${String(i).padStart(4, '0')}.${ext}`;
    out.push({
      id: `st-${i}`,
      name,
      path: `${root}\\${name}`,
      parentPath: root,
      kind: 'file',
      ext,
      size: Math.round((2 + rng() * 480) * KB),
      created: '2026-12-01 09:00',
      modified: dateOffset(i % 30, i % 24),
      accessed: '2026-12-19 09:00',
      attrs: { hidden: false, readOnly: false, system: false },
      tags: i % 7 === 0 ? ['Dev'] : [],
    });
  }
  return out;
}
