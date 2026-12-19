import { X, CheckCircle2, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { useToastStore } from '../../store/toasts';
import { cn } from '../../lib/cn';

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)]"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-2.5 px-3.5 py-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]',
            t.tone === 'success' && 'border-[var(--status-good-border)]',
            t.tone === 'warning' && 'border-[var(--status-warn-border)]',
            t.tone === 'danger' && 'border-[var(--status-crit-border)]',
          )}
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          <span className="mt-0.5 shrink-0">
            {t.tone === 'success' && <CheckCircle2 size={16} className="text-[var(--status-good)]" />}
            {t.tone === 'warning' && <AlertTriangle size={16} className="text-[var(--status-warn)]" />}
            {t.tone === 'danger' && <AlertCircle size={16} className="text-[var(--status-crit)]" />}
            {(!t.tone || t.tone === 'default') && <Info size={16} className="text-[var(--text-secondary)]" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium leading-snug">{t.title}</p>
            {t.description && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismiss(t.id)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
