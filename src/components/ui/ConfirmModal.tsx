import { Trash2, AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

export interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  summary?: string;
  confirmLabel: string;
  destructive?: boolean;
  deleteHint?: 'recycle' | 'permanent';
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  body,
  summary,
  confirmLabel,
  destructive = false,
  deleteHint,
}: ConfirmModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{body}</p>
      {summary && (
        <div className="mt-3 px-3 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] font-mono text-xs text-[var(--text-primary)] tabular-nums">
          {summary}
        </div>
      )}
      {deleteHint && (
        <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          {deleteHint === 'permanent' ? (
            <>
              <AlertTriangle size={14} className="text-[var(--status-crit)] shrink-0" />
              <span className="text-[var(--status-crit)] font-medium">Permanently deletes selected items</span>
            </>
          ) : (
            <>
              <Trash2 size={14} className="text-[var(--text-tertiary)] shrink-0" />
              <span>Moves to Recycle Bin (recoverable)</span>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
