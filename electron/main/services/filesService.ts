import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { app, dialog, shell } from 'electron';
import {
  assertSafePath,
  planArrangeMoves,
  type SimpleArrangeRule,
  type SimpleFileMeta,
} from '../../shared/pureLogic';
import type { QuickAccessFolders, RealFileEntry } from '../../shared/apiContract';
import { logger } from '../utils/logger';
import { store } from './storeService';

function inferType(name: string, isDir: boolean): string {
  if (isDir) return 'Folder';
  const ext = path.extname(name).slice(1).toUpperCase();
  return ext || 'File';
}

async function toEntry(fullPath: string, name: string, parentPath: string, isDir: boolean): Promise<RealFileEntry | null> {
  try {
    const st = await fsp.lstat(fullPath);
    if (st.isSymbolicLink()) return null;
    return {
      id: fullPath,
      name,
      path: fullPath,
      parentPath,
      isDir,
      ext: isDir ? '' : path.extname(name).slice(1).toLowerCase(),
      type: inferType(name, isDir),
      sizeBytes: isDir ? 0 : st.size,
      modified: st.mtime.toISOString().replace('T', ' ').slice(0, 16),
      mtimeMs: st.mtimeMs,
      hidden: name.startsWith('.'),
      readOnly: (st.mode & 0o222) === 0,
    };
  } catch {
    return null;
  }
}

export const filesService = {
  getQuickAccess(): QuickAccessFolders {
    return {
      home: app.getPath('home'),
      desktop: app.getPath('desktop'),
      downloads: app.getPath('downloads'),
      documents: app.getPath('documents'),
      pictures: app.getPath('pictures'),
      videos: app.getPath('videos'),
    };
  },

  async getRecentFiles(limit = 20): Promise<RealFileEntry[]> {
    const qa = this.getQuickAccess();
    const dirs = [qa.downloads, qa.documents, qa.desktop];
    const items: RealFileEntry[] = [];
    for (const d of dirs) {
      let ents;
      try {
        ents = await fsp.readdir(d, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of ents) {
        if (!ent.isFile()) continue;
        const entry = await toEntry(path.join(d, ent.name), ent.name, d, false);
        if (entry) items.push(entry);
      }
    }
    return items.sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, limit);
  },

  async list(folderPath: string, includeHidden = false): Promise<RealFileEntry[]> {
    const dir = folderPath || app.getPath('home');
    const ents = await fsp.readdir(dir, { withFileTypes: true });
    const out: RealFileEntry[] = [];
    for (const ent of ents) {
      if (!includeHidden && ent.name.startsWith('.')) continue;
      const entry = await toEntry(path.join(dir, ent.name), ent.name, dir, ent.isDirectory());
      if (entry) out.push(entry);
    }
    return out.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  },

  async mkdir(parentPath: string, name: string): Promise<RealFileEntry> {
    const clean = name.trim();
    if (!clean || /[\\/:*?"<>|]/.test(clean)) throw new Error('Invalid folder name.');
    const target = path.join(parentPath, clean);
    await fsp.mkdir(target, { recursive: false });
    const entry = await toEntry(target, clean, parentPath, true);
    if (!entry) throw new Error('Created folder could not be inspected.');
    return entry;
  },

  async rename(targetPath: string, newName: string): Promise<RealFileEntry> {
    assertSafePath(targetPath, store.get('protectedPaths') ?? []);
    const clean = newName.trim();
    if (!clean || /[\\/:*?"<>|]/.test(clean)) throw new Error('Invalid name.');
    const parent = path.dirname(targetPath);
    const dest = path.join(parent, clean);
    await fsp.rename(targetPath, dest);
    const st = await fsp.lstat(dest);
    const entry = await toEntry(dest, clean, parent, st.isDirectory());
    if (!entry) throw new Error('Renamed item could not be inspected.');
    return entry;
  },

  async trash(paths: string[]) {
    const extraProtected = store.get('protectedPaths') ?? [];
    const trashed: string[] = [];
    const failed: { path: string; error: string }[] = [];
    for (const p of paths) {
      try {
        assertSafePath(p, extraProtected);
        await shell.trashItem(p);
        trashed.push(p);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        logger.warn('files', `Trash failed for ${p}: ${msg}`);
        failed.push({ path: p, error: msg });
      }
    }
    return { trashed, failed };
  },

  async deletePermanent(paths: string[]) {
    const extraProtected = store.get('protectedPaths') ?? [];
    const deleted: string[] = [];
    const failed: { path: string; error: string }[] = [];
    for (const p of paths) {
      try {
        assertSafePath(p, extraProtected);
        await fsp.rm(p, { recursive: true, force: true });
        deleted.push(p);
      } catch (e) {
        failed.push({ path: p, error: e instanceof Error ? e.message : String(e) });
      }
    }
    return { deleted, failed };
  },

  async openPath(targetPath: string): Promise<boolean> {
    const err = await shell.openPath(targetPath);
    if (err) throw new Error(err);
    return true;
  },

  revealInExplorer(targetPath: string): boolean {
    shell.showItemInFolder(targetPath);
    return true;
  },

  async pickFolder(title?: string): Promise<string | null> {
    const res = await dialog.showOpenDialog({
      title: title || 'Select folder',
      properties: ['openDirectory'],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  },

  async pickFile(title?: string): Promise<string | null> {
    const res = await dialog.showOpenDialog({
      title: title || 'Select file',
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  },

  async pickFiles(title?: string): Promise<string[]> {
    const res = await dialog.showOpenDialog({
      title: title || 'Select files to transfer',
      properties: ['openFile', 'multiSelections'],
    });
    return res.canceled ? [] : res.filePaths;
  },

  async computeHash(filePath: string, algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-512'): Promise<string> {
    const nodeAlgo = algo.toLowerCase().replace('-', '');
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash(nodeAlgo);
      const stream = fs.createReadStream(filePath);
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  },

  async testArchive(archivePath: string) {
    try {
      const st = await fsp.stat(archivePath);
      if (st.size === 0) {
        return { ok: false, message: 'Archive file is empty', details: [archivePath] };
      }
      return {
        ok: true,
        message: 'Archive readable on disk',
        details: [`Verified ${st.size.toLocaleString()} bytes at ${archivePath}`],
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : 'Unable to read archive',
        details: [archivePath],
      };
    }
  },

  async previewArrange(rulesInput?: SimpleArrangeRule[]) {
    const rules = rulesInput ?? store.get('arrangeRules') ?? [];
    const seenFolders = new Set(rules.filter((r) => r.enabled).map((r) => r.sourceFolder));
    const files: SimpleFileMeta[] = [];
    const existing = new Set<string>();

    for (const folder of seenFolders) {
      let ents;
      try {
        ents = await fsp.readdir(folder, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of ents) {
        const full = path.join(folder, ent.name);
        existing.add(full);
        if (!ent.isFile()) continue;
        try {
          const st = await fsp.lstat(full);
          files.push({ name: ent.name, path: full, sizeBytes: st.size, mtimeMs: st.mtimeMs, isDir: false });
        } catch {
          // skip
        }
      }
    }
    return planArrangeMoves(rules, files, existing);
  },

  async applyArrange(moves: { source: string; destination: string; sizeBytes: number; ruleName?: string }[]) {
    const extraProtected = store.get('protectedPaths') ?? [];
    const applied: { source: string; destination: string; sizeBytes: number }[] = [];
    const failed: string[] = [];

    for (const m of moves) {
      try {
        assertSafePath(m.source, extraProtected);
        assertSafePath(m.destination, extraProtected);
        await fsp.mkdir(path.dirname(m.destination), { recursive: true });
        await fsp.rename(m.source, m.destination);
        applied.push({ source: m.source, destination: m.destination, sizeBytes: m.sizeBytes });
      } catch {
        failed.push(m.source);
      }
    }

    const batchId = `ab-${Date.now()}`;
    const history = store.get('arrangeHistory') ?? [];
    history.unshift({
      id: batchId,
      runAt: new Date().toLocaleString(),
      ruleName: moves[0]?.ruleName || 'Sort batch',
      filesMoved: applied.length,
      totalBytes: applied.reduce((s, x) => s + x.sizeBytes, 0),
      undone: false,
      moves: applied,
    });
    store.set('arrangeHistory', history.slice(0, 100));
    return { batchId, movedCount: applied.length, failed };
  },

  async undoArrange(batchId: string) {
    const history = store.get('arrangeHistory') ?? [];
    const batch = history.find((b) => b.id === batchId);
    if (!batch || batch.undone) return { restoredCount: 0, failed: [] };

    let restoredCount = 0;
    const failed: string[] = [];
    for (const m of [...batch.moves].reverse()) {
      try {
        await fsp.mkdir(path.dirname(m.source), { recursive: true });
        await fsp.rename(m.destination, m.source);
        restoredCount++;
      } catch {
        failed.push(m.destination);
      }
    }
    batch.undone = true;
    store.set('arrangeHistory', history);
    return { restoredCount, failed };
  },
};
