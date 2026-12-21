import path from 'node:path';

/**
 * Normalize a Windows or POSIX file path for case-insensitive comparisons.
 */
export function normalizePathForCompare(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  // Normalize slashes to backslashes when dealing with Windows drive paths or UNC paths
  const isWin = /^[a-zA-Z]:/.test(trimmed) || trimmed.startsWith('\\\\');
  if (isWin) {
    return trimmed.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
  }
  return path.normalize(trimmed).replace(/\/+$/, '').toLowerCase();
}

/**
 * Default protected system paths that destructive actions must never touch.
 */
export const DEFAULT_PROTECTED_PREFIXES = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\programdata\\microsoft',
  'c:\\system volume information',
  'c:\\$recycle.bin',
  'c:\\recovery',
  'c:\\boot',
  'c:\\efi',
  'c:\\pagefile.sys',
  'c:\\hiberfil.sys',
  'c:\\swapfile.sys',
  '/System',
  '/bin',
  '/sbin',
  '/usr',
  '/etc',
  '/proc',
  '/sys',
  '/dev',
];

/**
 * Returns true if the target path is a protected OS/system path or root drive.
 */
export function isProtectedPath(
  targetPath: string,
  extraProtected: string[] = [],
): boolean {
  const norm = normalizePathForCompare(targetPath);
  if (!norm) return true;

  // Block drive roots like "c:" or "/"
  if (/^[a-z]:$/i.test(norm) || norm === '/' || norm === '\\') {
    return true;
  }

  const allPrefixes = [...DEFAULT_PROTECTED_PREFIXES, ...extraProtected];
  for (const raw of allPrefixes) {
    const prefix = normalizePathForCompare(raw);
    if (!prefix) continue;
    const sep = prefix.includes('\\') ? '\\' : '/';
    if (norm === prefix || norm.startsWith(prefix + sep)) {
      return true;
    }
  }
  return false;
}

/**
 * Throws a descriptive error if a destructive operation targets a protected path.
 */
export function assertSafePath(
  targetPath: string,
  extraProtected: string[] = [],
): void {
  if (isProtectedPath(targetPath, extraProtected)) {
    throw new Error(`Refused to modify protected system path: ${targetPath}`);
  }
}

/**
 * Returns true if targetPath is inside any user-configured exclusion prefix.
 */
export function isExcludedPath(
  targetPath: string,
  exclusions: string[],
): boolean {
  const norm = normalizePathForCompare(targetPath);
  if (!norm) return false;
  for (const ex of exclusions) {
    const prefix = normalizePathForCompare(ex);
    if (!prefix) continue;
    const sep = prefix.includes('\\') ? '\\' : '/';
    if (norm === prefix || norm.startsWith(prefix + sep)) {
      return true;
    }
  }
  return false;
}

/* ───────────────────────── Arrange Rules (Pure Logic) ───────────────────────── */

export interface SimpleArrangeCondition {
  id: string;
  field: 'extension' | 'size' | 'name' | 'ageDays';
  operator: 'is' | 'contains' | 'gt' | 'lt';
  value: string;
}

export interface SimpleArrangeRule {
  id: string;
  name: string;
  enabled: boolean;
  sourceFolder: string;
  conditions: SimpleArrangeCondition[];
  destinationTemplate: string;
  conflictPolicy: 'rename' | 'skip' | 'overwrite_older';
}

export interface SimpleFileMeta {
  name: string;
  path: string;
  sizeBytes: number;
  mtimeMs: number;
  isDir: boolean;
}

export interface PlannedMove {
  ruleId: string;
  ruleName: string;
  source: string;
  destination: string;
  sizeBytes: number;
  conflict: boolean;
  conflictPolicy: 'rename' | 'skip' | 'overwrite_older';
}

function parseSizeBytes(raw: string): number {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb|tb)?$/i);
  if (!m) return Number(raw) || 0;
  const val = Number(m[1]);
  const unit = (m[2] ?? 'b').toLowerCase();
  const mult: Record<string, number> = {
    b: 1,
    kb: 1024,
    mb: 1024 ** 2,
    gb: 1024 ** 3,
    tb: 1024 ** 4,
  };
  return val * (mult[unit] ?? 1);
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx <= 0 || idx === filename.length - 1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function matchesArrangeCondition(
  file: SimpleFileMeta,
  cond: SimpleArrangeCondition,
  nowMs = Date.now(),
): boolean {
  if (file.isDir) return false;
  const rawVal = cond.value.trim();
  if (!rawVal) return false;

  switch (cond.field) {
    case 'extension': {
      const ext = getExtension(file.name);
      const allowed = rawVal
        .split(',')
        .map((s) => s.trim().replace(/^\./, '').toLowerCase())
        .filter(Boolean);
      if (cond.operator === 'is') return allowed.includes(ext);
      if (cond.operator === 'contains') return allowed.some((a) => ext.includes(a));
      return false;
    }
    case 'name': {
      const lower = file.name.toLowerCase();
      const needle = rawVal.toLowerCase();
      if (cond.operator === 'is') return lower === needle;
      if (cond.operator === 'contains') return lower.includes(needle);
      return false;
    }
    case 'size': {
      const threshold = parseSizeBytes(rawVal);
      if (cond.operator === 'gt') return file.sizeBytes > threshold;
      if (cond.operator === 'lt') return file.sizeBytes < threshold;
      if (cond.operator === 'is') return file.sizeBytes === threshold;
      return false;
    }
    case 'ageDays': {
      const ageDays = Math.max(0, (nowMs - file.mtimeMs) / 86_400_000);
      const target = Number(rawVal) || 0;
      if (cond.operator === 'gt') return ageDays > target;
      if (cond.operator === 'lt') return ageDays < target;
      if (cond.operator === 'is') return Math.floor(ageDays) === Math.floor(target);
      return false;
    }
    default:
      return false;
  }
}

export function buildArrangeDestination(
  template: string,
  file: SimpleFileMeta,
  now = new Date(file.mtimeMs || Date.now()),
): string {
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const ext = getExtension(file.name) || 'other';
  const driveMatch = file.path.match(/^([a-zA-Z]:)/);
  const drive = driveMatch ? driveMatch[1].toUpperCase() : '';
  const sep = template.includes('\\') || /^[a-zA-Z]:/.test(template) ? '\\' : '/';

  const resolvedDir = template
    .replace(/\{year\}/g, year)
    .replace(/\{month\}/g, month)
    .replace(/\{ext\}/g, ext)
    .replace(/\{drive\}/g, drive)
    .replace(/[\\/]+$/, '');

  return `${resolvedDir}${sep}${file.name}`;
}

export function planArrangeMoves(
  rules: SimpleArrangeRule[],
  files: SimpleFileMeta[],
  existingPaths: Set<string>,
  nowMs = Date.now(),
): PlannedMove[] {
  const moves: PlannedMove[] = [];
  const usedSources = new Set<string>();
  const existingNorm = new Set([...existingPaths].map(normalizePathForCompare));

  for (const rule of rules) {
    if (!rule.enabled || rule.conditions.length === 0) continue;
    const srcNorm = normalizePathForCompare(rule.sourceFolder);

    for (const file of files) {
      if (file.isDir) continue;
      const fNorm = normalizePathForCompare(file.path);
      if (usedSources.has(fNorm)) continue;
      // Ensure file is directly under sourceFolder (or nested within it)
      const sep = srcNorm.includes('\\') ? '\\' : '/';
      if (!fNorm.startsWith(srcNorm + sep)) continue;

      const allMatch = rule.conditions.every((c) =>
        matchesArrangeCondition(file, c, nowMs),
      );
      if (!allMatch) continue;

      const destination = buildArrangeDestination(rule.destinationTemplate, file);
      const destNorm = normalizePathForCompare(destination);
      if (destNorm === fNorm) continue;

      usedSources.add(fNorm);
      moves.push({
        ruleId: rule.id,
        ruleName: rule.name,
        source: file.path,
        destination,
        sizeBytes: file.sizeBytes,
        conflict: existingNorm.has(destNorm),
        conflictPolicy: rule.conflictPolicy,
      });
    }
  }

  return moves;
}

/* ───────────────────────── Duplicate Grouping (Pure Logic) ───────────────────────── */

export interface HashedFileCandidate {
  path: string;
  sizeBytes: number;
  mtimeMs: number;
  partialHash?: string;
  fullHash?: string;
}

/**
 * Step 1 of duplicate scan: keep only size buckets with 2+ files (and size > 0).
 */
export function groupCandidatesBySize(
  files: HashedFileCandidate[],
  minBytes = 1,
): Map<number, HashedFileCandidate[]> {
  const buckets = new Map<number, HashedFileCandidate[]>();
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

/**
 * Step 2: keep only partial-hash buckets with 2+ files.
 */
export function groupCandidatesByHash(
  files: HashedFileCandidate[],
  key: 'partialHash' | 'fullHash',
): Map<string, HashedFileCandidate[]> {
  const buckets = new Map<string, HashedFileCandidate[]>();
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

export interface DuplicateGroupResult {
  id: string;
  hash: string;
  sizeBytes: number;
  reclaimableBytes: number;
  files: HashedFileCandidate[];
}

/**
 * Produces ranked duplicate groups from fully hashed candidates, keeping the oldest file as original.
 */
export function buildDuplicateGroups(
  candidates: HashedFileCandidate[],
): DuplicateGroupResult[] {
  const grouped = groupCandidatesByHash(candidates, 'fullHash');
  const results: DuplicateGroupResult[] = [];

  for (const [, files] of grouped.entries()) {
    const sorted = [...files].sort((a, b) => a.mtimeMs - b.mtimeMs);
    const sizeBytes = sorted[0].sizeBytes;
    const hash = sorted[0].fullHash ?? '';
    results.push({
      id: `dup-${hash.slice(0, 12)}-${sizeBytes}`,
      hash,
      sizeBytes,
      reclaimableBytes: sizeBytes * (sorted.length - 1),
      files: sorted,
    });
  }

  return results.sort((a, b) => b.reclaimableBytes - a.reclaimableBytes);
}

/* ───────────────────────── Storage Forecast Regression (Pure Logic) ───────────────────────── */

export interface DiskHistorySample {
  timestampMs: number;
  usedGB: number;
  totalGB: number;
}

export interface ForecastResult {
  slopeGBPerDay: number;
  interceptGB: number;
  currentUsedGB: number;
  totalGB: number;
  daysUntilFull: number | null;
  projectedDateIso: string | null;
  confidence: 'low' | 'medium' | 'high';
  points: { dayOffset: number; label: string; actualGB?: number; forecastGB: number }[];
}

/**
 * Simple ordinary-least-squares linear regression over real disk usage history.
 */
export function computeStorageForecast(
  samples: DiskHistorySample[],
  horizonDays = 90,
): ForecastResult {
  if (samples.length === 0) {
    return {
      slopeGBPerDay: 0,
      interceptGB: 0,
      currentUsedGB: 0,
      totalGB: 0,
      daysUntilFull: null,
      projectedDateIso: null,
      confidence: 'low',
      points: [],
    };
  }

  const sorted = [...samples].sort((a, b) => a.timestampMs - b.timestampMs);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const t0 = first.timestampMs;

  if (sorted.length === 1) {
    return {
      slopeGBPerDay: 0,
      interceptGB: last.usedGB,
      currentUsedGB: last.usedGB,
      totalGB: last.totalGB,
      daysUntilFull: null,
      projectedDateIso: null,
      confidence: 'low',
      points: [
        {
          dayOffset: 0,
          label: 'Today',
          actualGB: Number(last.usedGB.toFixed(2)),
          forecastGB: Number(last.usedGB.toFixed(2)),
        },
      ],
    };
  }

  const xs = sorted.map((s) => (s.timestampMs - t0) / 86_400_000);
  const ys = sorted.map((s) => s.usedGB);
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    num += dx * (ys[i] - meanY);
    den += dx * dx;
  }

  const slope = den > 0 ? num / den : 0;
  const intercept = meanY - slope * meanX;
  const lastX = xs[n - 1];

  let daysUntilFull: number | null = null;
  let projectedDateIso: string | null = null;
  if (slope > 0.01 && last.totalGB > last.usedGB) {
    daysUntilFull = Math.ceil((last.totalGB - last.usedGB) / slope);
    projectedDateIso = new Date(
      last.timestampMs + daysUntilFull * 86_400_000,
    ).toISOString();
  }

  const confidence: 'low' | 'medium' | 'high' =
    n >= 14 && lastX >= 7 ? 'high' : n >= 5 && lastX >= 2 ? 'medium' : 'low';

  const points: ForecastResult['points'] = [];
  const step = Math.max(1, Math.round(horizonDays / 12));
  for (let d = 0; d <= horizonDays; d += step) {
    const projected = Math.max(0, Math.min(last.totalGB * 1.1, last.usedGB + slope * d));
    const date = new Date(last.timestampMs + d * 86_400_000);
    points.push({
      dayOffset: d,
      label: d === 0 ? 'Today' : `${date.getMonth() + 1}/${date.getDate()}`,
      actualGB: d === 0 ? Number(last.usedGB.toFixed(2)) : undefined,
      forecastGB: Number(projected.toFixed(2)),
    });
  }

  return {
    slopeGBPerDay: Number(slope.toFixed(3)),
    interceptGB: Number(intercept.toFixed(3)),
    currentUsedGB: Number(last.usedGB.toFixed(2)),
    totalGB: Number(last.totalGB.toFixed(2)),
    daysUntilFull,
    projectedDateIso,
    confidence,
    points,
  };
}
