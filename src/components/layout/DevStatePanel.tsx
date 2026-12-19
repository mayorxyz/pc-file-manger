import React from 'react';
import { RotateCcw, Shield, Usb, X } from 'lucide-react';
import { useUiStore } from '../../store/ui';
import { useVfsStore } from '../../mock/files/vfs';
import { toast } from '../../store/toasts';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Toggle } from '../ui/Toggle';
import { Button } from '../ui/Button';
import { PageSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import type { DevPageState } from '../../types';

export function DevStatePanel() {
  const open = useUiStore((s) => s.devPanelOpen);
  const setOpen = useUiStore((s) => s.setDevPanelOpen);
  const devPageState = useUiStore((s) => s.devPageState);
  const setDevPageState = useUiStore((s) => s.setDevPageState);
  const simulateErrors = useUiStore((s) => s.simulateErrors);
  const setSimulateErrors = useUiStore((s) => s.setSimulateErrors);
  const simulateSlowNetwork = useUiStore((s) => s.simulateSlowNetwork);
  const setSimulateSlowNetwork = useUiStore((s) => s.setSimulateSlowNetwork);
  const elevation = useUiStore((s) => s.elevation);
  const setElevation = useUiStore((s) => s.setElevation);
  const resetVfs = useVfsStore((s) => s.resetVfs);
  const reconnectUsb = useVfsStore((s) => s.reconnectUsb);
  const usbEjected = useVfsStore((s) => !!s.locations.find((l) => l.id === 'loc-e')?.ejected);

  if (!open) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-[65] w-[328px] rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3"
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
        Force view state and mock filesystem simulations for testing.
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
      <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[var(--text-secondary)]">Simulate errors (~5%)</span>
          <Toggle size="sm" checked={simulateErrors} onChange={setSimulateErrors} />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--text-secondary)]">Simulate slow network</span>
          <Toggle size="sm" checked={simulateSlowNetwork} onChange={setSimulateSlowNetwork} />
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Shield size={12} /> Administrator mode
          </span>
          <Toggle
            size="sm"
            checked={elevation === 'administrator'}
            onChange={(v) => {
              setElevation(v ? 'administrator' : 'standard');
              toast.show(v ? 'Administrator mode enabled (simulated)' : 'Standard user mode');
            }}
          />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Button
            size="sm"
            variant="secondary"
            iconLeft={<RotateCcw size={12} />}
            onClick={() => {
              resetVfs();
              toast.success('Mock filesystem reset');
            }}
            className="flex-1"
          >
            Reset VFS
          </Button>
          {usbEjected && (
            <Button
              size="sm"
              variant="secondary"
              iconLeft={<Usb size={12} />}
              onClick={() => {
                reconnectUsb();
                toast.success('USB drive E: reconnected');
              }}
            >
              Reconnect USB
            </Button>
          )}
        </div>
      </div>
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
