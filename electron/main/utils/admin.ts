import { execFileSafe, runPowerShell } from './execSafe';
import { app } from 'electron';

let cachedElevated: boolean | null = null;

/**
 * Check whether the current process has Administrator privileges on Windows
 * (or root on POSIX).
 */
export async function isProcessElevated(): Promise<boolean> {
  if (cachedElevated !== null) return cachedElevated;
  if (process.platform !== 'win32') {
    cachedElevated = typeof process.getuid === 'function' ? process.getuid() === 0 : false;
    return cachedElevated;
  }
  const res = await execFileSafe('net', ['session'], 4000);
  cachedElevated = res.ok;
  return cachedElevated;
}

/**
 * Relaunches the current application with Windows UAC elevation prompt when requested by the user.
 */
export async function requestElevatedRelaunch(): Promise<{ ok: boolean; error?: string }> {
  if (process.platform !== 'win32') {
    return { ok: false, error: 'Admin elevation relaunch is only supported on Windows.' };
  }
  const exe = process.execPath.replace(/'/g, "''");
  const args = app.isPackaged ? '' : `-ArgumentList '${process.argv.slice(1).join(' ').replace(/'/g, "''")}'`;
  const script = `Start-Process -FilePath '${exe}' ${args} -Verb RunAs`;
  const res = await runPowerShell(script, 10000);
  if (!res.ok) {
    return { ok: false, error: res.stderr || 'Elevation canceled or denied' };
  }
  setTimeout(() => app.quit(), 400);
  return { ok: true };
}
