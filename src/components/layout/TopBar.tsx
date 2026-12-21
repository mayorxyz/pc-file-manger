import { Sun, Moon, Minus, Square, X, ScanSearch } from 'lucide-react';
import { IconButton } from '../ui/IconButton';
import { Button } from '../ui/Button';
import { useUiStore } from '../../store/ui';
import { useSettingsStore } from '../../store/settings';
import { toast } from '../../store/toasts';

export function TopBar() {
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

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
