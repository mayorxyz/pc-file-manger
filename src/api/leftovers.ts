import { mockLeftoverGroups, mockLeftoverItems } from '../mock/leftovers';
import { mockDelay } from './_delay';

export const leftoversApi = {
  getGroups: () => mockDelay(mockLeftoverGroups.map((g) => ({ ...g }))),
  getItems: () => mockDelay(mockLeftoverItems.map((item) => ({ ...item }))),
};
