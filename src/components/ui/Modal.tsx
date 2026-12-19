import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from './IconButton';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, subtitle, size = 'md', footer, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-overlay)]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)] overflow-hidden flex flex-col max-h-[85vh]',
          size === 'sm' && 'max-w-[420px]',
          size === 'md' && 'max-w-[540px]',
          size === 'lg' && 'max-w-[740px]',
        )}
        style={{ boxShadow: 'var(--shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">{title}</h2>
            {subtitle && <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <IconButton label="Close dialog" size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-[var(--bg-surface-subtle)] border-t border-[var(--border-hairline)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
