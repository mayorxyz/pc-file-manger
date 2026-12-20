import {
  mockAboutInfo,
  mockAdminFeatures,
  mockDefaultExclusions,
  mockProtectedPaths,
} from '../mock/settings';
import { mockDelay } from './_delay';

export const settingsApi = {
  getProtectedPaths: () => mockDelay(mockProtectedPaths),
  getAdminFeatures: () => mockDelay(mockAdminFeatures),
  getDefaultExclusions: () => mockDelay(mockDefaultExclusions),
  getAboutInfo: () => mockDelay(mockAboutInfo),
};
