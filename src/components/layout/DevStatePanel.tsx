import React from 'react';
import { X } from 'lucide-react';
import { useUiStore } from '../../store/ui';
import { SegmentedControl } from '../ui/SegmentedControl';
import { PageSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import type { DevPageState } from '../../types';

export function DevStatePanel() {
  const open = useUiStore((s) => s.devPanelOpen);
  const setOpen = useUiStore((s) => s.setDevPanelOpen);
  const devPageState = useUiStore((s) => s.devPageState);
  const setDevPageState = useUiStore((s) => s.setDevPageState);

  if (!open) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-[65] w-[310px] rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3"
      style={{ boxShadow: 'var(--shadow-popover)' }}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono-label">Dev State · Ctrl+Shift+D</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close dev panel"
          className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>
      <p className="text-[12px] text-[var(--text-secondary)]">
        Force view state on every page to test skeletons, empty states, and errors.
      </p>
      <SegmentedControl<DevPageState>
        size="sm"
        value={devPageState}
        onChange={setDevPageState}
        options={[
          { value: 'normal', label: 'Normal' },
          { value: 'loading', label: 'Load' },
          { value: 'empty', label: 'Empty' },
          { value: 'error', label: 'Error' },
        ]}
      />
    </div>
  );
}

export function PageStateBoundary({
  loading = false,
  empty = false,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'No items matched the current view.',
  children,
}: {
  loading?: boolean;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children: React.ReactNode;
}) {
  const devState = useUiStore((s) => s.devPageState);
  const setDevState = useUiStore((s) => s.setDevPageState);

  if (devState === 'loading' || loading) return <PageSkeleton />;
  if (devState === 'error') {
    return (
      <EmptyState
        tone="error"
        title="Unable to load view data"
        description="A simulated error state is active via the dev panel (Ctrl+Shift+D)."
        actionLabel="Reset to normal"
        onAction={() => setDevState('normal')}
      />
    );
  }
  if (devState === 'empty' || empty) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={devState === 'empty' ? 'Restore data' : undefined}
        onAction={devState === 'empty' ? () => setDevState('normal') : undefined}
      />
    );
  }
  return <>{children}</>;
}
