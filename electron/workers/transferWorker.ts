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

let cancelled = false;
parentPort?.on('message', (msg) => {
  if (msg === 'cancel') cancelled = true;
});

async function copyFileStreaming(
  src: string,
  dst: string,
  onChunk: (n: number) => void,
  verify: boolean,
): Promise<void> {
  await fsp.mkdir(path.dirname(dst), { recursive: true });
  const srcHash = verify ? crypto.createHash('sha256') : null;
  await new Promise<void>((resolve, reject) => {
    const r = fs.createReadStream(src);
    const w = fs.createWriteStream(dst);
    r.on('data', (chunk) => {
      if (cancelled) {
        r.destroy(new Error('Transfer cancelled'));
        w.destroy();
        return;
      }
      if (srcHash) srcHash.update(chunk);
      onChunk(chunk.length);
    });
    r.on('error', reject);
    w.on('error', reject);
    w.on('finish', resolve);
    r.pipe(w);
  });

  if (verify && srcHash) {
    const dstHash = crypto.createHash('sha256');
    await new Promise<void>((resolve, reject) => {
      const r = fs.createReadStream(dst);
      r.on('data', (d) => dstHash.update(d));
      r.on('end', resolve);
      r.on('error', reject);
    });
    if (srcHash.digest('hex') !== dstHash.digest('hex')) {
      throw new Error(`Checksum verification failed for ${path.basename(src)}`);
    }
  }
}

async function run() {
  const data = workerData as TransferWorkerData;
  let totalBytes = 0;
  for (const s of data.sources) {
    try {
      const st = await fsp.stat(s);
      if (st.isFile()) totalBytes += st.size;
    } catch {
      // skip
    }
  }

  let copiedBytes = 0;
  const startedAt = Date.now();
  let lastEmit = 0;

  for (const src of data.sources) {
    if (cancelled) break;
    const target = path.join(data.destinationDir, path.basename(src));
    if (data.mode === 'move') {
      try {
        await fsp.mkdir(path.dirname(target), { recursive: true });
        await fsp.rename(src, target);
        const st = await fsp.stat(target);
        copiedBytes += st.size;
        continue;
      } catch {
        // Cross-device move falls back to copy + unlink
      }
    }

    await copyFileStreaming(
      src,
      target,
      (n) => {
        copiedBytes += n;
        const now = Date.now();
        if (now - lastEmit > 150) {
          lastEmit = now;
          const elapsedSec = Math.max(0.05, (now - startedAt) / 1000);
          parentPort?.postMessage({
            jobId: data.jobId,
            copiedBytes,
            totalBytes,
            speedMBs: Number((copiedBytes / 1024 ** 2 / elapsedSec).toFixed(1)),
            status: 'Running',
          });
        }
      },
      data.verify,
    );

    if (data.mode === 'move' && !cancelled) {
      await fsp.unlink(src).catch(() => {});
    }
  }

  parentPort?.postMessage({
    jobId: data.jobId,
    copiedBytes,
    totalBytes,
    speedMBs: 0,
    status: cancelled ? 'Cancelled' : 'Completed',
  });
}

run().catch((e) => {
  parentPort?.postMessage({
    jobId: (workerData as TransferWorkerData).jobId,
    copiedBytes: 0,
    totalBytes: 0,
    speedMBs: 0,
    status: cancelled ? 'Cancelled' : 'Error',
    error: e instanceof Error ? e.message : String(e),
  });
});
