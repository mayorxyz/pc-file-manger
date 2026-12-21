import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookmarkPlus, RotateCcw } from 'lucide-react';
import {
  Button,
  Checkbox,
  ConfirmModal,
  Input,
  Modal,
  Pill,
  SegmentedControl,
  Select,
} from '../ui';
import { useVfsStore } from '../../store/vfs';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { RenamePreset, VfsNode } from '../../types/vfs';

type RenameMode = RenamePreset['mode'];

const INVALID_CHARS = /[<>:"/\\|?*]/;

const MODE_OPTIONS: { value: RenameMode; label: string }[] = [
  { value: 'replace', label: 'Find & replace' },
  { value: 'affix', label: 'Prefix / suffix' },
  { value: 'numbering', label: 'Numbering' },
  { value: 'case', label: 'Case' },
  { value: 'remove', label: 'Remove' },
  { value: 'date', label: 'Date' },
  { value: 'extension', label: 'Extension' },
  { value: 'template', label: 'Template' },
];

const TEMPLATE_TOKENS = ['{name}', '{n}', '{date}', '{ext}', '{parent}', '{size}'];

function splitName(name: string, isFolder: boolean): { base: string; ext: string } {
  if (isFolder) return { base: name, ext: '' };
  const idx = name.lastIndexOf('.');
  if (idx <= 0) return { base: name, ext: '' };
  return { base: name.slice(0, idx), ext: name.slice(idx + 1) };
}

function toTitleCase(s: string): string {
  return s.replace(/\w\S*/g, (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
}

function toSentenceCase(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function formatDateFromNode(node: VfsNode, fmt: string): string {
  const now = new Date();
  const src = node.modified || '';
  const m = src.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  const yyyy = m?.[1] ?? String(now.getFullYear());
  const mm = m?.[2] ?? String(now.getMonth() + 1).padStart(2, '0');
  const dd = m?.[3] ?? String(now.getDate()).padStart(2, '0');
  const hh = m?.[4] ?? String(now.getHours()).padStart(2, '0');
  const min = m?.[5] ?? String(now.getMinutes()).padStart(2, '0');
  return fmt
    .replace('YYYY', yyyy)
    .replace('MM', mm)
    .replace('DD', dd)
    .replace('HH', hh)
    .replace('mm', min);
}

interface PreviewRow {
  id: string;
  oldName: string;
  newName: string;
  status: 'OK' | 'Conflict' | 'Invalid' | 'Unchanged';
  reason?: string;
}

export function BatchRenameModal({
  open,
  onClose,
  items,
  onApplied,
}: {
  open: boolean;
  onClose: () => void;
  items: VfsNode[];
  onApplied?: (count: number) => void;
}) {
  const batchRename = useVfsStore((s) => s.batchRename);
  const presets = useVfsStore((s) => s.renamePresets);
  const addRenamePreset = useVfsStore((s) => s.addRenamePreset);
  const undo = useVfsStore((s) => s.undo);

  const [mode, setMode] = useState<RenameMode>('replace');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [matchCase, setMatchCase] = useState(false);

  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');

  const [numStart, setNumStart] = useState(1);
  const [numStep, setNumStep] = useState(1);
  const [numPad, setNumPad] = useState(3);
  const [numPos, setNumPos] = useState<'prefix' | 'suffix' | 'replace'>('prefix');

  const [caseMode, setCaseMode] = useState<'lower' | 'upper' | 'title' | 'sentence'>('lower');

  const [removeSpaces, setRemoveSpaces] = useState(false);
  const [removeBrackets, setRemoveBrackets] = useState(false);
  const [removeDigits, setRemoveDigits] = useState(false);

  const [dateFmt, setDateFmt] = useState('YYYY-MM-DD_HHmm');
  const [datePos, setDatePos] = useState<'prefix' | 'suffix'>('prefix');

  const [newExt, setNewExt] = useState('');

  const [template, setTemplate] = useState('{date}_{name}_{n}');

  const [resolveConflicts, setResolveConflicts] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setResolveConflicts(false);
      setConfirmOpen(false);
    }
  }, [open]);

  const applyPreset = (p: RenamePreset) => {
    setMode(p.mode);
    const c = p.config;
    if (p.mode === 'replace') {
      setFindText(String(c.find ?? ''));
      setReplaceText(String(c.replace ?? ''));
      setUseRegex(Boolean(c.regex));
      setMatchCase(Boolean(c.matchCase));
    } else if (p.mode === 'affix') {
      setPrefix(String(c.prefix ?? ''));
      setSuffix(String(c.suffix ?? ''));
    } else if (p.mode === 'numbering') {
      setNumStart(Number(c.start ?? 1));
      setNumStep(Number(c.step ?? 1));
      setNumPad(Number(c.pad ?? 3));
      setNumPos((c.position as 'prefix' | 'suffix' | 'replace') ?? 'prefix');
    } else if (p.mode === 'case') {
      setCaseMode((c.caseMode as typeof caseMode) ?? 'lower');
    } else if (p.mode === 'remove') {
      setRemoveSpaces(Boolean(c.spaces));
      setRemoveBrackets(Boolean(c.brackets));
      setRemoveDigits(Boolean(c.digits));
    } else if (p.mode === 'date') {
      setDateFmt(String(c.format ?? 'YYYY-MM-DD_HHmm'));
      setDatePos((c.position as 'prefix' | 'suffix') ?? 'prefix');
    } else if (p.mode === 'extension') {
      setNewExt(String(c.ext ?? ''));
    } else if (p.mode === 'template') {
      setTemplate(String(c.template ?? '{date}_{name}_{n}'));
    }
    toast.show('Loaded preset', p.name);
  };

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    const config: Record<string, string | number | boolean> =
      mode === 'replace'
        ? { find: findText, replace: replaceText, regex: useRegex, matchCase }
        : mode === 'affix'
          ? { prefix, suffix }
          : mode === 'numbering'
            ? { start: numStart, step: numStep, pad: numPad, position: numPos }
            : mode === 'case'
              ? { caseMode }
              : mode === 'remove'
                ? { spaces: removeSpaces, brackets: removeBrackets, digits: removeDigits }
                : mode === 'date'
                  ? { format: dateFmt, position: datePos }
                  : mode === 'extension'
                    ? { ext: newExt }
                    : { template };
    addRenamePreset({ name: presetName.trim(), mode, config });
    toast.success('Preset saved', presetName.trim());
    setPresetName('');
    setShowSavePreset(false);
  };

  const { rows, conflictCount, invalidCount, changedCount } = useMemo(() => {
    const rawNames = items.map((item, idx) => {
      const { base, ext } = splitName(item.name, item.kind === 'folder');
      let nextBase = base;
      let nextExt = ext;
      const numStr = String(numStart + idx * numStep).padStart(Math.max(1, numPad), '0');

      if (mode === 'replace' && findText) {
        try {
          const flags = matchCase ? 'g' : 'gi';
          const rx = useRegex
            ? new RegExp(findText, flags)
            : new RegExp(findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
          nextBase = base.replace(rx, replaceText);
        } catch {
          nextBase = base;
        }
      } else if (mode === 'affix') {
        nextBase = `${prefix}${base}${suffix}`;
      } else if (mode === 'numbering') {
        if (numPos === 'prefix') nextBase = `${numStr}_${base}`;
        else if (numPos === 'suffix') nextBase = `${base}_${numStr}`;
        else nextBase = numStr;
      } else if (mode === 'case') {
        if (caseMode === 'lower') nextBase = base.toLowerCase();
        else if (caseMode === 'upper') nextBase = base.toUpperCase();
        else if (caseMode === 'title') nextBase = toTitleCase(base);
        else nextBase = toSentenceCase(base);
      } else if (mode === 'remove') {
        let s = base;
        if (removeSpaces) s = s.replace(/\s+/g, '');
        if (removeBrackets) s = s.replace(/[()[\]{}]/g, '');
        if (removeDigits) s = s.replace(/\d+/g, '');
        nextBase = s;
      } else if (mode === 'date') {
        const stamp = formatDateFromNode(item, dateFmt);
        nextBase = datePos === 'prefix' ? `${stamp}_${base}` : `${base}_${stamp}`;
      } else if (mode === 'extension') {
        if (item.kind !== 'folder') nextExt = newExt.replace(/^\.+/, '');
      } else if (mode === 'template') {
        const parent = item.parentPath.split('\\').pop() || 'root';
        const stamp = formatDateFromNode(item, 'YYYY-MM-DD');
        const sizeLabel = formatBytes(item.size, 0).replace(/\s+/g, '');
        nextBase = template
          .replace(/\{name\}/g, base)
          .replace(/\{n\}/g, numStr)
          .replace(/\{date\}/g, stamp)
          .replace(/\{ext\}/g, ext || 'none')
          .replace(/\{parent\}/g, parent)
          .replace(/\{size\}/g, sizeLabel);
      }

      const combined = nextExt ? `${nextBase}.${nextExt}` : nextBase;
      return combined;
    });

    // Resolve duplicates with Append (1) if toggled
    const finalNames = [...rawNames];
    if (resolveConflicts) {
      const used = new Set<string>();
      for (let i = 0; i < finalNames.length; i++) {
        let candidate = finalNames[i];
        const lower = candidate.toLowerCase();
        if (used.has(lower)) {
          const { base, ext } = splitName(candidate, items[i].kind === 'folder');
          let n = 1;
          while (used.has((ext ? `${base} (${n}).${ext}` : `${base} (${n})`).toLowerCase())) n++;
          candidate = ext ? `${base} (${n}).${ext}` : `${base} (${n})`;
          finalNames[i] = candidate;
        }
        used.add(candidate.toLowerCase());
      }
    }

    const counts = new Map<string, number>();
    finalNames.forEach((n) => counts.set(n.toLowerCase(), (counts.get(n.toLowerCase()) ?? 0) + 1));

    let conflicts = 0;
    let invalids = 0;
    let changed = 0;

    const computedRows: PreviewRow[] = items.map((item, i) => {
      const nextName = finalNames[i];
      if (!nextName.trim() || INVALID_CHARS.test(nextName)) {
        invalids++;
        return { id: item.id, oldName: item.name, newName: nextName, status: 'Invalid', reason: 'Invalid characters or empty' };
      }
      if ((counts.get(nextName.toLowerCase()) ?? 0) > 1) {
        conflicts++;
        return { id: item.id, oldName: item.name, newName: nextName, status: 'Conflict', reason: 'Duplicate target name' };
      }
      if (nextName === item.name) {
        return { id: item.id, oldName: item.name, newName: nextName, status: 'Unchanged' };
      }
      changed++;
      return { id: item.id, oldName: item.name, newName: nextName, status: 'OK' };
    });

    return { rows: computedRows, conflictCount: conflicts, invalidCount: invalids, changedCount: changed };
  }, [
    items,
    mode,
    findText,
    replaceText,
    useRegex,
    matchCase,
    prefix,
    suffix,
    numStart,
    numStep,
    numPad,
    numPos,
    caseMode,
    removeSpaces,
    removeBrackets,
    removeDigits,
    dateFmt,
    datePos,
    newExt,
    template,
    resolveConflicts,
  ]);

  const executeRename = () => {
    const toRename = rows.filter((r) => r.status === 'OK').map((r) => ({ id: r.id, newName: r.newName }));
    if (toRename.length === 0) return;
    const res = batchRename(toRename);
    if (res.ok) {
      toast.success(`Renamed ${toRename.length} item${toRename.length === 1 ? '' : 's'}`, 'Single-batch undo available in toolbar.');
      onApplied?.(toRename.length);
      onClose();
    } else if (res.error) {
      toast.danger(res.error.title, res.error.message);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Batch rename"
        subtitle={`${items.length} selected item${items.length === 1 ? '' : 's'} · Preview`}
        size="lg"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)]">
              <span>{changedCount} will change</span>
              {conflictCount > 0 && <Pill tone="critical">{conflictCount} conflict{conflictCount > 1 ? 's' : ''}</Pill>}
              {invalidCount > 0 && <Pill tone="critical">{invalidCount} invalid</Pill>}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" iconLeft={<RotateCcw size={13} />} onClick={() => { undo(); toast.show('Undid last operation'); }}>
                Undo last
              </Button>
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button
                variant="primary"
                disabled={changedCount === 0 || conflictCount > 0 || invalidCount > 0}
                onClick={() => setConfirmOpen(true)}
              >
                Rename {changedCount} item{changedCount === 1 ? '' : 's'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Presets row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-label mr-1">PRESETS</span>
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="px-2 py-1 text-[11px] font-medium rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] cursor-pointer transition-colors"
                >
                  {p.name}
                </button>
              ))}
            </div>
            {showSavePreset ? (
              <div className="flex items-center gap-1.5">
                <Input value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="Preset name" className="w-36" />
                <Button size="sm" variant="primary" onClick={handleSavePreset}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowSavePreset(false)}>Cancel</Button>
              </div>
            ) : (
              <Button size="sm" variant="ghost" iconLeft={<BookmarkPlus size={13} />} onClick={() => setShowSavePreset(true)}>
                Save preset
              </Button>
            )}
          </div>

          {/* Mode selector */}
          <div className="overflow-x-auto">
            <SegmentedControl value={mode} onChange={(v) => setMode(v as RenameMode)} options={MODE_OPTIONS} />
          </div>

          {/* Mode controls */}
          <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] space-y-3">
            {mode === 'replace' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Find</label>
                    <Input value={findText} onChange={(e) => setFindText(e.target.value)} placeholder={useRegex ? 'Regex pattern…' : 'Text to find…'} mono />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Replace with</label>
                    <Input value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Replacement…" mono />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5">
                  <Checkbox checked={useRegex} onChange={setUseRegex} label="Use regex" />
                  <Checkbox checked={matchCase} onChange={setMatchCase} label="Match case" />
                </div>
              </div>
            )}

            {mode === 'affix' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Prefix</label>
                  <Input value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="e.g. 2026_" mono />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Suffix (before extension)</label>
                  <Input value={suffix} onChange={(e) => setSuffix(e.target.value)} placeholder="e.g. _final" mono />
                </div>
              </div>
            )}

            {mode === 'numbering' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Start</label>
                  <Input type="number" value={String(numStart)} onChange={(e) => setNumStart(Number(e.target.value) || 0)} mono />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Step</label>
                  <Input type="number" value={String(numStep)} onChange={(e) => setNumStep(Math.max(1, Number(e.target.value) || 1))} mono />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Padding</label>
                  <Select value={String(numPad)} onChange={(e) => setNumPad(Number(e.target.value))} className="w-full">
                    <option value="1">1 (1, 2, 3)</option>
                    <option value="2">2 (01, 02, 03)</option>
                    <option value="3">3 (001, 002, 003)</option>
                    <option value="4">4 (0001, 0002)</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Position</label>
                  <Select value={numPos} onChange={(e) => setNumPos(e.target.value as typeof numPos)} className="w-full">
                    <option value="prefix">Prefix</option>
                    <option value="suffix">Suffix</option>
                    <option value="replace">Replace name</option>
                  </Select>
                </div>
              </div>
            )}

            {mode === 'case' && (
              <div className="flex flex-wrap gap-2">
                {(['lower', 'upper', 'title', 'sentence'] as const).map((c) => (
                  <Button key={c} size="sm" variant={caseMode === c ? 'primary' : 'secondary'} onClick={() => setCaseMode(c)}>
                    {c === 'lower' ? 'lowercase' : c === 'upper' ? 'UPPERCASE' : c === 'title' ? 'Title Case' : 'Sentence case'}
                  </Button>
                ))}
              </div>
            )}

            {mode === 'remove' && (
              <div className="flex flex-wrap gap-5">
                <Checkbox checked={removeSpaces} onChange={setRemoveSpaces} label="Remove spaces" />
                <Checkbox checked={removeBrackets} onChange={setRemoveBrackets} label="Remove brackets () [] {}" />
                <Checkbox checked={removeDigits} onChange={setRemoveDigits} label="Remove digits (0–9)" />
              </div>
            )}

            {mode === 'date' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Format (EXIF for images, modified for others)</label>
                  <Select value={dateFmt} onChange={(e) => setDateFmt(e.target.value)} className="w-full">
                    <option value="YYYY-MM-DD_HHmm">YYYY-MM-DD_HHmm</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="YYYYMMDD">YYYYMMDD</option>
                    <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Position</label>
                  <Select value={datePos} onChange={(e) => setDatePos(e.target.value as typeof datePos)} className="w-full">
                    <option value="prefix">Prefix</option>
                    <option value="suffix">Suffix</option>
                  </Select>
                </div>
              </div>
            )}

            {mode === 'extension' && (
              <div className="space-y-1 max-w-xs">
                <label className="text-xs font-medium text-[var(--text-secondary)]">New extension (files only)</label>
                <Input value={newExt} onChange={(e) => setNewExt(e.target.value)} placeholder="e.g. md or jpg" mono />
              </div>
            )}

            {mode === 'template' && (
              <div className="space-y-2.5">
                <Input value={template} onChange={(e) => setTemplate(e.target.value)} mono />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] text-[var(--text-tertiary)] mr-1">TOKENS:</span>
                  {TEMPLATE_TOKENS.map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => setTemplate((t) => `${t}${tok}`)}
                      className="px-2 py-0.5 font-mono text-[11px] rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {conflictCount > 0 && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-[var(--radius-control)] bg-[var(--status-crit-bg)] border border-[var(--status-crit-border)] text-xs text-[var(--status-crit)]">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle size={14} /> {conflictCount} duplicate target filename{conflictCount > 1 ? 's' : ''} detected.
              </span>
              <Button size="sm" variant="secondary" onClick={() => setResolveConflicts(true)}>
                Append (1)
              </Button>
            </div>
          )}

          {/* Live preview table */}
          <div className="border border-[var(--border-hairline)] rounded-[var(--radius-control)] overflow-hidden">
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] text-left font-mono text-[10.5px] text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-3 py-2 font-medium">OLD NAME</th>
                    <th className="px-3 py-2 font-medium">NEW NAME</th>
                    <th className="px-3 py-2 font-medium w-28">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className={
                        r.status === 'Conflict' || r.status === 'Invalid'
                          ? 'bg-[var(--status-crit-bg)]/40'
                          : ''
                      }
                    >
                      <td className="px-3 py-2 font-mono text-[var(--text-secondary)] truncate max-w-[240px]">{r.oldName}</td>
                      <td className={`px-3 py-2 font-mono truncate max-w-[260px] ${r.status === 'OK' ? 'text-[var(--text-primary)] font-medium' : r.status === 'Conflict' || r.status === 'Invalid' ? 'text-[var(--status-crit)] font-medium' : 'text-[var(--text-tertiary)]'}`}>
                        {r.newName || '—'}
                      </td>
                      <td className="px-3 py-2">
                        <Pill tone={r.status === 'OK' ? 'healthy' : r.status === 'Unchanged' ? 'neutral' : 'critical'}>
                          {r.status}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeRename}
        title={`Batch rename ${changedCount} item${changedCount === 1 ? '' : 's'}?`}
        body="All changes are recorded as a single undoable batch in the history stack."
        summary={`${changedCount} items`}
        confirmLabel="Apply renames"
      />
    </>
  );
}
