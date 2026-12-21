import fs from 'node:fs';
import path from 'node:path';

export interface LogEntry {
  time: string;
  level: 'info' | 'warn' | 'error';
  scope: string;
  message: string;
}

const MAX_IN_MEMORY = 500;
const logs: LogEntry[] = [];
let logFilePath: string | null = null;

export function initLogger(userDataPath: string): void {
  try {
    const dir = path.join(userDataPath, 'logs');
    fs.mkdirSync(dir, { recursive: true });
    logFilePath = path.join(dir, 'diskpilot.log');
  } catch {
    logFilePath = null;
  }
}

function write(level: LogEntry['level'], scope: string, message: string): void {
  const entry: LogEntry = {
    time: new Date().toISOString(),
    level,
    scope,
    message,
  };
  logs.push(entry);
  if (logs.length > MAX_IN_MEMORY) logs.shift();
  if (logFilePath) {
    try {
      fs.appendFile(
        logFilePath,
        `${entry.time} [${level.toUpperCase()}] [${scope}] ${message}\n`,
        () => {},
      );
    } catch {
      // Ignore file log errors so logging never crashes the app
    }
  }
}

export const logger = {
  info: (scope: string, message: string) => write('info', scope, message),
  warn: (scope: string, message: string) => write('warn', scope, message),
  error: (scope: string, message: string) => write('error', scope, message),
  list: (): LogEntry[] => [...logs].reverse(),
};
