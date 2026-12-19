import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from '../ui/IconButton';
import { Breadcrumbs } from './Breadcrumbs';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  kicker?: string;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, kicker, actions, tabs, className }: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <div
      className={cn(
        'sticky top-0 z-10 -mx-6 px-6 pt-3 bg-[var(--bg-canvas)]',
        tabs ? 'pb-0' : 'pb-2',
        className,
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          {kicker && <div className="font-mono-label mb-0.5">{kicker}</div>}
          <div className="flex items-center gap-2 min-w-0">
            <IconButton label="Back (Alt+Left)" size="sm" onClick={() => navigate(-1)}>
              <ArrowLeft size={16} />
            </IconButton>
            <Breadcrumbs heading currentTitle={title} />
          </div>
          {subtitle && (
            <p className="text-[13px] text-[var(--text-secondary)] truncate">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
      </div>
      {tabs && <div className="mt-2.5">{tabs}</div>}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0 top-full h-5"
        style={{
          background:
            'linear-gradient(to bottom, var(--bg-canvas) 0%, color-mix(in srgb, var(--bg-canvas) 72%, transparent) 45%, transparent 100%)',
        }}
      />
    </div>
  );
}
