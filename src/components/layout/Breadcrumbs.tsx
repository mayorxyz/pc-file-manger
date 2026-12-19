import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTE_LABEL_MAP } from '../../routes.config';
import { cn } from '../../lib/cn';

export interface BreadcrumbsProps {
  heading?: boolean;
  currentTitle?: string;
  className?: string;
}

export function Breadcrumbs({ heading = false, currentTitle, className }: BreadcrumbsProps) {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return (
      <nav aria-label="Breadcrumb" className={cn('flex items-center min-w-0', className)}>
        {heading ? (
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[var(--text-primary)] truncate">
            {currentTitle ?? 'Home'}
          </h1>
        ) : (
          <span className="text-[13px] font-medium text-[var(--text-primary)]">
            {currentTitle ?? 'Home'}
          </span>
        )}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'flex items-center min-w-0 overflow-hidden',
        heading ? 'gap-1.5' : 'gap-1 text-[13px]',
        className,
      )}
    >
      <Link
        to="/"
        className={cn(
          'whitespace-nowrap shrink-0 transition-colors',
          heading
            ? 'text-[18px] leading-tight font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        )}
      >
        Home
      </Link>
      {segments.map((seg, i) => {
        const to = '/' + segments.slice(0, i + 1).join('/');
        const isLast = i === segments.length - 1;
        const label = ROUTE_LABEL_MAP[seg] ?? seg.toUpperCase();
        return (
          <React.Fragment key={to}>
            <ChevronRight
              size={heading ? 16 : 13}
              className="text-[var(--text-tertiary)] shrink-0"
            />
            {isLast ? (
              heading ? (
                <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[var(--text-primary)] truncate">
                  {currentTitle ?? label}
                </h1>
              ) : (
                <span className="font-medium text-[var(--text-primary)] truncate">
                  {currentTitle ?? label}
                </span>
              )
            ) : (
              <Link
                to={to}
                className={cn(
                  'whitespace-nowrap shrink-0 transition-colors',
                  heading
                    ? 'text-[18px] leading-tight font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
