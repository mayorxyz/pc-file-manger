import { useEffect, useState } from 'react';
import { Minus, Square, X } from 'lucide-react';
import { sysinfoApi } from '../../api/sysinfo';

export function TopBar() {
  const [deviceName, setDeviceName] = useState<string>('');

  useEffect(() => {
    sysinfoApi.getOverview().then((ov) => setDeviceName(ov.deviceName));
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
          {deviceName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[10px]">{deviceName}</span>
            </>
          )}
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
    </div>
  );
}
