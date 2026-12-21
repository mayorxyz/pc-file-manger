import {
  mockAppHistory,
  mockPerfHardwareSpecs,
  mockProcesses,
  mockServices,
  mockScreenTimeApps,
  mockScreenTimeDays,
  mockStartupEntries,
  mockUserSessions,
} from '../mock/perf';
import { mockDelay } from './_delay';

export const perfApi = {
  getProcesses: () => mockDelay(mockProcesses),
  getProcess: (pid: number) => mockDelay(mockProcesses.find((p) => p.pid === pid) ?? mockProcesses[0]),
  getAppHistory: () => mockDelay(mockAppHistory),
  getScreenTime: () => mockDelay({ days: mockScreenTimeDays, apps: mockScreenTimeApps }),
  getStartup: () => mockDelay(mockStartupEntries),
  getUsers: () => mockDelay(mockUserSessions),
  getServices: () => mockDelay(mockServices),
  getService: (name: string) => mockDelay(mockServices.find((s) => s.name === name) ?? mockServices[0]),
  getHardwareSpecs: () => mockDelay(mockPerfHardwareSpecs),
};
