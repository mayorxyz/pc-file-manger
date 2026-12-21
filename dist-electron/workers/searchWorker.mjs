// electron/workers/searchWorker.ts
import fs from "node:fs/promises";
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

// electron/workers/searchWorker.ts
var cancelled = false;
parentPort?.on("message", (msg) => {
  if (msg === "cancel") cancelled = true;
});
function inferType(name, isDir) {
  if (isDir) return "Folder";
  const ext = path2.extname(name).slice(1).toUpperCase();
  return ext || "File";
}
async function run() {
  const data = workerData;
  const q = data.query.trim().toLowerCase();
  const extNeed = data.extFilter?.trim().replace(/^\./, "").toLowerCase() ?? "";
  const stack = [data.rootPath];
  let scanned = 0;
  let totalMatches = 0;
  let batch = [];
  const flush = (done = false, error) => {
    parentPort?.postMessage({
      scanId: data.scanId,
      done,
      cancelled,
      scannedCount: scanned,
      matches: batch,
      error
    });
    batch = [];
  };
  while (stack.length > 0 && !cancelled && totalMatches < data.maxResults) {
    const dir = stack.pop();
    if (isExcludedPath(dir, data.exclusions)) continue;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (cancelled || totalMatches >= data.maxResults) break;
      const full = path2.join(dir, ent.name);
      if (isExcludedPath(full, data.exclusions)) continue;
      scanned++;
      const isDir = ent.isDirectory();
      if (isDir && !ent.isSymbolicLink()) {
        stack.push(full);
      }
      const lower = ent.name.toLowerCase();
      const ext = path2.extname(ent.name).slice(1).toLowerCase();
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
            hidden: ent.name.startsWith("."),
            readOnly: (st.mode & 146) === 0
          });
          totalMatches++;
          if (batch.length >= 40) flush(false);
        } catch {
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
    scanId: workerData.scanId,
    done: true,
    cancelled,
    scannedCount: 0,
    matches: [],
    error: e instanceof Error ? e.message : String(e)
  });
});
//# sourceMappingURL=searchWorker.mjs.map
