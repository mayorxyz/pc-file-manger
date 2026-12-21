import {
  getMock5000Files,
  mockDevCaches,
  mockDrives,
  mockDuplicateGroups,
  mockFolderTree,
  mockJunkCategories,
  mockLargestFolders,
  mockRecycleItems,
  mockStorage30Days,
  mockStorageBreakdown,
} from '../mock/storage';
import { mockDelay } from './_delay';

export const storageApi = {
  getDrives: () => mockDelay(mockDrives),
  getDrive: (id: string) => mockDelay(mockDrives.find((d) => d.id === id) ?? mockDrives[0]),
  getStorage30Days: () => mockDelay(mockStorage30Days),
  getLargestFolders: () => mockDelay(mockLargestFolders),
  getFolderTree: () => mockDelay(mockFolderTree),
  getTopFiles: () => mockDelay(getMock5000Files(), 160),
  getJunkCategories: () => mockDelay(mockJunkCategories),
  getJunkCategory: (ruleId: string) => mockDelay(mockJunkCategories.find((j) => j.id === ruleId) ?? mockJunkCategories[0]),
  getDuplicateGroups: () => mockDelay(mockDuplicateGroups),
  getDuplicateGroup: (groupId: string) => mockDelay(mockDuplicateGroups.find((d) => d.id === groupId) ?? mockDuplicateGroups[0]),
  getDevCaches: () => mockDelay(mockDevCaches),
  getRecycleItems: () => mockDelay(mockRecycleItems),
  getStorageBreakdown: () => mockDelay(mockStorageBreakdown),
};
