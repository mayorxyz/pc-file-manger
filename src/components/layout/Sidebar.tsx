import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, Shield } from 'lucide-react';
import { ROUTE_GROUPS } from '../../routes.config';
import { useUiStore } from '../../store/ui';
import { cn } from '../../lib/cn';
import { ProgressBar } from '../ui/ProgressBar';
import { toast } from '../../store/toasts';

export function Sidebar() {
  const { pathname } = useLocation();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const expandedGroups = useUiStore((s) => s.expandedGroups);
  const toggleGroup = useUiStore((s) => s.toggleGroup);
  const setGroupExpanded = useUiStore((s) => s.setGroupExpanded);
  const elevation = useUiStore((s) => s.elevation);
  const setElevation = useUiStore((s) => s.setElevation);

  // Auto-expand active group when route changes
  React.useEffect(() => {
    const seg = pathname.split('/').filter(Boolean)[0];
    if (seg && ROUTE_GROUPS.some((g) => g.id === seg)) {
      setGroupExpanded(seg, true);
    }
  }, [pathname, setGroupExpanded]);

  const isGroupActive = (landingPath: string) =>
    landingPath === '/' ? pathname === '/' : pathname === landingPath || pathname.startsWith(landingPath + '/');

  return (
    <aside
      style={{ width: collapsed ? 'var(--sidebar-rail-width)' : 'var(--sidebar-width)' }}
      className="h-full shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] flex flex-col transition-[width] duration-150 ease-out overflow-hidden"
    >
      {/* Brand header */}
      <div className={cn('h-12 px-3 flex items-center border-b border-[var(--border-hairline)] shrink-0', collapsed ? 'justify-center' : 'justify-between')}>
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <span className="w-6 h-6 rounded-[6px] bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center font-mono text-[11px] font-semibold shrink-0">
              DP
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-[var(--text-primary)] truncate">
              DiskPilot
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-[6px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* Nav list */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5" aria-label="Primary navigation">
        {ROUTE_GROUPS.map((group) => {
          const Icon = group.icon;
          const active = isGroupActive(group.landingPath);
          const hasChildren = group.items.length > 0;
          const isOpen = !!expandedGroups[group.id];

          return (
            <div key={group.id}>
              {!collapsed && group.id === 'settings' && (
                <div className="mt-3 mb-1.5 px-2.5 pt-3 border-t border-[var(--border-hairline)] font-mono-label">
                  System
                </div>
              )}
              <div className="flex items-center">
                <Link
                  to={group.landingPath}
                  title={collapsed ? group.label : undefined}
                  style={{ height: 'var(--sidebar-item-height)' }}
                  className={cn(
                    'flex-1 flex items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 text-[13px] transition-colors duration-150 min-w-0',
                    collapsed && 'justify-center px-0',
                    active && !hasChildren
                      ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)] font-medium'
                      : active
                        ? 'text-[var(--text-primary)] font-medium bg-[var(--bg-surface-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                  )}
                >
                  <Icon size={16} className="shrink-0" />
                  {!collapsed && <span className="truncate flex-1">{group.label}</span>}
                </Link>
                {!collapsed && hasChildren && (
                  <button
                    type="button"
                    aria-label={isOpen ? `Collapse ${group.label}` : `Expand ${group.label}`}
                    onClick={() => toggleGroup(group.id)}
                    className="h-8 w-7 flex items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
                  >
                    {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                )}
              </div>

              {!collapsed && hasChildren && isOpen && (
                <div className="ml-4 pl-2.5 mt-0.5 mb-1.5 border-l border-[var(--border-hairline)] space-y-0.5">
                  {group.items.map((item) => {
                    const subActive = pathname === item.path || pathname.startsWith(item.path + '/');
                    return (
                      <Link
                        key={item.id}
                        to={item.path}
                        className={cn(
                          'flex items-center justify-between gap-2 h-8 px-2.5 rounded-[6px] text-[12.5px] transition-colors duration-150',
                          subActive
                            ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)] font-medium'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                        )}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.badge && (
                          <span className="font-mono text-[10px] text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-1.5 py-px rounded-full shrink-0 tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom disk mini card + elevation */}
      {!collapsed ? (
        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2.5 shrink-0 bg-[var(--bg-surface-subtle)]">
          <Link
            to="/storage/drives/c"
            className="block p-2.5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-mono uppercase tracking-[0.08em] text-[var(--text-secondary)]">Disk C:</span>
              <span className="font-mono text-[var(--status-warn)] tabular-nums">Free: 41 GB</span>
            </div>
            <ProgressBar value={83} tone="warn" height="sm" />
            <div className="mt-1.5 text-[11px] text-[var(--text-tertiary)] font-mono tabular-nums">
              196 GB / 237 GB used
            </div>
          </Link>
          <div className="flex items-center justify-between px-1 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Shield size={12} />
              <span>{elevation === 'administrator' ? 'Administrator' : 'Standard'}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                const next = elevation === 'standard' ? 'administrator' : 'standard';
                setElevation(next);
                toast.success(
                  next === 'administrator' ? 'Running as Administrator' : 'Switched to Standard mode',
                  'Simulated UAC elevation state updated.',
                );
              }}
              className="text-[var(--text-primary)] font-medium hover:underline cursor-pointer whitespace-nowrap"
            >
              {elevation === 'standard' ? 'Restart as admin' : 'Drop admin'}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-2 border-t border-[var(--border-hairline)] flex flex-col items-center gap-2">
          <Link
            to="/storage/drives/c"
            title="Disk C: 41 GB free of 237 GB"
            className="w-10 h-10 rounded-[var(--radius-control)] border border-[var(--border-hairline)] flex items-center justify-center font-mono text-[10px] text-[var(--status-warn)]"
          >
            83%
          </Link>
        </div>
      )}
    </aside>
  );
}
