import { cn } from '../../lib/cn';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, activeId, onChange, className }: TabsProps) {
  return (
    <div role="tablist" className={cn('flex items-center gap-1 border-b border-[var(--border-hairline)] overflow-x-auto', className)}>
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ease-out cursor-pointer',
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                {item.count}
              </span>
            )}
            {active && (
              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--accent-primary)]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
