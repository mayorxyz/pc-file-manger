import {
  mockArrangeHistory,
  mockArrangePreview,
  mockArrangeRules,
  mockCollections,
  mockExplorerMetadata,
  mockFileEntries,
  mockSavedSearches,
  mockTags,
  mockTransferJobs,
} from '../mock/files';
import { useVfsStore } from '../store/vfs';
import { useUiStore } from '../store/ui';
import { mockDelay } from './_delay';
import type { VfsNode } from '../types/vfs';

function isRemotePath(p: string): boolean {
  return (
    p.startsWith('\\\\') ||
    p.startsWith('Google Drive') ||
    p.startsWith('OneDrive') ||
    p.startsWith('Dropbox')
  );
}

async function waitVfsLatency(path: string): Promise<void> {
  const slow = useUiStore.getState().simulateSlowNetwork;
  if (slow) {
    await new Promise((r) => setTimeout(r, 650 + Math.random() * 250));
    return;
  }
  if (isRemotePath(path)) {
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 500));
    return;
  }
  await new Promise((r) => setTimeout(r, 40));
}

export const filesApi = {
  // Existing Files section APIs
  listFiles: () => mockDelay(mockFileEntries),
  getSavedSearches: () => mockDelay(mockSavedSearches),
  getTags: () => mockDelay(mockTags),
  getCollections: () => mockDelay(mockCollections),
  getArrangeRules: () => mockDelay(mockArrangeRules),
  getArrangeRule: (id: string) => mockDelay(mockArrangeRules.find((r) => r.id === id) ?? mockArrangeRules[0]),
  getArrangePreview: () => mockDelay(mockArrangePreview),
  getArrangeHistory: () => mockDelay(mockArrangeHistory),
  getTransfers: () => mockDelay(mockTransferJobs),
  getExplorerMetadata: () => mockDelay(mockExplorerMetadata),

  // UI-10 Virtual Filesystem async swap-point APIs
  async vfsList(folderPath: string, includeHidden = false): Promise<VfsNode[]> {
    await waitVfsLatency(folderPath);
    return useVfsStore.getState().listChildren(folderPath, includeHidden);
  },
  async testLocationConnection(host: string): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
    await new Promise((r) => setTimeout(r, 1200));
    if (host.trim().toLowerCase() === 'bad.host') {
      return { ok: false, error: 'Connection timed out: unable to reach host bad.host.' };
    }
    return { ok: true, latencyMs: Math.round(12 + Math.random() * 34) };
  },
  async computeHash(nodeId: string, algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'BLAKE3'): Promise<string> {
    await new Promise((r) => setTimeout(r, 550));
    const node = useVfsStore.getState().getById(nodeId);
    const seed = (node?.hash ?? 'a1b2c3d4e5f60718293a4b5c6d7e8f90').repeat(2);
    if (algo === 'MD5') return seed.slice(0, 32);
    if (algo === 'SHA-1') return seed.slice(4, 44);
    if (algo === 'BLAKE3') return seed.slice(8, 72);
    return seed.slice(0, 64);
  },
  async testArchiveIntegrity(archiveId: string): Promise<{ ok: boolean; message: string; details: string[] }> {
    await new Promise((r) => setTimeout(r, 700));
    const node = useVfsStore.getState().getById(archiveId);
    if (node?.corrupt || node?.name === 'broken_backup.zip') {
      return {
        ok: false,
        message: 'CRC error detected in 2 entries',
        details: [
          'snapshots/dump_07.sql — CRC32 mismatch (expected 0x8F41C20B, got 0x3A11D902)',
          'snapshots/dump_14.sql — Unexpected end of archive stream',
        ],
      };
    }
    return {
      ok: true,
      message: 'Integrity OK — no errors found',
      details: [`Verified ${node?.archiveEntriesCount ?? 0} entries in ${node?.name ?? 'archive'}.`],
    };
  },
};
