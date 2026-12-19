import {
  mockArrangeHistory,
  mockArrangePreview,
  mockArrangeRules,
  mockCollections,
  mockFileEntries,
  mockPhoneDevices,
  mockSavedSearches,
  mockTags,
  mockTransferJobs,
} from '../mock/files';
import { mockDelay } from './_delay';

export const filesApi = {
  listFiles: () => mockDelay(mockFileEntries),
  getSavedSearches: () => mockDelay(mockSavedSearches),
  getTags: () => mockDelay(mockTags),
  getCollections: () => mockDelay(mockCollections),
  getArrangeRules: () => mockDelay(mockArrangeRules),
  getArrangeRule: (id: string) => mockDelay(mockArrangeRules.find((r) => r.id === id) ?? mockArrangeRules[0]),
  getArrangePreview: () => mockDelay(mockArrangePreview),
  getArrangeHistory: () => mockDelay(mockArrangeHistory),
  getTransfers: () => mockDelay(mockTransferJobs),
  getPhoneDevices: () => mockDelay(mockPhoneDevices),
};
