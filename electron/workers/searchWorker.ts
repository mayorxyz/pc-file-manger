import fs from 'node:fs/promises';
import path from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { isExcludedPath } from '../shared/pureLogic';

interface SearchWorkerData {
  scanId: string;
  rootPath: string;
  query: string;
  extFilter?: string;
  maxResults: number;
  exclusions: string[];
}

let cancelled = false;
parentPort?.on('message', (msg) => {
  if (msg === 'cancel') cancelled = true;
});

function inferType(name: string, isDir: boolean): string {
  if (isDir) return 'Folder';
  const ext = path.extname(name).slice(1).toUpperCase();
  return ext || 'File';
}

async function run() {
  const data = workerData as SearchWorkerData;
  const q = data.query.trim().toLowerCase();
  const extNeed = data.extFilter?.trim().replace(/^\./, '').toLowerCase() ?? '';
  const stack: string[] = [data.rootPath];
  let scanned = 0;
  let totalMatches = 0;
  let batch: unknown[] = [];

  const flush = (done = false, error?: string) => {
    parentPort?.postMessage({
      scanId: data.scanId,
      done,
      cancelled,
      scannedCount: scanned,
      matches: batch,
      error,
    });
    batch = [];
  };

  while (stack.length > 0 && !cancelled && totalMatches < data.maxResults) {
    const dir = stack.pop()!;
    if (isExcludedPath(dir, data.exclusions)) continue;

    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      // Skip EPERM/EACCES/ENOENT gracefully
      continue;
    }

    for (const ent of entries) {
      if (cancelled || totalMatches >= data.maxResults) break;
      const full = path.join(dir, ent.name);
      if (isExcludedPath(full, data.exclusions)) continue;
      scanned++;

      const isDir = ent.isDirectory();
      if (isDir && !ent.isSymbolicLink()) {
        stack.push(full);
      }

      const lower = ent.name.toLowerCase();
      const ext = path.extname(ent.name).slice(1).toLowerCase();
      const queryOk = !q || lower.includes(q) || full.toLowerCase().includes(q);
      const extOk = !extNeed || ext === extNeed;

      if (queryOk && extOk) {
        try {
          const st = await fs.lstat(full);
          if (st.isSymbolicLink()) continue;
          batch.push({
            id: full,
            name: ent.name,
            path: full,
            parentPath: dir,
            isDir,
            ext,
            type: inferType(ent.name, isDir),
            sizeBytes: isDir ? 0 : st.size,
            modified: st.mtime.toISOString().slice(0, 10),
            mtimeMs: st.mtimeMs,
            hidden: ent.name.startsWith('.'),
            readOnly: (st.mode & 0o222) === 0,
          });
          totalMatches++;
          if (batch.length >= 40) flush(false);
        } catch {
          // Skip inaccessible entry
        }
      } else if (scanned % 2500 === 0) {
        flush(false);
      }
    }
  }

  flush(true);
}

run().catch((e) => {
  parentPort?.postMessage({
    scanId: (workerData as SearchWorkerData).scanId,
    done: true,
    cancelled,
    scannedCount: 0,
    matches: [],
    error: e instanceof Error ? e.message : String(e),
  });
});
