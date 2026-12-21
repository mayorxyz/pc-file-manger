import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { app, shell } from 'electron';
import si from 'systeminformation';
import {
  assertSafePath,
  computeStorageForecast,
  isProtectedPath,
} from '../../shared/pureLogic';
import { runPowerShell, runPowerShellJson } from '../utils/execSafe';
import { logger } from '../utils/logger';
import { store } from './storeService';

async function folderSizeFast(dirPath: string, maxFiles = 2000): Promise<{ bytes: number; count: number; skipped: number }> {
  let bytes = 0;
  let count = 0;
  let skipped = 0;
  const stack: string[] = [dirPath];
  while (stack.length > 0 && count < maxFiles) {
    const cur = stack.pop()!;
    let entries;
    try {
      entries = await fsp.readdir(cur, { withFileTypes: true });
    } catch {
      skipped++;
      continue;
    }
    for (const ent of entries) {
      if (count >= maxFiles) break;
      const full = path.join(cur, ent.name);
      if (ent.isDirectory() && !ent.isSymbolicLink()) {
        stack.push(full);
      } else if (ent.isFile()) {
        try {
          const st = await fsp.lstat(full);
          bytes += st.size;
          count++;
        } catch {
          skipped++;
        }
      }
    }
  }
  return { bytes, count, skipped };
}

function getJunkPaths(): { id: string; name: string; description: string; risk: 'Safe' | 'Review'; paths: string[] }[] {
  const localAppData = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local');
  const winDir = process.env.WINDIR ?? 'C:\\Windows';
  const temp = os.tmpdir();
  return [
    {
      id: 'junk-user-temp',
      name: 'User temporary files',
      description: 'Temporary files created by applications in your user profile.',
      risk: 'Safe',
      paths: [temp],
    },
    {
      id: 'junk-win-temp',
      name: 'Windows temporary files',
      description: 'System temporary files in Windows Temp (may need admin rights).',
      risk: 'Safe',
      paths: process.platform === 'win32' ? [path.join(winDir, 'Temp')] : [],
    },
    {
      id: 'junk-chrome-cache',
      name: 'Chrome cache',
      description: 'Cached images and web assets from Google Chrome.',
      risk: 'Safe',
      paths: [
        path.join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'Cache'),
      ],
    },
    {
      id: 'junk-edge-cache',
      name: 'Edge cache',
      description: 'Cached images and web assets from Microsoft Edge.',
      risk: 'Safe',
      paths: [
        path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'Cache'),
      ],
    },
    {
      id: 'junk-brave-cache',
      name: 'Brave cache',
      description: 'Cached images and web assets from Brave Browser.',
      risk: 'Safe',
      paths: [
        path.join(localAppData, 'BraveSoftware', 'Brave-Browser', 'User Data', 'Default', 'Cache'),
      ],
    },
  ];
}

export const storageService = {
  async getDrives() {
    const [fsSizes, layout] = await Promise.all([
      si.fsSize().catch(() => []),
      si.diskLayout().catch(() => []),
    ]);

    const drives = fsSizes.map((f, i) => {
      const letterMatch = f.mount.match(/^([a-zA-Z]:)/);
      const letter = letterMatch ? letterMatch[1] : f.mount;
      const disk = layout[i] ?? layout[0];
      return {
        id: letter.toLowerCase().replace(/[^a-z0-9]/g, '') || `d${i}`,
        letter,
        label: f.fs || f.mount,
        mount: f.mount,
        fsType: f.type || 'Unknown',
        totalBytes: f.size || 0,
        usedBytes: f.used || 0,
        freeBytes: Math.max(0, (f.size || 0) - (f.used || 0)),
        health: 'Healthy',
        model: disk?.name || 'Local disk',
        interfaceType: disk?.interfaceType || disk?.type || 'Unknown',
        tempC: typeof disk?.temperature === 'number' ? disk.temperature : null,
      };
    });

    // Record daily disk history snapshot for real forecast regression
    if (drives.length > 0) {
      const sys = drives[0];
      const history = store.get('diskHistory') ?? [];
      const todayKey = new Date().toISOString().slice(0, 10);
      const existsIdx = history.findIndex(
        (h) => new Date(h.timestampMs).toISOString().slice(0, 10) === todayKey,
      );
      const sample = {
        timestampMs: Date.now(),
        usedGB: Number((sys.usedBytes / 1024 ** 3).toFixed(2)),
        totalGB: Number((sys.totalBytes / 1024 ** 3).toFixed(2)),
      };
      if (existsIdx >= 0) history[existsIdx] = sample;
      else history.push(sample);
      store.set('diskHistory', history.slice(-90));
    }

    return drives;
  },

  async getHistory30Days() {
    const history = store.get('diskHistory') ?? [];
    return history.slice(-30).map((h) => ({
      label: new Date(h.timestampMs).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      totalGB: h.usedGB,
      appsGB: 0,
      mediaGB: 0,
      systemGB: 0,
      otherGB: h.usedGB,
    }));
  },

  async getForecast(horizonDays = 90) {
    const history = store.get('diskHistory') ?? [];
    return computeStorageForecast(history, horizonDays);
  },

  async getLastAnalyzeResult() {
    return store.get('lastAnalyzeResult') ?? null;
  },

  async getBreakdown() {
    const last = store.get('lastAnalyzeResult') as { breakdown?: unknown[] } | null;
    return last?.breakdown ?? [];
  },

  async getLargestFolders() {
    const last = store.get('lastAnalyzeResult') as { largestFolders?: unknown[] } | null;
    return last?.largestFolders ?? [];
  },

  async scanJunk() {
    const defs = getJunkPaths();
    const results = [];
    for (const def of defs) {
      let bytes = 0;
      let fileCount = 0;
      const existingPaths: string[] = [];
      for (const p of def.paths) {
        try {
          await fsp.access(p);
          const stat = await folderSizeFast(p);
          bytes += stat.bytes;
          fileCount += stat.count;
          existingPaths.push(p);
        } catch {
          // Path missing or inaccessible
        }
      }
      results.push({
        id: def.id,
        name: def.name,
        description: def.description,
        risk: def.risk,
        sizeBytes: bytes,
        itemCount: fileCount,
        paths: existingPaths,
        selected: def.risk === 'Safe' && bytes > 0,
      });
    }
    return results;
  },

  async cleanJunk(categoryIds: string[], permanent = false) {
    const defs = getJunkPaths().filter((d) => categoryIds.includes(d.id));
    const extraProtected = store.get('protectedPaths') ?? [];
    let freedBytes = 0;
    let removedCount = 0;
    const skipped: string[] = [];

    for (const def of defs) {
      for (const dir of def.paths) {
        // Note: Windows Temp lives under C:\Windows\Temp; explicitly allow only that exact subpath when permanent/safe cleanup runs
        const isAllowedWinTemp = dir.toLowerCase().endsWith('\\windows\\temp');
        if (!isAllowedWinTemp && isProtectedPath(dir, extraProtected)) {
          skipped.push(dir);
          continue;
        }
        let entries;
        try {
          entries = await fsp.readdir(dir, { withFileTypes: true });
        } catch {
          skipped.push(dir);
          continue;
        }
        for (const ent of entries) {
          const full = path.join(dir, ent.name);
          try {
            const st = await fsp.lstat(full);
            if (permanent) {
              await fsp.rm(full, { recursive: true, force: true });
            } else {
              await shell.trashItem(full);
            }
            freedBytes += st.size;
            removedCount++;
          } catch {
            skipped.push(full);
          }
        }
      }
    }
    logger.info('cleanup', `Cleaned ${removedCount} items (${freedBytes} bytes), skipped ${skipped.length}`);
    return { freedBytes, removedCount, skipped };
  },

  async getDevCaches(rootPath?: string) {
    const base = rootPath || os.homedir();
    const targets = ['node_modules', '.cache', '.gradle', '.cargo', 'target', '__pycache__'];
    const found: { id: string; project: string; path: string; type: string; sizeBytes: number }[] = [];

    async function walk(dir: string, depth: number) {
      if (depth > 3) return;
      let entries;
      try {
        entries = await fsp.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const ent of entries) {
        if (!ent.isDirectory() || ent.isSymbolicLink()) continue;
        const full = path.join(dir, ent.name);
        if (targets.includes(ent.name)) {
          const sz = await folderSizeFast(full, 1500);
          found.push({
            id: full,
            project: path.basename(dir),
            path: full,
            type: ent.name,
            sizeBytes: sz.bytes,
          });
        } else if (!ent.name.startsWith('.') || ent.name === '.cache') {
          await walk(full, depth + 1);
        }
      }
    }

    await walk(base, 0);
    return found.sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, 50);
  },

  async listRecycleBin() {
    if (process.platform !== 'win32') return [];
    const script = `
$shell = New-Object -ComObject Shell.Application
$bin = $shell.Namespace(0xA)
$items = @()
foreach ($item in $bin.Items()) {
  $items += [PSCustomObject]@{ id = $item.Path; name = $item.Name; originalPath = $bin.GetDetailsOf($item, 1); sizeBytes = [int64]$item.Size; deletedAt = $bin.GetDetailsOf($item, 2) }
}
$items | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson<unknown>(script, [], 10000);
    return Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  },

  async emptyRecycleBin() {
    if (process.platform !== 'win32') {
      return { emptied: false, freedBytes: 0, error: 'Recycle Bin is only available on Windows.' };
    }
    const items = await this.listRecycleBin();
    const total = items.reduce((sum: number, it: unknown) => sum + Number((it as { sizeBytes?: number }).sizeBytes ?? 0), 0);
    const res = await runPowerShell('Clear-RecycleBin -Force -ErrorAction Stop', 15000);
    return { emptied: res.ok, freedBytes: res.ok ? total : 0, error: res.ok ? undefined : res.stderr, needsAdmin: res.needsAdmin };
  },

  async scanLeftovers() {
    // Compare %APPDATA%/%LOCALAPPDATA% folders against installed app names (Windows only)
    if (process.platform !== 'win32') return { groups: [], items: [] };
    const installedRes = await runPowerShellJson<unknown>(
      `Get-ItemProperty 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | Select-Object -ExpandProperty DisplayName | ConvertTo-Json -Compress`,
      [],
      10000,
    );
    const installedNames = (Array.isArray(installedRes.data) ? installedRes.data : [])
      .map((s) => String(s).toLowerCase());

    const roots = [
      process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
      process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'),
    ];
    const ignore = new Set(['microsoft', 'packages', 'temp', 'programs', 'cache', 'pip', 'npm', 'npm-cache']);
    const groups: unknown[] = [];
    const items: unknown[] = [];

    for (const root of roots) {
      let entries;
      try {
        entries = await fsp.readdir(root, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of entries) {
        if (!ent.isDirectory()) continue;
        const low = ent.name.toLowerCase();
        if (ignore.has(low) || low.length < 4) continue;
        const stillInstalled = installedNames.some((n) => n.includes(low) || low.includes(n));
        if (stillInstalled) continue;
        const full = path.join(root, ent.name);
        const sz = await folderSizeFast(full, 500);
        if (sz.bytes === 0) continue;
        const gid = `lo-grp-${low}`;
        if (!groups.some((g) => (g as { id: string }).id === gid)) {
          groups.push({ id: gid, appName: ent.name, totalBytes: sz.bytes, itemCount: 1 });
        }
        items.push({
          id: full,
          groupId: gid,
          appName: ent.name,
          type: 'Folder',
          path: full,
          sizeBytes: sz.bytes,
          risk: 'Review',
          selected: false,
        });
      }
    }
    return { groups, items: items.slice(0, 100) };
  },

  async cleanLeftovers(itemPaths: string[], backupRegistry = true) {
    const extraProtected = store.get('protectedPaths') ?? [];
    let freedBytes = 0;
    let removedCount = 0;
    const skipped: string[] = [];
    let backupPath: string | undefined;

    if (backupRegistry && process.platform === 'win32') {
      backupPath = path.join(app.getPath('documents'), `diskpilot-leftover-backup-${Date.now()}.txt`);
      await fsp.writeFile(backupPath, itemPaths.join('\n'), 'utf8').catch(() => {
        backupPath = undefined;
      });
    }

    for (const p of itemPaths) {
      try {
        assertSafePath(p, extraProtected);
        const st = await fsp.lstat(p);
        await shell.trashItem(p);
        freedBytes += st.size;
        removedCount++;
      } catch {
        skipped.push(p);
      }
    }
    return { freedBytes, removedCount, backupPath, skipped };
  },
};
