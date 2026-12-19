import React from 'react';
import { Inbox, AlertTriangle } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'empty' | 'error';
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = 'empty',
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)]">
      <div className="w-11 h-11 rounded-full bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center mb-3 text-[var(--text-secondary)]">
        {icon ?? (tone === 'error' ? <AlertTriangle size={20} className="text-[var(--status-crit)]" /> : <Inbox size={20} />)}
      </div>
      <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-[13px] text-[var(--text-secondary)] mt-1 max-w-md">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
