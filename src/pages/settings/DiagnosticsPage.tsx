import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FolderOpen,
  RefreshCw,
  Terminal,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, Card, Pill } from '../../components/ui';
import {
  clearIpcErrors,
  getDesktopApi,
  getLastIpcError,
  getRecentIpcErrors,
  subscribeIpcErrors,
} from '../../lib/desktop';
import { toast } from '../../store/toasts';
import type { DiagnosticsReport } from '../../../electron/shared/apiContract';

export function DiagnosticsPage() {
  const [report, setReport] = useState<DiagnosticsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rendererErrors, setRendererErrors] = useState(() => getRecentIpcErrors());

  const api = getDesktopApi();
  const hasWindowApi = typeof window !== 'undefined' && Boolean(window.api);
  const preloadStatus = typeof window !== 'undefined' ? window.__diskpilotPreload : undefined;
  const exposedNamespaces = hasWindowApi && window.api ? Object.keys(window.api) : [];

  useEffect(() => {
    return subscribeIpcErrors(() => {
      setRendererErrors(getRecentIpcErrors());
    });
  }, []);

  const runDiagnostics = useCallback(async () => {
    if (!api) {
      setLoadError('window.api is unavailable — preload did not load or app is open in a browser.');
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.app.getDiagnostics();
      if (!res.ok || !res.data) {
        setLoadError(res.error || 'app:diagnostics returned ok=false');
      } else {
        setReport(res.data);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void runDiagnostics();
  }, [runDiagnostics]);

  const handleOpenLogFolder = async () => {
    if (!api) {
      toast.danger('Desktop API unavailable');
      return;
    }
    try {
      const res = await api.app.openLogFolder();
      if (!res.ok) {
        toast.danger(res.error || 'Failed to open log folder');
      }
    } catch (err) {
      toast.danger(err instanceof Error ? err.message : String(err));
    }
  };

  const handleToggleDevTools = async () => {
    if (!api) {
      toast.danger('Desktop API unavailable');
      return;
    }
    try {
      const res = await api.app.toggleDevTools();
      if (!res.ok) {
        toast.danger(res.error || 'Failed to toggle DevTools');
      }
    } catch (err) {
      toast.danger(err instanceof Error ? err.message : String(err));
    }
  };

  const lastRendererError = getLastIpcError();
  const passedCount = report ? report.handlers.filter((h) => h.ok).length : 0;
  const totalCount = report ? report.handlers.length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SETTINGS · DIAGNOSTICS (CTRL+SHIFT+D)"
        title="Diagnostics"
        subtitle="Preload status, IPC handler health, log paths, and runtime error details."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              iconLeft={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}
              onClick={() => void runDiagnostics()}
              disabled={loading}
            >
              {loading ? 'Pinging…' : 'Run pings'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              iconLeft={<FolderOpen size={13} />}
              onClick={() => void handleOpenLogFolder()}
              disabled={!api}
            >
              Open log folder
            </Button>
            <Button
              size="sm"
              variant="secondary"
              iconLeft={<Terminal size={13} />}
              onClick={() => void handleToggleDevTools()}
              disabled={!api}
            >
              Open DevTools
            </Button>
          </div>
        }
      />

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--status-crit-border)] bg-[var(--status-crit-bg)] px-4 py-3 text-[12.5px] text-[var(--status-crit)]"
        >
          <XCircle size={16} className="shrink-0 mt-0.5" />
          <div className="min-w-0 break-words">
            <div className="font-medium">Diagnostics IPC failed</div>
            <div className="font-mono text-[11px] mt-0.5">{loadError}</div>
          </div>
        </div>
      )}

      {/* Runtime summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="sm" className="space-y-1.5">
          <div className="font-mono-label">WINDOW.API PRESENT</div>
          <div className="flex items-center gap-2">
            <Pill tone={hasWindowApi ? 'healthy' : 'critical'}>
              {hasWindowApi ? 'Yes' : 'No'}
            </Pill>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {exposedNamespaces.length} keys
            </span>
          </div>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="font-mono-label">PRELOAD LOADED</div>
          <div className="flex items-center gap-2">
            <Pill tone={preloadStatus?.loaded || report?.preloadLoaded ? 'healthy' : 'critical'}>
              {preloadStatus?.loaded || report?.preloadLoaded ? 'Loaded' : 'Not loaded'}
            </Pill>
            {preloadStatus?.error && (
              <span className="text-[11px] text-[var(--status-crit)] truncate">{preloadStatus.error}</span>
            )}
          </div>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="font-mono-label">APP VERSION</div>
          <div className="text-[15px] font-semibold tabular-nums">
            {report ? `v${report.appVersion}` : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            {report ? `${report.platform}/${report.arch} · ${report.isPackaged ? 'Packaged' : 'Dev'}` : 'Waiting for main process'}
          </div>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="font-mono-label">IPC HANDLER PINGS</div>
          <div className="text-[15px] font-semibold tabular-nums">
            {report ? `${passedCount} / ${totalCount} OK` : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            {report ? `${report.registeredCount} registered, ${report.failedRegistrations.length} failed` : 'Not run yet'}
          </div>
        </Card>
      </div>

      {/* Paths & environment */}
      <Card className="space-y-3">
        <div className="font-mono-label">PATHS &amp; ENVIRONMENT</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Log file path</div>
            <div className="font-mono break-all text-[var(--text-primary)]">
              {report?.logFilePath ?? 'Unavailable'}
            </div>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">User data path</div>
            <div className="font-mono break-all text-[var(--text-primary)]">
              {report?.userDataPath ?? 'Unavailable'}
            </div>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Preload script path</div>
            <div className="font-mono break-all text-[var(--text-primary)]">
              {report ? `${report.preloadPath} (${report.preloadExists ? 'exists' : 'MISSING'})` : 'Unavailable'}
            </div>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Renderer entry path</div>
            <div className="font-mono break-all text-[var(--text-primary)]">
              {report ? `${report.distIndexPath} (${report.distIndexExists ? 'exists' : 'MISSING'})` : 'Unavailable'}
            </div>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Location URL</div>
            <div className="font-mono break-all text-[var(--text-primary)]">
              {typeof window !== 'undefined' ? window.location.href : '—'}
            </div>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Versions</div>
            <div className="font-mono text-[var(--text-primary)]">
              {report ? `Electron ${report.electronVersion} · Node ${report.nodeVersion}` : '—'}
            </div>
          </div>
        </div>
      </Card>

      {/* Last errors */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono-label">LAST ERROR</div>
          {rendererErrors.length > 0 && (
            <Button size="sm" variant="ghost" onClick={clearIpcErrors}>
              Clear renderer errors
            </Button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Main process last error</div>
            {report?.lastError ? (
              <div className="space-y-1 text-[var(--status-crit)]">
                <div className="font-mono text-[11px]">[{report.lastError.scope}] {report.lastError.time}</div>
                <div className="font-mono text-[11px] break-words">{report.lastError.message}</div>
              </div>
            ) : (
              <div className="text-[var(--text-secondary)]">None recorded</div>
            )}
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="text-[var(--text-tertiary)] text-[11px] mb-1">Renderer IPC last error</div>
            {lastRendererError ? (
              <div className="space-y-1 text-[var(--status-crit)]">
                <div className="font-mono text-[11px]">{lastRendererError.time}</div>
                <div className="font-mono text-[11px] break-words">{lastRendererError.message}</div>
              </div>
            ) : (
              <div className="text-[var(--text-secondary)]">None recorded</div>
            )}
          </div>
        </div>
        {report && report.failedRegistrations.length > 0 && (
          <div className="rounded-[var(--radius-control)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-2.5 text-[11.5px] text-[var(--status-warn)] space-y-1">
            <div className="font-medium flex items-center gap-1.5">
              <AlertTriangle size={13} /> Failed IPC registrations ({report.failedRegistrations.length})
            </div>
            {report.failedRegistrations.map((f) => (
              <div key={f.channel} className="font-mono">
                {f.channel}: {f.error}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Per-handler ping results */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
          <span className="font-mono-label">IPC HANDLER PING RESULTS</span>
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {report ? `${passedCount}/${totalCount} passed` : '—'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px] border-collapse">
            <thead>
              <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] h-9">
                <th className="px-5 text-left font-mono-label">Channel</th>
                <th className="px-3 text-left font-mono-label">Status</th>
                <th className="px-3 text-right font-mono-label">Latency</th>
                <th className="px-5 text-left font-mono-label">Result / Error</th>
              </tr>
            </thead>
            <tbody>
              {!report ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-xs text-[var(--text-tertiary)]">
                    {loading ? 'Running handler pings…' : 'No ping data available.'}
                  </td>
                </tr>
              ) : (
                report.handlers.map((h) => (
                  <tr
                    key={h.channel}
                    className="border-b border-[var(--border-hairline)] last:border-b-0 h-10 hover:bg-[var(--bg-surface-hover)]"
                  >
                    <td className="px-5 font-mono text-[11.5px] whitespace-nowrap">{h.channel}</td>
                    <td className="px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[11.5px] font-medium ${
                          h.ok ? 'text-[var(--status-good)]' : 'text-[var(--status-crit)]'
                        }`}
                      >
                        {h.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                        {h.ok ? 'OK' : 'FAIL'}
                      </span>
                    </td>
                    <td className="px-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                      {h.ms} ms
                    </td>
                    <td className="px-5 font-mono text-[11px] text-[var(--text-secondary)] break-words">
                      {h.ok ? (h.summary || 'ok') : (h.error || 'Unknown error')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
