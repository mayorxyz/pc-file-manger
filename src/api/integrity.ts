import type { HashAlgorithm, IntegrityCheckRecord } from '../types';
import { invokeOr, invokeStrict } from '../lib/desktop';

export interface IntegritySampleFile {
  name: string;
  path: string;
  sizeBytes: number;
  note?: string;
}

export const integrityApi = {
  getHistory: (): Promise<IntegrityCheckRecord[]> =>
    invokeOr((api) => api.security.getIntegrityHistory() as Promise<{ ok: boolean; data?: IntegrityCheckRecord[] }>, []),
  getSampleFiles: (): Promise<IntegritySampleFile[]> => Promise.resolve([]),
  checkFile: async (params: {
    fileName: string;
    filePath: string;
    sizeBytes: number;
    algorithm: HashAlgorithm;
    expectedHash?: string;
  }): Promise<IntegrityCheckRecord> => {
    const res = await invokeStrict((api) =>
      api.security.checkIntegrity(params.filePath, params.algorithm, params.expectedHash),
    );
    return res as IntegrityCheckRecord;
  },
};
