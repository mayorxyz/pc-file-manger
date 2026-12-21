import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import {
  buildDuplicateGroups,
  groupCandidatesByHash,
  groupCandidatesBySize,
  isExcludedPath,
  type HashedFileCandidate,
} from '../shared/pureLogic';

interface DuplicateWorkerData {
  scanId: string;
  rootPath: string;
  minBytes: number;
  exclusions: string[];
}

let cancelled = false;
parentPort?.on('message', (msg) => {
  if (msg === 'cancel') cancelled = true;
});

async function partialHash(filePath: string, sizeBytes: number): Promise<string> {
  const chunk = 64 * 1024;
  const fh = await fsp.open(filePath, 'r');
  try {
    const hash = crypto.createHash('sha256');
    const buf = Buffer.alloc(Math.min(chunk, sizeBytes));
    const head = await fh.read(buf, 0, buf.length, 0);
    hash.update(buf.subarray(0, head.bytesRead));
    if (sizeBytes > chunk) {
      const tailLen = Math.min(chunk, sizeBytes - chunk);
      const tailBuf = Buffer.alloc(tailLen);
      const tail = await fh.read(tailBuf, 0, tailLen, sizeBytes - tailLen);
      hash.update(tailBuf.subarray(0, tail.bytesRead));
    }
    return hash.digest('hex');
  } finally {
    await fh.close();
  }
}

async function fullHash(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (d) => hash.update(d));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

async function run() {
  const data = workerData as DuplicateWorkerData;
  const candidates: HashedFileCandidate[] = [];
  const stack: string[] = [data.rootPath];
  let walked = 0;

  while (stack.length > 0 && !cancelled) {
    const dir = stack.pop()!;
    if (isExcludedPath(dir, data.exclusions)) continue;

    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const ent of entries) {
      if (cancelled) break;
      const full = path.join(dir, ent.name);
      if (isExcludedPath(full, data.exclusions)) continue;
      if (ent.isDirectory() && !ent.isSymbolicLink()) {
        stack.push(full);
        continue;
      }
      if (!ent.isFile()) continue;
      try {
        const st = await fsp.lstat(full);
        if (st.isSymbolicLink() || st.size < data.minBytes) continue;
        candidates.push({ path: full, sizeBytes: st.size, mtimeMs: st.mtimeMs });
        walked++;
        if (walked % 500 === 0) {
          parentPort?.postMessage({
            scanId: data.scanId,
            stage: 'walking',
            progressPct: 15,
            currentPath: full,
          });
        }
      } catch {
        // skip
      }
    }
  }

  if (cancelled) {
    parentPort?.postMessage({ scanId: data.scanId, stage: 'cancelled', progressPct: 0, currentPath: '', groups: [] });
    return;
  }

  // Stage 1: group by size
  const sizeBuckets = groupCandidatesBySize(candidates, data.minBytes);
  const partialList = [...sizeBuckets.values()].flat();
  let donePartial = 0;

  // Stage 2: partial hash
  for (const item of partialList) {
    if (cancelled) break;
    try {
      item.partialHash = await partialHash(item.path, item.sizeBytes);
    } catch {
      // skip locked/unreadable file
    }
    donePartial++;
    if (donePartial % 10 === 0 || donePartial === partialList.length) {
      parentPort?.postMessage({
        scanId: data.scanId,
        stage: 'partial-hash',
        progressPct: 20 + Math.round((donePartial / Math.max(1, partialList.length)) * 35),
        currentPath: item.path,
      });
    }
  }

  if (cancelled) {
    parentPort?.postMessage({ scanId: data.scanId, stage: 'cancelled', progressPct: 0, currentPath: '', groups: [] });
    return;
  }

  // Stage 3: full SHA-256 hash
  const partialBuckets = groupCandidatesByHash(partialList, 'partialHash');
  const fullList = [...partialBuckets.values()].flat();
  let doneFull = 0;

  for (const item of fullList) {
    if (cancelled) break;
    try {
      item.fullHash = await fullHash(item.path);
    } catch {
      // skip
    }
    doneFull++;
    parentPort?.postMessage({
      scanId: data.scanId,
      stage: 'full-hash',
      progressPct: 55 + Math.round((doneFull / Math.max(1, fullList.length)) * 45),
      currentPath: item.path,
    });
  }

  if (cancelled) {
    parentPort?.postMessage({ scanId: data.scanId, stage: 'cancelled', progressPct: 0, currentPath: '', groups: [] });
    return;
  }

  const groups = buildDuplicateGroups(fullList);
  parentPort?.postMessage({
    scanId: data.scanId,
    stage: 'done',
    progressPct: 100,
    currentPath: '',
    groups,
  });
}

run().catch((e) => {
  parentPort?.postMessage({
    scanId: (workerData as DuplicateWorkerData).scanId,
    stage: 'error',
    progressPct: 0,
    currentPath: '',
    error: e instanceof Error ? e.message : String(e),
  });
});
