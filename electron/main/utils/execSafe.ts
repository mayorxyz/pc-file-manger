import { execFile } from 'node:child_process';
import { logger } from './logger';

export interface ExecResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  code: number | null;
  timedOut?: boolean;
  needsAdmin?: boolean;
}

const ACCESS_DENIED_RE = /access is denied|unauthorized|requires elevation|not permitted|eperm|eacces/i;

/**
 * Safely run a command with a hard timeout and zero-crash guarantee.
 */
export function execFileSafe(
  command: string,
  args: string[],
  timeoutMs = 8000,
): Promise<ExecResult> {
  return new Promise((resolve) => {
    try {
      execFile(
        command,
        args,
        {
          timeout: timeoutMs,
          windowsHide: true,
          maxBuffer: 8 * 1024 * 1024,
          encoding: 'utf8',
        },
        (error, stdout, stderr) => {
          const out = typeof stdout === 'string' ? stdout : String(stdout ?? '');
          const err = typeof stderr === 'string' ? stderr : String(stderr ?? '');
          if (error) {
            const timedOut = Boolean((error as NodeJS.ErrnoException & { killed?: boolean }).killed);
            const code = typeof (error as { code?: number }).code === 'number'
              ? (error as { code: number }).code
              : null;
            const needsAdmin = ACCESS_DENIED_RE.test(`${err}\n${error.message}`);
            logger.warn('execSafe', `${command} ${args.slice(0, 2).join(' ')} failed: ${error.message}`);
            resolve({ ok: false, stdout: out, stderr: err || error.message, code, timedOut, needsAdmin });
            return;
          }
          resolve({ ok: true, stdout: out, stderr: err, code: 0 });
        },
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logger.error('execSafe', `Spawn failed for ${command}: ${msg}`);
      resolve({ ok: false, stdout: '', stderr: msg, code: null });
    }
  });
}

/**
 * Execute a PowerShell command safely on Windows (returns failure cleanly on non-Windows).
 */
export async function runPowerShell(
  script: string,
  timeoutMs = 12000,
): Promise<ExecResult> {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      stdout: '',
      stderr: 'PowerShell is only available on Windows.',
      code: null,
    };
  }
  return execFileSafe(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    timeoutMs,
  );
}

/**
 * Helper to parse JSON output from PowerShell safely.
 */
export async function runPowerShellJson<T>(
  script: string,
  fallback: T,
  timeoutMs = 12000,
): Promise<{ data: T; ok: boolean; error?: string; needsAdmin?: boolean }> {
  const res = await runPowerShell(script, timeoutMs);
  if (!res.ok) {
    return { data: fallback, ok: false, error: res.stderr, needsAdmin: res.needsAdmin };
  }
  const trimmed = res.stdout.trim();
  if (!trimmed) return { data: fallback, ok: true };
  try {
    return { data: JSON.parse(trimmed) as T, ok: true };
  } catch (e) {
    logger.warn('execSafe', `JSON parse error from PowerShell: ${e instanceof Error ? e.message : String(e)}`);
    return { data: fallback, ok: false, error: 'Failed to parse system response' };
  }
}
