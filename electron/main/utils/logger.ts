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
let logDirPath: string | null = null;
let logFilePath: string | null = null;
let lastErrorEntry: { time: string; scope: string; message: string } | null = null;

export function initLogger(userDataPath: string): void {
  try {
    const dir = path.join(userDataPath, 'logs');
    fs.mkdirSync(dir, { recursive: true });
    logDirPath = dir;
    logFilePath = path.join(dir, 'main.log');
  } catch {
    logDirPath = null;
    logFilePath = null;
  }
}

export function getLogFilePath(): string | null {
  return logFilePath;
}

export function getLogDir(): string | null {
  return logDirPath;
}

export function getLastError(): { time: string; scope: string; message: string } | null {
  return lastErrorEntry;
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
  if (level === 'error') {
    lastErrorEntry = { time: entry.time, scope: entry.scope, message: entry.message };
  }
  const line = `${entry.time} [${level.toUpperCase()}] [${scope}] ${message}\n`;
  if (level === 'error') {
    console.error(line.trimEnd());
  } else if (level === 'warn') {
    console.warn(line.trimEnd());
  }
  if (logFilePath) {
    try {
      // Use appendFileSync for error entries so crash/preload diagnostics are flushed immediately
      if (level === 'error') {
        fs.appendFileSync(logFilePath, line, 'utf8');
      } else {
        fs.appendFile(logFilePath, line, () => {});
      }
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
