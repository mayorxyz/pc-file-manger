import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label?: string;
  onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
}

interface OptionItem {
  value: string;
  label: React.ReactNode;
  text: string;
  disabled?: boolean;
}

/* Same glass look as the sidebar and segmented control, with a lighter shadow for list rows */
const glassOptionStyle: React.CSSProperties = {
  background:
    'linear-gradient(180deg, color-mix(in srgb, var(--text-primary) 16%, transparent) 0%, color-mix(in srgb, var(--text-primary) 6%, transparent) 100%)',
  border: '1px solid color-mix(in srgb, var(--text-primary) 18%, transparent)',
  boxShadow: [
    'inset 0 1px 0 rgba(255,255,255,0.28)',
    'inset 0 -1px 0 rgba(0,0,0,0.30)',
    '0 4px 10px -4px rgba(0,0,0,0.45)',
    '0 1px 2px rgba(0,0,0,0.25)',
  ].join(', '),
};

/* Frosted panel for the dropdown list */
const glassMenuStyle: React.CSSProperties = {
  background: 'color-mix(in srgb, var(--bg-surface) 86%, transparent)',
  backdropFilter: 'blur(14px) saturate(150%)',
  WebkitBackdropFilter: 'blur(14px) saturate(150%)',
  boxShadow: 'var(--shadow-popover), inset 0 1px 0 rgba(255,255,255,0.10)',
};

function optionText(children: React.ReactNode): string {
  return React.Children.toArray(children)
    .map((child) =>
      typeof child === 'string' || typeof child === 'number' ? String(child) : '',
    )
    .join('');
}

function collectOptions(children: React.ReactNode): OptionItem[] {
  const options: OptionItem[] = [];

  const collect = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;

      if (child.type === 'option') {
        const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
        const text = optionText(props.children);
        options.push({
          value: props.value != null ? String(props.value) : text,
          label: props.children,
          text,
          disabled: props.disabled,
        });
      } else if (child.type === 'optgroup') {
        const props = child.props as React.OptgroupHTMLAttributes<HTMLOptGroupElement>;
        collect(props.children);
      }
    });
  };

  collect(children);
  return options;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      label,
      className,
      children,
      value,
      defaultValue,
      onChange,
      disabled,
      id,
      name,
      'aria-label': ariaLabel,
    },
    ref,
  ) => {
    const options = useMemo(() => collectOptions(children), [children]);
    const isControlled = value !== undefined;
    const listboxId = `${React.useId()}-listbox`;

    const [internalValue, setInternalValue] = useState(() =>
      defaultValue !== undefined ? String(defaultValue) : (options[0]?.value ?? ''),
    );
    const [open, setOpen] = useState(false);
    const [highlighted, setHighlighted] = useState(0);
    const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');
    const [align, setAlign] = useState<'left' | 'right'>('left');

    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const currentValue = isControlled ? String(value) : internalValue;
    const selectedIndex = options.findIndex((option) => option.value === currentValue);
    const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : options[0];

    // Longest label keeps the trigger width stable, mimicking a native select.
    const longestText = useMemo(
      () => options.reduce((longest, option) => (option.text.length > longest.length ? option.text : longest), ''),
      [options],
    );

    const openMenu = () => {
      if (disabled || options.length === 0) return;
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) {
        setPlacement(window.innerHeight - rect.bottom < 260 ? 'top' : 'bottom');
        setAlign(rect.left + rect.width / 2 > window.innerWidth / 2 ? 'right' : 'left');
      }
      setHighlighted(Math.max(0, selectedIndex));
      setOpen(true);
    };

    const closeMenu = (focusTrigger = false) => {
      setOpen(false);
      if (focusTrigger) triggerRef.current?.focus();
    };

    const commit = (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;

      if (!isControlled) setInternalValue(option.value);
      setOpen(false);
      triggerRef.current?.focus();

      onChange?.({
        target: { value: option.value, name },
        currentTarget: { value: option.value, name },
      } as React.ChangeEvent<HTMLSelectElement>);
    };

    useEffect(() => {
      if (!open) return;

      const handlePointerDown = (event: MouseEvent) => {
        if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
      };
      const handleScroll = (event: Event) => {
        if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
      };

      const handleResize = () => setOpen(false);

      document.addEventListener('mousedown', handlePointerDown);
      window.addEventListener('resize', handleResize);
      document.addEventListener('scroll', handleScroll, true);
      return () => {
        document.removeEventListener('mousedown', handlePointerDown);
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('scroll', handleScroll, true);
      };
    }, [open]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          if (!open) {
            openMenu();
          } else {
            setHighlighted((prev) => Math.min(options.length - 1, prev + 1));
          }
          break;
        case 'ArrowUp':
          event.preventDefault();
          if (!open) {
            openMenu();
          } else {
            setHighlighted((prev) => Math.max(0, prev - 1));
          }
          break;
        case 'Home':
          if (open) {
            event.preventDefault();
            setHighlighted(0);
          }
          break;
        case 'End':
          if (open) {
            event.preventDefault();
            setHighlighted(options.length - 1);
          }
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (open) {
            commit(highlighted);
          } else {
            openMenu();
          }
          break;
        case 'Escape':
          if (open) {
            event.preventDefault();
            closeMenu(true);
          }
          break;
        case 'Tab':
          if (open) setOpen(false);
          break;
        default:
          break;
      }
    };

    return (
      <div
        ref={containerRef}
        className={cn('relative inline-flex items-center', className)}
      >
        {name && <input type="hidden" name={name} value={currentValue} />}

        <button
          ref={(node) => {
            triggerRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-label={ariaLabel ?? label}
          disabled={disabled}
          onClick={() => (open ? closeMenu() : openMenu())}
          onKeyDown={handleKeyDown}
          style={open ? { boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.35)' } : undefined}
          className={cn(
            'group relative h-9 w-full min-w-0 whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-3 pr-8 text-left text-[13px] text-[var(--text-primary)] transition-[border-color,box-shadow] duration-150',
            'hover:border-[var(--border-strong)]',
            'data-[open=true]:border-[var(--border-strong)]',
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          )}
          data-open={open}
        >
          <span className="invisible block" aria-hidden="true">
            {longestText || '\u00A0'}
          </span>
          <span className="absolute inset-y-0 left-3 right-8 flex items-center truncate">
            {selectedOption?.label ?? '\u00A0'}
          </span>
          <ChevronDown
            size={14}
            className={cn(
              'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] transition-transform duration-150',
              open && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel ?? label}
            style={glassMenuStyle}
            className={cn(
              'absolute z-50 max-h-60 min-w-full overflow-y-auto rounded-[var(--radius-control)] border border-[var(--border-hairline)] p-1 space-y-0.5',
              placement === 'bottom' ? 'top-full mt-1' : 'bottom-full mb-1',
              align === 'right' ? 'right-0' : 'left-0',
            )}
          >
            {options.map((option, index) => {
              const isSelected = option.value === currentValue;
              const isHighlighted = highlighted === index;

              return (
                <button
                  key={`${option.value}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  onMouseEnter={() => setHighlighted(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => commit(index)}
                  style={isSelected ? glassOptionStyle : undefined}
                  className={cn(
                    'relative flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-transparent px-2.5 py-1.5 text-left text-[13px] text-[var(--text-primary)] transition-colors duration-150',
                    option.disabled
                      ? 'cursor-not-allowed opacity-45'
                      : isSelected
                        ? 'cursor-pointer overflow-hidden font-medium'
                        : isHighlighted
                          ? 'cursor-pointer bg-[var(--bg-surface-hover)]'
                          : 'cursor-pointer',
                  )}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent"
                    />
                  )}
                  <span className="relative truncate">{option.label}</span>
                  {isSelected && <Check size={14} className="relative shrink-0 text-[var(--text-primary)]" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  },
);
Select.displayName = 'Select';