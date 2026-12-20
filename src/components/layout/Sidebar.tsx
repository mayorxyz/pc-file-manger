import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, Search, Shield } from 'lucide-react';
import { ROUTE_GROUPS } from '../../routes.config';
import { useUiStore } from '../../store/ui';
import { cn } from '../../lib/cn';
import { SegmentedProgress } from '../explorer/SegmentedProgress';
import { IconButton } from '../ui/IconButton';
import { KbdChip } from '../ui/KbdChip';
import { toast } from '../../store/toasts';
import { automationApi } from '../../api/automation';
import { storageApi } from '../../api/storage';
import { appsApi } from '../../api/apps';
import { useVfsStore } from '../../store/vfs';
import { GB } from '../../lib/format';
import type { AlertItem, DriveInfo } from '../../types';

/* Glass look for the selected item: translucent gradient, light top edge,
   dark bottom edge, and a soft drop shadow so it looks raised. */
const glassStyle: React.CSSProperties = {
  background:
    'linear-gradient(180deg, color-mix(in srgb, var(--text-primary) 16%, transparent) 0%, color-mix(in srgb, var(--text-primary) 6%, transparent) 100%)',
  border: '1px solid color-mix(in srgb, var(--text-primary) 18%, transparent)',
  boxShadow: [
    'inset 0 1px 0 rgba(255,255,255,0.28)',
    'inset 0 -1px 0 rgba(0,0,0,0.30)',
    '0 6px 14px -4px rgba(0,0,0,0.45)',
    '0 1px 2px rgba(0,0,0,0.30)',
  ].join(', '),
  backdropFilter: 'blur(10px) saturate(140%)',
  WebkitBackdropFilter: 'blur(10px) saturate(140%)',
};

/* Glossy highlight across the top half of a glass item */
function GlassShine() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent"
    />
  );
}

export function Sidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const expandedGroups = useUiStore((s) => s.expandedGroups);
  const toggleGroup = useUiStore((s) => s.toggleGroup);
  const setGroupExpanded = useUiStore((s) => s.setGroupExpanded);
  const elevation = useUiStore((s) => s.elevation);
  const setElevation = useUiStore((s) => s.setElevation);

  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [primaryDrive, setPrimaryDrive] = useState<DriveInfo | null>(null);
  const [cleanupBadge, setCleanupBadge] = useState<string | undefined>(undefined);
  const [updatesBadge, setUpdatesBadge] = useState<string | undefined>(undefined);
  const runningTransfers = useVfsStore((s) => s.transfers.filter((t) => t.status === 'Running').length);
  const [notifPos, setNotifPos] = useState({ top: 0, left: 0 });
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const unread = alerts.filter((a) => !a.read).length;

  useEffect(() => {
    automationApi.getAlerts().then(setAlerts);
    storageApi.getDrive('c').then(setPrimaryDrive);
    storageApi.getCleanupOverview().then((ov) => setCleanupBadge(`${Math.floor(ov.reclaimableBytes / GB)}G`));
    appsApi.getInstalled().then((apps) => {
      const pending = apps.filter((a) => a.hasUpdate).length;
      setUpdatesBadge(pending > 0 ? String(pending) : undefined);
    });
  }, []);

  const dynamicBadges: Record<string, string | undefined> = {
    cleanup: cleanupBadge,
    transfers: runningTransfers > 0 ? String(runningTransfers) : undefined,
    updates: updatesBadge,
  };

  // Disk card numbers derived from primary drive API data
  const diskUsed = primaryDrive ? Math.round(primaryDrive.usedBytes / GB) : 0;
  const diskTotal = primaryDrive ? Math.round(primaryDrive.totalBytes / GB) : 0;
  const diskFree = primaryDrive ? Math.round(primaryDrive.freeBytes / GB) : 0;
  const diskLetter = primaryDrive?.letter ?? '—';
  const diskPct = diskTotal > 0 ? Math.round((diskUsed / diskTotal) * 100) : 0;
  const diskTone = diskPct >= 90 ? 'crit' : diskPct >= 75 ? 'warn' : 'good';
  const diskColor =
    diskTone === 'crit'
      ? 'var(--status-crit)'
      : diskTone === 'warn'
        ? 'var(--status-warn)'
        : 'var(--status-good, #3FB67A)';

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        popRef.current &&
        !popRef.current.contains(t) &&
        !notifBtnRef.current?.contains(t)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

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
      <div className={cn('h-12 flex items-center border-b border-[var(--border-hairline)] shrink-0', collapsed ? 'justify-center px-0' : 'justify-between px-3')}>
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-6 h-6 rounded-[6px] bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Disk platter outer ring with pilot gap */}
                <path
                  d="M15.8 7.2A6.5 6.5 0 1 1 12.8 4.2"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                {/* Center spindle dot */}
                <circle cx="10" cy="10" r="1.6" fill="currentColor" />
                {/* Pilot chevron/needle pointing up-right */}
                <path
                  d="M10.9 9.1L15.6 4.4M15.6 4.4H12.2M15.6 4.4V7.8"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-[var(--text-primary)] truncate">
              DiskPilot
            </span>
          </Link>
        )}
        <div className={cn('flex items-center shrink-0', collapsed ? 'gap-0' : 'gap-0.5')}>
          <IconButton
            ref={notifBtnRef}
            label="Notifications"
            size="sm"
            className="relative"
            aria-expanded={notifOpen}
            onClick={() => {
              const r = notifBtnRef.current?.getBoundingClientRect();
              if (r) {
                setNotifPos({
                  top: r.bottom + 8,
                  left: Math.max(8, Math.min(r.left, window.innerWidth - 348)),
                });
              }
              setNotifOpen((o) => !o);
            }}
          >
            <Bell size={16} />
            {unread > 0 && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[var(--status-crit)]" />
            )}
          </IconButton>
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
      </div>

      {/* Notifications popover */}
      {notifOpen && (
        <div
          ref={popRef}
          style={{ top: notifPos.top, left: notifPos.left, boxShadow: 'var(--shadow-popover)' }}
          className="fixed z-50 w-[340px] max-w-[calc(100vw-16px)] rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-hairline)]">
            <span className="font-mono-label">Alerts · {unread} unread</span>
            <button
              type="button"
              onClick={() => setAlerts((a) => a.map((item) => ({ ...item, read: true })))}
              className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          <div className="divide-y divide-[var(--border-hairline)] max-h-[320px] overflow-y-auto">
            {alerts.map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => {
                  setAlerts((prev) => prev.map((x) => (x.id === al.id ? { ...x, read: true } : x)));
                  setNotifOpen(false);
                  navigate(al.actionPath);
                }}
                className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('text-[12.5px] font-medium', al.read ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]')}>
                    {al.title}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-tertiary)] shrink-0">{al.time}</span>
                </div>
                <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">{al.detail}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Nav list */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5" aria-label="Primary navigation">
        <div className={cn('mb-2', collapsed && 'flex justify-center')}>
          {collapsed ? (
            <IconButton
              label="Search or jump…"
              variant="bordered"
              onClick={() => setCommandPaletteOpen(true)}
            >
              <Search size={15} />
            </IconButton>
          ) : (
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="w-full flex items-center justify-between gap-2 h-8 px-2.5 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search size={13} />
                <span>Search or jump…</span>
              </span>
            </button>
          )}
        </div>
        {ROUTE_GROUPS.map((group) => {
          const Icon = group.icon;
          const active = isGroupActive(group.landingPath);
          const hasChildren = group.items.length > 0;
          const isOpen = !!expandedGroups[group.id];
          // Glass when this row itself is the selected page
          const glass = active && (!hasChildren || pathname === group.landingPath);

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
                  style={{ height: 'var(--sidebar-item-height)', ...(glass ? glassStyle : undefined) }}
                  className={cn(
                    'relative flex-1 flex items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 text-[13px] border border-transparent transition-all duration-200 min-w-0',
                    collapsed && 'justify-center px-0',
                    glass
                      ? 'overflow-hidden text-[var(--text-primary)] font-medium'
                      : active
                        ? 'text-[var(--text-primary)] font-medium bg-[var(--bg-surface-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                  )}
                >
                  {glass && <GlassShine />}
                  <Icon size={16} className="relative shrink-0" />
                  {!collapsed && <span className="relative truncate flex-1">{group.label}</span>}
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
                        style={subActive ? glassStyle : undefined}
                        className={cn(
                          'relative flex items-center justify-between gap-2 h-8 px-2.5 rounded-[6px] text-[12.5px] border border-transparent transition-all duration-200',
                          subActive
                            ? 'overflow-hidden text-[var(--text-primary)] font-medium'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
                        )}
                      >
                        {subActive && <GlassShine />}
                        <span className="relative truncate">{item.label}</span>
                        {(dynamicBadges[item.id] ?? item.badge) && (
                          <span className="relative font-mono text-[10px] text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-1.5 py-px rounded-full shrink-0 tabular-nums">
                            {dynamicBadges[item.id] ?? item.badge}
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
        <div className="p-1.5 border-t border-[var(--border-hairline)] space-y-1.5 shrink-0 bg-[var(--bg-surface-subtle)]">
          <Link
            to="/storage/drives/c"
            className="block px-2 py-1.5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="flex items-baseline justify-between gap-2 mb-1.5 text-[11px]">
              <span className="text-[var(--text-secondary)] whitespace-nowrap">
                Drive {diskLetter}
                {primaryDrive && (
                  <span className="ml-1 text-[var(--text-tertiary)] tabular-nums">{diskUsed}/{diskTotal} GB</span>
                )}
              </span>
              <span className="font-medium tabular-nums whitespace-nowrap" style={{ color: diskColor }}>
                {primaryDrive ? `${diskFree} GB free` : '—'}
              </span>
            </div>
            <SegmentedProgress value={diskPct} tone={diskTone} segments={20} />
          </Link>

          <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: elevation === 'administrator' ? 'var(--status-warn)' : 'var(--status-good, #3FB67A)' }}
              />
              <Shield size={11} />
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
            title={primaryDrive ? `Drive ${diskLetter} ${diskFree} GB free of ${diskTotal} GB` : 'Drive status'}
            className="relative w-10 h-10 overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors flex items-center justify-center text-[11px] font-medium tabular-nums"
            style={{ color: diskColor }}
          >
            {/* fills from the bottom like a gauge */}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 transition-[height] duration-500"
              style={{ height: `${diskPct}%`, background: diskColor, opacity: 0.18 }}
            />
            <span className="relative">{diskPct}%</span>
          </Link>
        </div>
      )}
    </aside>
  );
}