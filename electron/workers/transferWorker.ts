import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';

interface TransferWorkerData {
  jobId: string;
  mode: 'copy' | 'move';
  sources: string[];
  destinationDir: string;
  verify: boolean;
}

interface TransferItem {
  src: string;
  dst: string;
  size: number;
  name: string;
  fromRoot: string;
  isTopLevel: boolean;
}

let cancelled = false;
let paused = false;
let pauseResolvers: Array<() => void> = [];

function emit(payload: {
  jobId: string;
  copiedBytes: number;
  totalBytes: number;
  speedMBs: number;
  status: 'Running' | 'Paused' | 'Completed' | 'Cancelled' | 'Error';
  currentFile?: string;
  filesDone?: number;
  filesTotal?: number;
  error?: string;
}) {
  parentPort?.postMessage(payload);
}

function waitIfPaused(): Promise<void> {
  if (!paused || cancelled) return Promise.resolve();
  return new Promise((resolve) => {
    pauseResolvers.push(resolve);
  });
}

function resumeAll() {
  paused = false;
  const list = pauseResolvers;
  pauseResolvers = [];
  for (const r of list) r();
}

async function collectItems(sources: string[], destinationDir: string): Promise<TransferItem[]> {
  const items: TransferItem[] = [];

  async function walk(srcPath: string, dstPath: string, fromRoot: string, isTopLevel: boolean) {
    let st: fs.Stats;
    try {
      st = await fsp.lstat(srcPath);
    } catch {
      return;
    }
    if (st.isSymbolicLink()) return;
    if (st.isDirectory()) {
      await fsp.mkdir(dstPath, { recursive: true });
      let ents: fs.Dirent[];
      try {
        ents = await fsp.readdir(srcPath, { withFileTypes: true });
      } catch {
        return;
      }
      for (const ent of ents) {
        if (cancelled) return;
        await walk(path.join(srcPath, ent.name), path.join(dstPath, ent.name), fromRoot, false);
      }
    } else if (st.isFile()) {
      items.push({
        src: srcPath,
        dst: dstPath,
        size: st.size,
        name: path.basename(srcPath),
        fromRoot,
        isTopLevel,
      });
    }
  }

  for (const src of sources) {
    const clean = path.resolve(src);
    const dst = path.join(path.resolve(destinationDir), path.basename(clean));
    await walk(clean, dst, clean, true);
  }
  return items;
}

function makeNonCollidingPath(dst: string): string {
  const dir = path.dirname(dst);
  const ext = path.extname(dst);
  const base = path.basename(dst, ext);
  let i = 1;
  while (fs.existsSync(path.join(dir, `${base} (${i})${ext}`))) {
    i++;
    if (i > 999) break;
  }
  return path.join(dir, `${base} (${i})${ext}`);
}

async function copyFileStreaming(
  src: string,
  dst: string,
  onChunk: (n: number) => void,
  verify: boolean,
): Promise<void> {
  await fsp.mkdir(path.dirname(dst), { recursive: true });
  const srcHash = verify ? crypto.createHash('sha256') : null;

  await new Promise<void>((resolve, reject) => {
    const r = fs.createReadStream(src, { highWaterMark: 256 * 1024 });
    const w = fs.createWriteStream(dst);
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      r.destroy();
      w.destroy();
      reject(err);
    };

    r.on('data', (chunk) => {
      if (cancelled) {
        fail(new Error('Transfer cancelled'));
        return;
      }
      if (paused) {
        r.pause();
        void waitIfPaused().then(() => {
          if (cancelled) {
            fail(new Error('Transfer cancelled'));
          } else {
            r.resume();
          }
        });
      }
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (srcHash) srcHash.update(buf);
      onChunk(buf.length);
    });

    r.on('error', (err) => fail(err));
    w.on('error', (err) => fail(err));
    w.on('finish', () => {
      if (settled) return;
      settled = true;
      resolve();
    });

    r.pipe(w);
  });

  if (verify && srcHash && !cancelled) {
    const dstHash = crypto.createHash('sha256');
    await new Promise<void>((resolve, reject) => {
      const r = fs.createReadStream(dst, { highWaterMark: 256 * 1024 });
      r.on('data', (d) => dstHash.update(d));
      r.on('end', resolve);
      r.on('error', reject);
    });
    if (srcHash.digest('hex') !== dstHash.digest('hex')) {
      throw new Error(`Checksum verification failed for ${path.basename(src)}`);
    }
  }
}

let lastSnapshot = {
  copiedBytes: 0,
  totalBytes: 0,
  filesDone: 0,
  filesTotal: 0,
  currentFile: '',
};

parentPort?.on('message', (msg) => {
  const data = workerData as TransferWorkerData;
  if (msg === 'cancel') {
    cancelled = true;
    resumeAll();
  } else if (msg === 'pause') {
    paused = true;
    emit({
      jobId: data.jobId,
      copiedBytes: lastSnapshot.copiedBytes,
      totalBytes: lastSnapshot.totalBytes,
      speedMBs: 0,
      status: 'Paused',
      currentFile: lastSnapshot.currentFile,
      filesDone: lastSnapshot.filesDone,
      filesTotal: lastSnapshot.filesTotal,
    });
  } else if (msg === 'resume') {
    resumeAll();
    emit({
      jobId: data.jobId,
      copiedBytes: lastSnapshot.copiedBytes,
      totalBytes: lastSnapshot.totalBytes,
      speedMBs: 0,
      status: 'Running',
      currentFile: lastSnapshot.currentFile,
      filesDone: lastSnapshot.filesDone,
      filesTotal: lastSnapshot.filesTotal,
    });
  }
});

async function run() {
  const data = workerData as TransferWorkerData;
  const items = await collectItems(data.sources, data.destinationDir);
  const totalBytes = items.reduce((s, it) => s + it.size, 0);
  const filesTotal = items.length;
  let copiedBytes = 0;
  let filesDone = 0;
  const startedAt = Date.now();
  let lastEmit = 0;
  let activeBytes = 0;
  let lastSampleAt = startedAt;
  let lastSampleBytes = 0;

  lastSnapshot = {
    copiedBytes: 0,
    totalBytes,
    filesDone: 0,
    filesTotal,
    currentFile: items[0]?.name ?? '',
  };

  emit({
    jobId: data.jobId,
    copiedBytes: 0,
    totalBytes,
    speedMBs: 0,
    status: 'Running',
    currentFile: items[0]?.name ?? '',
    filesDone: 0,
    filesTotal,
  });

  if (filesTotal === 0) {
    emit({
      jobId: data.jobId,
      copiedBytes: 0,
      totalBytes: 0,
      speedMBs: 0,
      status: cancelled ? 'Cancelled' : 'Completed',
      filesDone: 0,
      filesTotal: 0,
    });
    parentPort?.close();
    return;
  }

  for (const item of items) {
    if (cancelled) break;
    await waitIfPaused();
    if (cancelled) break;

    let target = item.dst;
    if (path.resolve(item.src) === path.resolve(target)) {
      if (data.mode === 'copy') {
        target = makeNonCollidingPath(target);
      } else {
        copiedBytes += item.size;
        filesDone += 1;
        continue;
      }
    }

    lastSnapshot = {
      copiedBytes,
      totalBytes,
      filesDone,
      filesTotal,
      currentFile: item.name,
    };

    const emitProgress = (force = false) => {
      const now = Date.now();
      if (!force && now - lastEmit < 120) return;
      lastEmit = now;
      const dt = Math.max(0.05, (now - lastSampleAt) / 1000);
      const instant = (copiedBytes - lastSampleBytes) / 1024 ** 2 / dt;
      if (now - lastSampleAt >= 400) {
        lastSampleAt = now;
        lastSampleBytes = copiedBytes;
      }
      const overallSec = Math.max(0.05, (now - startedAt) / 1000);
      const avg = activeBytes / 1024 ** 2 / overallSec;
      const speedMBs = Number(Math.max(0, instant > 0 ? instant : avg).toFixed(1));
      emit({
        jobId: data.jobId,
        copiedBytes,
        totalBytes,
        speedMBs,
        status: paused ? 'Paused' : 'Running',
        currentFile: item.name,
        filesDone,
        filesTotal,
      });
    };

    emitProgress(true);

    if (data.mode === 'move' && !data.verify) {
      try {
        await fsp.mkdir(path.dirname(target), { recursive: true });
        await fsp.rename(item.src, target);
        copiedBytes += item.size;
        activeBytes += item.size;
        filesDone += 1;
        lastSnapshot.copiedBytes = copiedBytes;
        lastSnapshot.filesDone = filesDone;
        emitProgress(true);
        continue;
      } catch {
        // Cross-device move falls back to streaming copy + unlink
      }
    }

    await copyFileStreaming(
      item.src,
      target,
      (n) => {
        copiedBytes += n;
        activeBytes += n;
        lastSnapshot.copiedBytes = copiedBytes;
        emitProgress(false);
      },
      data.verify,
    );

    if (data.mode === 'move' && !cancelled) {
      await fsp.unlink(item.src).catch(() => {});
    }

    filesDone += 1;
    lastSnapshot.filesDone = filesDone;
    emitProgress(true);
  }

  // Clean up emptied source directories after a move
  if (data.mode === 'move' && !cancelled) {
    for (const src of data.sources) {
      try {
        const st = await fsp.lstat(src);
        if (st.isDirectory()) {
          await fsp.rm(src, { recursive: true, force: true });
        }
      } catch {
        // ignore already removed or non-empty
      }
    }
  }

  emit({
    jobId: data.jobId,
    copiedBytes: cancelled ? copiedBytes : Math.max(copiedBytes, totalBytes),
    totalBytes,
    speedMBs: 0,
    status: cancelled ? 'Cancelled' : 'Completed',
    currentFile: lastSnapshot.currentFile,
    filesDone,
    filesTotal,
  });
  parentPort?.close();
}

run().catch((e) => {
  emit({
    jobId: (workerData as TransferWorkerData).jobId,
    copiedBytes: lastSnapshot.copiedBytes,
    totalBytes: lastSnapshot.totalBytes,
    speedMBs: 0,
    status: cancelled ? 'Cancelled' : 'Error',
    currentFile: lastSnapshot.currentFile,
    filesDone: lastSnapshot.filesDone,
    filesTotal: lastSnapshot.filesTotal,
    error: e instanceof Error ? e.message : String(e),
  });
  parentPort?.close();
});
