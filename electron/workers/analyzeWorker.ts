import fs from 'node:fs/promises';
import path from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { isExcludedPath } from '../shared/pureLogic';

interface AnalyzeWorkerData {
  scanId: string;
  rootPath: string;
  exclusions: string[];
}

let cancelled = false;
parentPort?.on('message', (msg) => {
  if (msg === 'cancel') cancelled = true;
});

function classifyExtension(ext: string): 'apps' | 'media' | 'system' | 'other' {
  const e = ext.toLowerCase();
  if (['mp4', 'mkv', 'mov', 'avi', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'dng', 'raw', 'mp3', 'wav', 'flac'].includes(e)) return 'media';
  if (['exe', 'msi', 'dll', 'appx', 'msix', 'dmg', 'so'].includes(e)) return 'apps';
  if (['sys', 'cab', 'cat', 'mui', 'reg', 'log', 'etl', 'bak'].includes(e)) return 'system';
  return 'other';
}

interface FolderNode {
  id: string;
  name: string;
  path: string;
  sizeBytes: number;
  fileCount: number;
  children: FolderNode[];
}

async function run() {
  const data = workerData as AnalyzeWorkerData;
  const categories = { apps: 0, media: 0, system: 0, other: 0 };
  const folderSizes = new Map<string, { name: string; path: string; sizeBytes: number; fileCount: number }>();
  const largestFiles: { id: string; name: string; path: string; ext: string; sizeBytes: number; modified: string }[] = [];

  let scannedFiles = 0;
  let scannedBytes = 0;
  let lastProgressAt = 0;

  const stack: { dir: string; depth: number }[] = [{ dir: data.rootPath, depth: 0 }];

  const pushLargeFile = (item: { id: string; name: string; path: string; ext: string; sizeBytes: number; modified: string }) => {
    if (largestFiles.length < 200) {
      largestFiles.push(item);
      if (largestFiles.length === 200) largestFiles.sort((a, b) => b.sizeBytes - a.sizeBytes);
      return;
    }
    if (item.sizeBytes > largestFiles[largestFiles.length - 1].sizeBytes) {
      largestFiles[largestFiles.length - 1] = item;
      largestFiles.sort((a, b) => b.sizeBytes - a.sizeBytes);
    }
  };

  while (stack.length > 0 && !cancelled) {
    const { dir, depth } = stack.pop()!;
    if (isExcludedPath(dir, data.exclusions)) continue;

    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    let dirImmediateBytes = 0;
    let dirImmediateFiles = 0;

    for (const ent of entries) {
      if (cancelled) break;
      const full = path.join(dir, ent.name);
      if (isExcludedPath(full, data.exclusions)) continue;

      if (ent.isDirectory() && !ent.isSymbolicLink()) {
        stack.push({ dir: full, depth: depth + 1 });
        continue;
      }

      if (!ent.isFile()) continue;
      try {
        const st = await fs.lstat(full);
        if (st.isSymbolicLink()) continue;
        scannedFiles++;
        scannedBytes += st.size;
        dirImmediateBytes += st.size;
        dirImmediateFiles++;

        const ext = path.extname(ent.name).slice(1).toLowerCase();
        categories[classifyExtension(ext)] += st.size;

        if (st.size >= 1024 * 1024) {
          pushLargeFile({
            id: full,
            name: ent.name,
            path: full,
            ext,
            sizeBytes: st.size,
            modified: st.mtime.toISOString().slice(0, 10),
          });
        }
      } catch {
        // skip
      }
    }

    // Attribute size upward to direct top-level buckets and current folder
    if (depth <= 2) {
      folderSizes.set(dir, {
        name: path.basename(dir) || dir,
        path: dir,
        sizeBytes: (folderSizes.get(dir)?.sizeBytes ?? 0) + dirImmediateBytes,
        fileCount: (folderSizes.get(dir)?.fileCount ?? 0) + dirImmediateFiles,
      });
    } else {
      const rel = path.relative(data.rootPath, dir).split(path.sep);
      const topChild = path.join(data.rootPath, rel[0]);
      const rec = folderSizes.get(topChild) ?? { name: rel[0], path: topChild, sizeBytes: 0, fileCount: 0 };
      rec.sizeBytes += dirImmediateBytes;
      rec.fileCount += dirImmediateFiles;
      folderSizes.set(topChild, rec);
    }

    const now = Date.now();
    if (now - lastProgressAt > 180) {
      lastProgressAt = now;
      parentPort?.postMessage({
        scanId: data.scanId,
        done: false,
        scannedFiles,
        scannedBytes,
        currentPath: dir,
      });
    }
  }

  largestFiles.sort((a, b) => b.sizeBytes - a.sizeBytes);
  const largestFolders = [...folderSizes.values()]
    .filter((f) => f.path !== data.rootPath && f.sizeBytes > 0)
    .sort((a, b) => b.sizeBytes - a.sizeBytes)
    .slice(0, 25)
    .map((f) => ({
      id: f.path,
      name: f.name,
      path: f.path,
      sizeBytes: f.sizeBytes,
      growth30d: [],
      fileCount: f.fileCount,
    }));

  const tree: FolderNode = {
    id: data.rootPath,
    name: path.basename(data.rootPath) || data.rootPath,
    path: data.rootPath,
    sizeBytes: scannedBytes,
    fileCount: scannedFiles,
    children: largestFolders.slice(0, 20).map((f) => ({
      id: f.id,
      name: f.name,
      path: f.path,
      sizeBytes: f.sizeBytes,
      fileCount: f.fileCount,
      children: [],
    })),
  };

  const breakdown = [
    { id: 'cat-apps', name: 'Apps & binaries', bytes: categories.apps, color: 'var(--storage-apps)' },
    { id: 'cat-media', name: 'Media', bytes: categories.media, color: 'var(--storage-media)' },
    { id: 'cat-system', name: 'System & logs', bytes: categories.system, color: 'var(--storage-system)' },
    { id: 'cat-other', name: 'Documents & other', bytes: categories.other, color: 'var(--storage-other)' },
  ];

  parentPort?.postMessage({
    scanId: data.scanId,
    done: true,
    cancelled,
    scannedFiles,
    scannedBytes,
    currentPath: data.rootPath,
    tree,
    breakdown,
    largestFolders,
    largestFiles,
  });
}

run().catch((e) => {
  parentPort?.postMessage({
    scanId: (workerData as AnalyzeWorkerData).scanId,
    done: true,
    cancelled,
    scannedFiles: 0,
    scannedBytes: 0,
    currentPath: '',
    error: e instanceof Error ? e.message : String(e),
  });
});
