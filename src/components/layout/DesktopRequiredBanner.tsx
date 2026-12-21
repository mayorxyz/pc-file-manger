import { Monitor } from 'lucide-react';
import { isDesktopApp } from '../../lib/desktop';

export function DesktopRequiredBanner() {
  if (isDesktopApp()) return null;
  return (
    <div
      role="status"
      className="mb-4 flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-[12.5px] text-[var(--text-secondary)]"
    >
      <Monitor size={16} className="shrink-0 text-[var(--text-primary)]" />
      <div className="min-w-0">
        <span className="font-medium text-[var(--text-primary)]">Desktop app required.</span>{' '}
        This browser preview cannot read files, processes, hardware, or Windows settings. Open the packaged DiskPilot Windows app for live data.
      </div>
    </div>
  );
}
