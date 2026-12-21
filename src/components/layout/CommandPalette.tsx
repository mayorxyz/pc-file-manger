import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Zap } from 'lucide-react';
import { ROUTE_GROUPS } from '../../routes.config';
import { useUiStore } from '../../store/ui';
import { toast } from '../../store/toasts';
import { cn } from '../../lib/cn';
import { storageApi } from '../../api/storage';
import { formatBytes } from '../../lib/format';

interface PaletteItem {
  id: string;
  label: string;
  subtitle: string;
  kind: 'Action' | 'Route';
  onSelect: () => void;
}

export function CommandPalette() {
  const open = useUiStore((s) => s.commandPaletteOpen);
  const setOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [driveLetter, setDriveLetter] = useState('');
  const [junkBytes, setJunkBytes] = useState(0);

  useEffect(() => {
    storageApi.getDrive('c').then((d) => setDriveLetter(d?.letter ?? ''));
    storageApi.getJunkCategories().then((cats) => setJunkBytes(cats.reduce((s, c) => s + c.sizeBytes, 0)));
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const scanLabel = driveLetter ? `Scan ${driveLetter}` : 'Scan primary drive';
    const junkSub = junkBytes > 0 ? `Review ${formatBytes(junkBytes, 1)} of temporary files` : 'Review temporary files';
    const actions: PaletteItem[] = [
      { id: 'act-scan', label: scanLabel, subtitle: 'Run disk space scan on system drive', kind: 'Action', onSelect: () => { navigate('/storage/drives/c'); toast.success(`Scanning ${driveLetter || 'primary drive'}`, 'Simulated indexing started.'); } },
      { id: 'act-junk', label: 'Clean junk', subtitle: junkSub, kind: 'Action', onSelect: () => navigate('/storage/cleanup/junk') },
      { id: 'act-dup', label: 'Find duplicates', subtitle: 'Inspect duplicate file groups', kind: 'Action', onSelect: () => navigate('/storage/cleanup/duplicates') },
      { id: 'act-task', label: 'End task…', subtitle: 'Open process manager to stop a running app', kind: 'Action', onSelect: () => navigate('/performance/processes') },
      { id: 'act-bios', label: 'Restart to firmware', subtitle: 'Open UEFI / BIOS reboot helper', kind: 'Action', onSelect: () => navigate('/system/firmware') },
      { id: 'act-kit', label: 'Open UI Component Kit', subtitle: 'Preview design system primitives (/__kit)', kind: 'Action', onSelect: () => navigate('/__kit') },
      { id: 'act-compress', label: 'Compress selected…', subtitle: 'Open Explorer archive compression dialog', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=compress') },
      { id: 'act-batch-rename', label: 'Batch rename files', subtitle: 'Open Explorer 8-mode batch renamer', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=batch-rename') },
      { id: 'act-compare', label: 'Compare folders & files', subtitle: 'Open side-by-side folder and text diff viewer', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=compare') },
      { id: 'act-shred', label: 'Shred (secure delete)', subtitle: 'Multi-pass irreversible wipe dialog', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=shred') },
      { id: 'act-terminal', label: 'Open terminal pane', subtitle: 'Toggle docked PowerShell / CMD / WSL terminal', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=terminal') },
      { id: 'act-add-loc', label: 'Add network location', subtitle: 'Connect SMB, FTP, SFTP, or WebDAV share', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=add-location') },
      { id: 'act-mount-iso', label: 'Mount ISO image', subtitle: 'Mount seeded ISO into sidebar Drives', kind: 'Action', onSelect: () => navigate('/files/explorer?tool=mount-iso') },
      { id: 'act-leftovers', label: 'Scan for leftover files', subtitle: 'Find folders, files, and registry entries from removed apps', kind: 'Action', onSelect: () => navigate('/storage/leftovers') },
      { id: 'act-integrity', label: 'Check file integrity', subtitle: 'Verify a downloaded file hash (SHA-256, SHA-1, MD5)', kind: 'Action', onSelect: () => navigate('/security/integrity') },
      { id: 'act-temperature', label: 'Check temperatures and fans', subtitle: 'View live CPU, GPU, SSD temps and fan speeds', kind: 'Action', onSelect: () => navigate('/system/temperature') },
      { id: 'act-downloads', label: 'Open Downloads', subtitle: 'Add, pause, resume, and organize file downloads', kind: 'Action', onSelect: () => navigate('/files/downloads') },
      { id: 'act-widgets', label: 'Open Widgets', subtitle: 'Browse and arrange live desktop widgets', kind: 'Action', onSelect: () => navigate('/widgets') },
    ];
    const routes: PaletteItem[] = ROUTE_GROUPS.flatMap((g) => [
      { id: `r-${g.id}`, label: g.label, subtitle: g.landingPath, kind: 'Route' as const, onSelect: () => navigate(g.landingPath) },
      ...g.items.map((sub) => ({
        id: `r-${g.id}-${sub.id}`,
        label: `${g.label} / ${sub.label}`,
        subtitle: sub.description,
        kind: 'Route' as const,
        onSelect: () => navigate(sub.path),
      })),
    ]);
    return [...actions, ...routes];
  }, [navigate, driveLetter, junkBytes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[index]) {
        e.preventDefault();
        filtered[index].onSelect();
        setOpen(false);
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, index, setOpen]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[55] flex items-start justify-center pt-[12vh] px-4 bg-[var(--bg-overlay)]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[580px] rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
        style={{ boxShadow: 'var(--shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Command palette"
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[var(--border-hairline)]">
          <Search size={16} className="text-[var(--text-tertiary)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or run an action…"
            className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none"
          />
          <span className="font-mono text-[10px] text-[var(--text-tertiary)] shrink-0">ESC</span>
        </div>
        <div className="max-h-[380px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--text-secondary)]">
              No matching routes or actions.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setIndex(idx)}
                onClick={() => {
                  item.onSelect();
                  setOpen(false);
                  setQuery('');
                }}
                className={cn(
                  'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[var(--radius-control)] text-left transition-colors cursor-pointer',
                  idx === index ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]',
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.kind === 'Action' ? (
                    <Zap size={14} className="text-[var(--status-warn)] shrink-0" />
                  ) : (
                    <ArrowRight size={14} className="text-[var(--text-tertiary)] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{item.label}</div>
                    <div className="text-[11.5px] text-[var(--text-secondary)] truncate">{item.subtitle}</div>
                  </div>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] shrink-0">
                  {item.kind}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
