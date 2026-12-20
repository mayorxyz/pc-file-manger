import {
  computeSimulatedHash,
  mockIntegrityHistory,
  mockIntegritySampleFiles,
} from '../mock/integrity';
import type { HashAlgorithm, IntegrityCheckRecord, IntegrityVerdict } from '../types';
import { mockDelay } from './_delay';

export const integrityApi = {
  getHistory: () => mockDelay(mockIntegrityHistory.map((r) => ({ ...r }))),
  getSampleFiles: () => mockDelay(mockIntegritySampleFiles.map((f) => ({ ...f }))),
  checkFile: async (params: {
    fileName: string;
    filePath: string;
    sizeBytes: number;
    algorithm: HashAlgorithm;
    expectedHash?: string;
  }): Promise<IntegrityCheckRecord> => {
    const calculatedHash = computeSimulatedHash(
      params.filePath || params.fileName,
      params.algorithm,
    );
    const trimmedExpected = params.expectedHash?.trim().toLowerCase() || undefined;
    const verdict: IntegrityVerdict = !trimmedExpected
      ? 'Calculated'
      : trimmedExpected === calculatedHash.toLowerCase()
        ? 'Match'
        : 'Mismatch';

    const now = new Date();
    const checkedAt = `Today, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    return mockDelay(
      {
        id: `chk-${Date.now()}`,
        fileName: params.fileName,
        filePath: params.filePath,
        sizeBytes: params.sizeBytes,
        algorithm: params.algorithm,
        calculatedHash,
        expectedHash: trimmedExpected,
        verdict,
        checkedAt,
      },
      260,
    );
  },
};
