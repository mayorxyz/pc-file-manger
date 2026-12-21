import type { ApiResult, DiskPilotDesktopApi } from '../../electron/shared/apiContract';

export const DESKTOP_REQUIRED_MESSAGE =
  'Desktop app required. Open DiskPilot on Windows to access live system data.';

export interface RendererIpcError {
  time: string;
  message: string;
  needsAdmin?: boolean;
}

const MAX_ERRORS = 50;
const recentErrors: RendererIpcError[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  for (const cb of listeners) cb();
}

export function recordIpcError(message: string, needsAdmin?: boolean): void {
  const entry: RendererIpcError = {
    time: new Date().toISOString(),
    message,
    needsAdmin,
  };
  recentErrors.unshift(entry);
  if (recentErrors.length > MAX_ERRORS) recentErrors.pop();
  console.error('[DiskPilot IPC]', message);
  notify();
}

export function getLastIpcError(): RendererIpcError | null {
  return recentErrors[0] ?? null;
}

export function getRecentIpcErrors(): RendererIpcError[] {
  return [...recentErrors];
}

export function clearIpcErrors(): void {
  recentErrors.length = 0;
  notify();
}

export function subscribeIpcErrors(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isDesktopApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.api?.isDesktop);
}

export function getDesktopApi(): DiskPilotDesktopApi | null {
  if (typeof window === 'undefined') return null;
  return window.api?.isDesktop ? window.api : null;
}

/**
 * Unwrap an IPC ApiResult<T>. Logs and surfaces IPC errors instead of silently swallowing them.
 */
export async function invokeOr<T>(
  call: (api: DiskPilotDesktopApi) => Promise<ApiResult<T>>,
  fallback: T,
  label?: string,
): Promise<T> {
  const api = getDesktopApi();
  if (!api) return fallback;
  try {
    const res = await call(api);
    if (!res || typeof res !== 'object') {
      recordIpcError(`${label ? `${label}: ` : ''}Invalid IPC response`);
      return fallback;
    }
    if (!res.ok) {
      recordIpcError(
        `${label ? `${label}: ` : ''}${res.error || 'IPC call returned ok=false'}`,
        res.needsAdmin,
      );
      return fallback;
    }
    if (res.data === undefined) return fallback;
    return res.data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordIpcError(`${label ? `${label}: ` : ''}${msg}`);
    return fallback;
  }
}

/**
 * Unwrap an IPC ApiResult<T>, throwing a descriptive Error when unavailable or failed.
 */
export async function invokeStrict<T>(
  call: (api: DiskPilotDesktopApi) => Promise<ApiResult<T>>,
  label?: string,
): Promise<T> {
  const api = getDesktopApi();
  if (!api) throw new Error(DESKTOP_REQUIRED_MESSAGE);
  try {
    const res = await call(api);
    if (!res.ok) {
      const msg = res.error || 'Operation failed';
      recordIpcError(`${label ? `${label}: ` : ''}${msg}`, res.needsAdmin);
      throw new Error(msg);
    }
    return res.data as T;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordIpcError(`${label ? `${label}: ` : ''}${msg}`);
    throw err;
  }
}
