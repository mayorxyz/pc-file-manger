import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Sun, Moon, Minus, Square, X, ScanSearch } from 'lucide-react';
import { IconButton } from '../ui/IconButton';
import { Button } from '../ui/Button';
import { KbdChip } from '../ui/KbdChip';
import { useUiStore } from '../../store/ui';
import { useSettingsStore } from '../../store/settings';
import { mockAlerts } from '../../mock/domains';
import { toast } from '../../store/toasts';
import { cn } from '../../lib/cn';

export function TopBar() {
  const navigate = useNavigate();
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState(mockAlerts);
  const popRef = useRef<HTMLDivElement>(null);

  const unread = alerts.filter((a) => !a.read).length;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="shrink-0 flex flex-col">
      {/* Custom Windows desktop title bar strip */}
      <div
        style={{ height: 'var(--titlebar-height)' }}
        className="titlebar-drag flex items-center justify-between px-3 bg-[var(--bg-titlebar)] border-b border-[var(--border-hairline)] text-[12px]"
      >
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">DiskPilot</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[10px]">DESKTOP-ALEX-X1</span>
        </div>
        <div className="titlebar-no-drag flex items-center gap-0.5 text-[var(--text-secondary)]">
          <button type="button" aria-label="Minimize window" className="w-9 h-7 flex items-center justify-center hover:bg-[var(--bg-surface-hover)] rounded-[4px] cursor-default">
            <Minus size={13} />
          </button>
          <button type="button" aria-label="Maximize window" className="w-9 h-7 flex items-center justify-center hover:bg-[var(--bg-surface-hover)] rounded-[4px] cursor-default">
            <Square size={10} />
          </button>
          <button type="button" aria-label="Close window" className="w-9 h-7 flex items-center justify-center hover:bg-[var(--status-crit-bg)] hover:text-[var(--status-crit)] rounded-[4px] cursor-default">
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Main app topbar */}
      <header
        style={{ height: 'var(--topbar-height)' }}
        className="flex items-center justify-between gap-4 px-5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)]"
      >
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden sm:flex items-center justify-between gap-6 h-8 px-2.5 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-secondary)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search size={13} />
              <span>Search or jump…</span>
            </span>
            <KbdChip>Ctrl+K</KbdChip>
          </button>

          {/* Notifications popover */}
          <div className="relative" ref={popRef}>
            <IconButton
              label="Notifications"
              size="sm"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative"
            >
              <Bell size={16} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[var(--status-crit)]" />
              )}
            </IconButton>
            {notifOpen && (
              <div
                className="absolute left-0 mt-2 w-[340px] rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] z-40 overflow-hidden"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-hairline)]">
                  <span className="font-mono-label">Alerts · {unread} unread</span>
                  <button
                    type="button"
                    onClick={() => setAlerts((a) => a.map((item) => ({ ...item, read: true })))}
                    className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-[var(--border-hairline)] max-h-[320px] overflow-y-auto">
                  {alerts.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => {
                        setAlerts((prev) => prev.map((x) => (x.id === al.id ? { ...x, read: true } : x)));
                        setNotifOpen(false);
                        navigate(al.actionPath);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn('text-[12.5px] font-medium', al.read ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]')}>
                          {al.title}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-tertiary)] shrink-0">{al.time}</span>
                      </div>
                      <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">{al.detail}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <IconButton
            label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            size="sm"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </IconButton>
        </div>

        <Button
          variant="primary"
          size="sm"
          iconLeft={<ScanSearch size={14} />}
          onClick={() => toast.success('Quick scan started on C:', 'Indexing 412,840 files (simulated).')}
          className="shrink-0"
        >
          Scan now
        </Button>
      </header>
    </div>
  );
}
