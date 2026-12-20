import type { HashAlgorithm, IntegrityCheckRecord } from '../types';
import { MB } from '../lib/format';

export const mockIntegritySampleFiles: { name: string; path: string; sizeBytes: number }[] = [
  { name: 'ubuntu-24.04.1-desktop-amd64.iso', path: 'C:\\Users\\Mayor\\Downloads\\ubuntu-24.04.1-desktop-amd64.iso', sizeBytes: 5840 * MB },
  { name: 'VSCodeUserSetup-x64-1.96.exe', path: 'C:\\Users\\Mayor\\Downloads\\VSCodeUserSetup-x64-1.96.exe', sizeBytes: 102 * MB },
  { name: 'DiskPilot-Portable-2.4.zip', path: 'C:\\Users\\Mayor\\Downloads\\DiskPilot-Portable-2.4.zip', sizeBytes: 48 * MB },
];

export const mockIntegrityHistory: IntegrityCheckRecord[] = [
  {
    id: 'chk-1',
    fileName: 'ubuntu-24.04.1-desktop-amd64.iso',
    filePath: 'C:\\Users\\Mayor\\Downloads\\ubuntu-24.04.1-desktop-amd64.iso',
    sizeBytes: 5840 * MB,
    algorithm: 'SHA-256',
    calculatedHash: 'c396e956a9f52c418397867d1ea5c0cf11d8d20898766a3c8e420b4f2d198a31',
    expectedHash: 'c396e956a9f52c418397867d1ea5c0cf11d8d20898766a3c8e420b4f2d198a31',
    verdict: 'Match',
    checkedAt: 'Today, 09:14',
  },
  {
    id: 'chk-2',
    fileName: 'driver-pack-unofficial.exe',
    filePath: 'C:\\Users\\Mayor\\Downloads\\driver-pack-unofficial.exe',
    sizeBytes: 214 * MB,
    algorithm: 'SHA-256',
    calculatedHash: 'a84f91d20e3c7b55f09c41e27b8a36d9102fe4c7b3a8d19e52f0c6b7a41d8802',
    expectedHash: 'a84f91d20e3c7b55f09c41e27b8a36d9102fe4c7b3a8d19e52f0c6b7a41d8899',
    verdict: 'Mismatch',
    checkedAt: 'Yesterday, 22:41',
  },
  {
    id: 'chk-3',
    fileName: 'quarterly-report-backup.7z',
    filePath: 'C:\\Users\\Mayor\\Documents\\quarterly-report-backup.7z',
    sizeBytes: 64 * MB,
    algorithm: 'SHA-1',
    calculatedHash: '7f2e91b4c08d3a5e6b12f94c8a70d1e5b3f29a84',
    verdict: 'Calculated',
    checkedAt: '2026-12-18 16:05',
  },
  {
    id: 'chk-4',
    fileName: 'DiskPilot-Portable-2.4.zip',
    filePath: 'C:\\Users\\Mayor\\Downloads\\DiskPilot-Portable-2.4.zip',
    sizeBytes: 48 * MB,
    algorithm: 'MD5',
    calculatedHash: '5d41402abc4b2a76b9719d911017c592',
    expectedHash: '5d41402abc4b2a76b9719d911017c592',
    verdict: 'Match',
    checkedAt: '2026-12-17 11:28',
  },
];

const HASH_LENGTH: Record<HashAlgorithm, number> = {
  'SHA-256': 64,
  'SHA-1': 40,
  MD5: 32,
};

/** Deterministic simulated digest so re-checking the same file+algorithm yields the same hash. */
export function computeSimulatedHash(seed: string, algorithm: HashAlgorithm): string {
  const known = mockIntegrityHistory.find(
    (r) =>
      r.algorithm === algorithm &&
      (r.filePath.toLowerCase() === seed.toLowerCase() || r.fileName.toLowerCase() === seed.toLowerCase()),
  );
  if (known) return known.calculatedHash;

  const targetLen = HASH_LENGTH[algorithm];
  const input = `${algorithm}::${seed.toLowerCase()}`;
  let h = 2166136261;
  let out = '';
  let salt = 0;
  while (out.length < targetLen) {
    h ^= input.charCodeAt(salt % input.length) + salt * 31;
    h = Math.imul(h, 16777619) >>> 0;
    out += h.toString(16).padStart(8, '0');
    salt += 1;
  }
  return out.slice(0, targetLen);
}
