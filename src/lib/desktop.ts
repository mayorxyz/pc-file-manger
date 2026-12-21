import type { ApiResult, DiskPilotDesktopApi } from '../../electron/shared/apiContract';

export const DESKTOP_REQUIRED_MESSAGE =
  'Desktop app required. Open DiskPilot on Windows to access live system data.';

export function isDesktopApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.api?.isDesktop);
}

export function getDesktopApi(): DiskPilotDesktopApi | null {
  if (typeof window === 'undefined') return null;
  return window.api?.isDesktop ? window.api : null;
}

/**
 * Unwrap an IPC ApiResult<T>. Returns `fallback` cleanly in browser mode or on IPC failure.
 */
export async function invokeOr<T>(
  call: (api: DiskPilotDesktopApi) => Promise<ApiResult<T>>,
  fallback: T,
): Promise<T> {
  const api = getDesktopApi();
  if (!api) return fallback;
  try {
    const res = await call(api);
    if (!res.ok || res.data === undefined) return fallback;
    return res.data;
  } catch {
    return fallback;
  }
}

/**
 * Unwrap an IPC ApiResult<T>, throwing a descriptive Error when unavailable or failed.
 */
export async function invokeStrict<T>(
  call: (api: DiskPilotDesktopApi) => Promise<ApiResult<T>>,
): Promise<T> {
  const api = getDesktopApi();
  if (!api) throw new Error(DESKTOP_REQUIRED_MESSAGE);
  const res = await call(api);
  if (!res.ok) {
    throw new Error(res.error || 'Operation failed');
  }
  return res.data as T;
}
