import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Monitor, X } from 'lucide-react';
import {
  clearIpcErrors,
  getLastIpcError,
  isDesktopApp,
  subscribeIpcErrors,
  type RendererIpcError,
} from '../../lib/desktop';
import { Button } from '../ui';

export function DesktopRequiredBanner() {
  const navigate = useNavigate();
  const [lastError, setLastError] = useState<RendererIpcError | null>(() => getLastIpcError());

  useEffect(() => {
    return subscribeIpcErrors(() => setLastError(getLastIpcError()));
  }, []);

  if (!isDesktopApp()) {
    const preloadErr = typeof window !== 'undefined' ? window.__diskpilotPreload?.error : null;
    return (
      <div
        role="status"
        className="mb-4 flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-[12.5px] text-[var(--text-secondary)]"
      >
        <Monitor size={16} className="shrink-0 text-[var(--text-primary)]" />
        <div className="min-w-0 flex-1">
          <span className="font-medium text-[var(--text-primary)]">Desktop app required.</span>{' '}
          {preloadErr
            ? `Preload failed to expose window.api: ${preloadErr}`
            : 'This browser preview cannot read files, processes, hardware, or Windows settings. Open the packaged DiskPilot Windows app for live data.'}
        </div>
      </div>
    );
  }

  if (!lastError) return null;

  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-[var(--status-crit-border)] bg-[var(--status-crit-bg)] px-4 py-2.5 text-[12px] text-[var(--status-crit)]"
    >
      <AlertTriangle size={15} className="shrink-0" />
      <div className="min-w-0 flex-1 break-words">
        <span className="font-medium">IPC error:</span>{' '}
        <span className="font-mono text-[11px]">{lastError.message}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button size="sm" variant="secondary" onClick={() => navigate('/settings/diagnostics')}>
          Diagnostics
        </Button>
        <button
          type="button"
          onClick={clearIpcErrors}
          aria-label="Dismiss IPC error"
          className="p-1 rounded hover:bg-[var(--bg-surface-hover)] cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
