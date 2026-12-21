// electron/workers/duplicateWorker.ts
import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path2 from "node:path";
import { parentPort, workerData } from "node:worker_threads";

// electron/shared/pureLogic.ts
import path from "node:path";
function normalizePathForCompare(input) {
  const trimmed = (input || "").trim();
  if (!trimmed) return "";
  const isWin = /^[a-zA-Z]:/.test(trimmed) || trimmed.startsWith("\\\\");
  if (isWin) {
    return trimmed.replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
  }
  return path.normalize(trimmed).replace(/\/+$/, "").toLowerCase();
}
function isExcludedPath(targetPath, exclusions) {
  const norm = normalizePathForCompare(targetPath);
  if (!norm) return false;
  for (const ex of exclusions) {
    const prefix = normalizePathForCompare(ex);
    if (!prefix) continue;
    const sep = prefix.includes("\\") ? "\\" : "/";
    if (norm === prefix || norm.startsWith(prefix + sep)) {
      return true;
    }
  }
  return false;
}
function groupCandidatesBySize(files, minBytes = 1) {
  const buckets = /* @__PURE__ */ new Map();
  for (const f of files) {
    if (f.sizeBytes < minBytes) continue;
    const arr = buckets.get(f.sizeBytes);
    if (arr) arr.push(f);
    else buckets.set(f.sizeBytes, [f]);
  }
  for (const [size, list] of buckets.entries()) {
    if (list.length < 2) buckets.delete(size);
  }
  return buckets;
}
function groupCandidatesByHash(files, key) {
  const buckets = /* @__PURE__ */ new Map();
  for (const f of files) {
    const h = f[key];
    if (!h) continue;
    const bucketKey = `${f.sizeBytes}:${h}`;
    const arr = buckets.get(bucketKey);
    if (arr) arr.push(f);
    else buckets.set(bucketKey, [f]);
  }
  for (const [k, list] of buckets.entries()) {
    if (list.length < 2) buckets.delete(k);
  }
  return buckets;
}
function buildDuplicateGroups(candidates) {
  const grouped = groupCandidatesByHash(candidates, "fullHash");
  const results = [];
  for (const [, files] of grouped.entries()) {
    const sorted = [...files].sort((a, b) => a.mtimeMs - b.mtimeMs);
    const sizeBytes = sorted[0].sizeBytes;
    const hash = sorted[0].fullHash ?? "";
    results.push({
      id: `dup-${hash.slice(0, 12)}-${sizeBytes}`,
      hash,
      sizeBytes,
      reclaimableBytes: sizeBytes * (sorted.length - 1),
      files: sorted
    });
  }
  return results.sort((a, b) => b.reclaimableBytes - a.reclaimableBytes);
}

// electron/workers/duplicateWorker.ts
var cancelled = false;
parentPort?.on("message", (msg) => {
  if (msg === "cancel") cancelled = true;
});
async function partialHash(filePath, sizeBytes) {
  const chunk = 64 * 1024;
  const fh = await fsp.open(filePath, "r");
  try {
    const hash = crypto.createHash("sha256");
    const buf = Buffer.alloc(Math.min(chunk, sizeBytes));
    const head = await fh.read(buf, 0, buf.length, 0);
    hash.update(buf.subarray(0, head.bytesRead));
    if (sizeBytes > chunk) {
      const tailLen = Math.min(chunk, sizeBytes - chunk);
      const tailBuf = Buffer.alloc(tailLen);
      const tail = await fh.read(tailBuf, 0, tailLen, sizeBytes - tailLen);
      hash.update(tailBuf.subarray(0, tail.bytesRead));
    }
    return hash.digest("hex");
  } finally {
    await fh.close();
  }
}
async function fullHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (d) => hash.update(d));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}
async function run() {
  const data = workerData;
  const candidates = [];
  const stack = [data.rootPath];
  let walked = 0;
  while (stack.length > 0 && !cancelled) {
    const dir = stack.pop();
    if (isExcludedPath(dir, data.exclusions)) continue;
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (cancelled) break;
      const full = path2.join(dir, ent.name);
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
            stage: "walking",
            progressPct: 15,
            currentPath: full
          });
        }
      } catch {
      }
    }
  }
  if (cancelled) {
    parentPort?.postMessage({ scanId: data.scanId, stage: "cancelled", progressPct: 0, currentPath: "", groups: [] });
    return;
  }
  const sizeBuckets = groupCandidatesBySize(candidates, data.minBytes);
  const partialList = [...sizeBuckets.values()].flat();
  let donePartial = 0;
  for (const item of partialList) {
    if (cancelled) break;
    try {
      item.partialHash = await partialHash(item.path, item.sizeBytes);
    } catch {
    }
    donePartial++;
    if (donePartial % 10 === 0 || donePartial === partialList.length) {
      parentPort?.postMessage({
        scanId: data.scanId,
        stage: "partial-hash",
        progressPct: 20 + Math.round(donePartial / Math.max(1, partialList.length) * 35),
        currentPath: item.path
      });
    }
  }
  if (cancelled) {
    parentPort?.postMessage({ scanId: data.scanId, stage: "cancelled", progressPct: 0, currentPath: "", groups: [] });
    return;
  }
  const partialBuckets = groupCandidatesByHash(partialList, "partialHash");
  const fullList = [...partialBuckets.values()].flat();
  let doneFull = 0;
  for (const item of fullList) {
    if (cancelled) break;
    try {
      item.fullHash = await fullHash(item.path);
    } catch {
    }
    doneFull++;
    parentPort?.postMessage({
      scanId: data.scanId,
      stage: "full-hash",
      progressPct: 55 + Math.round(doneFull / Math.max(1, fullList.length) * 45),
      currentPath: item.path
    });
  }
  if (cancelled) {
    parentPort?.postMessage({ scanId: data.scanId, stage: "cancelled", progressPct: 0, currentPath: "", groups: [] });
    return;
  }
  const groups = buildDuplicateGroups(fullList);
  parentPort?.postMessage({
    scanId: data.scanId,
    stage: "done",
    progressPct: 100,
    currentPath: "",
    groups
  });
}
run().catch((e) => {
  parentPort?.postMessage({
    scanId: workerData.scanId,
    stage: "error",
    progressPct: 0,
    currentPath: "",
    error: e instanceof Error ? e.message : String(e)
  });
});
//# sourceMappingURL=duplicateWorker.mjs.map
