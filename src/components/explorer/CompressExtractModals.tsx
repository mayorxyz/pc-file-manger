import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileArchive, Lock } from 'lucide-react';
import { Button, Checkbox, ConfirmModal, Input, Modal, Pill, ProgressBar, Select } from '../ui';
import { estimateCompressedSize, useVfsStore } from '../../store/vfs';
import { filesApi } from '../../api/files';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { VfsNode } from '../../types/vfs';

const LEVELS = ['Store (no compression)', 'Fast', 'Normal', 'Maximum'];

function passwordStrength(pw: string): { label: string; score: number; tone: string } {
  if (!pw) return { label: 'None', score: 0, tone: 'var(--border-strong)' };
  let score = 1;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10 && /[A-Z0-9!@#$%^&*]/.test(pw)) score += 1;
  if (pw.length >= 14 && /[a-z]/.test(pw) && /[0-9]/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) score += 1;
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];
  const tones = ['var(--series-crit)', 'var(--series-warn)', 'var(--series-good)', 'var(--series-good)'];
  return { label: labels[Math.min(3, score - 1)], score, tone: tones[Math.min(3, score - 1)] };
}

export function CompressModal({
  open,
  onClose,
  items,
  defaultDir,
  defaultFormat = 'zip',
  onShowInFolder,
}: {
  open: boolean;
  onClose: () => void;
  items: VfsNode[];
  defaultDir: string;
  defaultFormat?: 'zip' | '7z' | 'tar.gz';
  onShowInFolder?: (dir: string) => void;
}) {
  const compress = useVfsStore((s) => s.compress);
  const addTransfer = useVfsStore((s) => s.addTransfer);
  const [format, setFormat] = useState<'zip' | '7z' | 'tar.gz'>(defaultFormat);
  const [name, setName] = useState('archive');
  const [dest, setDest] = useState(defaultDir);
  const [level, setLevel] = useState(2);
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [splitVolumes, setSplitVolumes] = useState(false);
  const [volumeSize, setVolumeSize] = useState('650 MB');
  const [deleteOriginals, setDeleteOriginals] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (open) {
      setFormat(defaultFormat);
      const base = items.length === 1 ? items[0].name.replace(/\.[^.]+$/, '') : 'archive_bundle';
      setName(base);
      setDest(defaultDir);
      setRunning(false);
      setProgress(0);
    }
  }, [open, defaultFormat, defaultDir, items]);

  const totalRaw = items.reduce((s, n) => s + n.size, 0);
  const est = estimateCompressedSize(items, level);
  const ratio = totalRaw > 0 ? Math.round((est / totalRaw) * 100) : 100;
  const pwStrength = passwordStrength(password);
  const pwMismatch = usePassword && password !== confirmPw;
  const archiveFullName = `${name.trim() || 'archive'}.${format}`;

  const runCompress = () => {
    if (usePassword && (!password || pwMismatch)) {
      toast.warning('Passwords must match before compressing');
      return;
    }
    setRunning(true);
    setProgress(15);
    const id = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 95) {
          window.clearInterval(id);
          const res = compress(
            items.map((i) => i.id),
            dest,
            archiveFullName,
            level,
            { password: usePassword ? password : undefined, deleteOriginals },
          );
          if (res.ok) {
            addTransfer({
              name: archiveFullName,
              operation: 'compress',
              source: `${items.length} items`,
              destination: `${dest}\\${archiveFullName}`,
              totalBytes: Math.max(est, 1024),
              copiedBytes: Math.max(est, 1024),
              filesTotal: items.length,
              filesDone: items.length,
              currentFile: 'Completed',
              speedMBs: 0,
              etaSec: 0,
              status: 'Completed',
              ratio: ratio / 100,
              verifyAfterCopy: true,
            });
            toast.success(`Created ${archiveFullName} (${formatBytes(est)})`, onShowInFolder ? 'Show in folder via Explorer' : undefined);
            onShowInFolder?.(dest);
          } else if (res.error) {
            toast.danger(res.error.title, res.error.message);
          }
          setRunning(false);
          onClose();
          return 100;
        }
        return p + 25;
      });
    }, 180);
  };

  return (
    <>
      <Modal
        open={open}
        onClose={() => !running && onClose()}
        title="Compress to archive"
        subtitle={`Create: Zip / 7z / tar.gz · Extract: Zip / 7z / rar / tar / gz / iso (mock)`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" disabled={running} onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              disabled={running || items.length === 0 || pwMismatch}
              onClick={() => (deleteOriginals ? setConfirmDeleteOpen(true) : runCompress())}
            >
              {running ? 'Compressing…' : `Create ${archiveFullName}`}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Archive name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} mono />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Format</label>
              <Select value={format} onChange={(e) => setFormat(e.target.value as 'zip' | '7z' | 'tar.gz')} className="w-full">
                <option value="zip">Zip (.zip)</option>
                <option value="7z">7-Zip (.7z)</option>
                <option value="tar.gz">Tar Gzip (.tar.gz)</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Destination folder</label>
            <Input value={dest} onChange={(e) => setDest(e.target.value)} mono />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Compression level</span>
              <span className="font-mono font-medium">{LEVELS[level]}</span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <FileArchive size={14} /> {items.length} item{items.length > 1 ? 's' : ''} ({formatBytes(totalRaw)})
            </span>
            <span className="font-mono font-medium tabular-nums">
              Estimated: {formatBytes(est)} ({ratio}%)
            </span>
          </div>

          <div className="space-y-3 pt-1 border-t border-[var(--border-hairline)]">
            <Checkbox checked={usePassword} onChange={setUsePassword} label="Encrypt with password (AES-256)" />
            {usePassword && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-6">
                <div className="space-y-1">
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
                  <div className="flex items-center gap-2 text-[11px]">
                    <div className="flex-1 h-1 rounded-full bg-[var(--bg-surface-hover)] overflow-hidden">
                      <div className="h-full transition-all" style={{ width: `${pwStrength.score * 25}%`, backgroundColor: pwStrength.tone }} />
                    </div>
                    <span className="font-mono text-[var(--text-tertiary)]">{pwStrength.label}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <Input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Confirm password" />
                  {pwMismatch && <span className="text-[11px] text-[var(--status-crit)]">Passwords do not match</span>}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <Checkbox checked={splitVolumes} onChange={setSplitVolumes} label="Split into volumes" />
              {splitVolumes && (
                <Select value={volumeSize} onChange={(e) => setVolumeSize(e.target.value)}>
                  <option>100 MB</option>
                  <option>650 MB</option>
                  <option>1 GB</option>
                  <option>4 GB</option>
                </Select>
              )}
            </div>
            <Checkbox checked={deleteOriginals} onChange={setDeleteOriginals} label="Delete originals after compress" />
          </div>

          {running && (
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[11px] text-[var(--text-secondary)]">
                <span>Adding {items.length} files…</span>
                <span>{progress}%</span>
              </div>
              <ProgressBar value={progress} />
            </div>
          )}
        </div>
      </Modal>
      <ConfirmModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={runCompress}
        title="Delete originals after compression?"
        body={`The ${items.length} source item(s) will be removed once ${archiveFullName} finishes.`}
        summary={`${items.length} items · ${formatBytes(totalRaw)}`}
        confirmLabel="Compress & delete"
        destructive
      />
    </>
  );
}

export function ExtractModal({
  open,
  onClose,
  archive,
  defaultDest,
  selectedChildIds,
}: {
  open: boolean;
  onClose: () => void;
  archive: VfsNode | null;
  defaultDest: string;
  selectedChildIds?: string[];
}) {
  const extract = useVfsStore((s) => s.extract);
  const [dest, setDest] = useState(defaultDest);
  const [createSubfolder, setCreateSubfolder] = useState(true);
  const [overwrite, setOverwrite] = useState('ask');
  const [password, setPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [demoPassword, setDemoPassword] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => setDemoPassword(m.demoExtractPasswordHint));
  }, []);

  useEffect(() => {
    if (open) {
      setDest(defaultDest);
      setCreateSubfolder(true);
      setPassword('');
      setPwError(null);
    }
  }, [open, defaultDest, archive?.id]);

  if (!archive) return null;

  const handleExtract = () => {
    if (archive.encrypted && password !== demoPassword) {
      setPwError(`Incorrect password. Hint for mock demo: ${demoPassword}`);
      return;
    }
    const res = extract(archive.id, dest, selectedChildIds, createSubfolder);
    if (res.ok) {
      toast.success(`Extracted ${archive.name}`, `Saved to ${dest}`);
      onClose();
    } else if (res.error) {
      toast.danger(res.error.title, res.error.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={selectedChildIds && selectedChildIds.length > 0 ? 'Extract selected entries' : 'Extract archive'}
      subtitle={archive.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleExtract}>Extract</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Destination</label>
          <Input value={dest} onChange={(e) => setDest(e.target.value)} mono />
        </div>
        <Checkbox checked={createSubfolder} onChange={setCreateSubfolder} label={`Create subfolder "${archive.name.replace(/\.[^.]+$/, '')}"`} />
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">If files already exist</label>
          <Select value={overwrite} onChange={(e) => setOverwrite(e.target.value)} className="w-full">
            <option value="ask">Ask before overwriting</option>
            <option value="replace">Replace existing files</option>
            <option value="skip">Skip existing files</option>
            <option value="rename">Rename extracted files</option>
          </Select>
        </div>
        {archive.encrypted && (
          <div className="space-y-1.5 p-3 rounded-[var(--radius-control)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Lock size={13} /> Password required (AES-256)
            </div>
            <Input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPwError(null); }}
              placeholder={demoPassword ? `Enter archive password (${demoPassword})` : 'Enter archive password'}
            />
            {pwError && <div className="text-[11px] text-[var(--status-crit)]">{pwError}</div>}
          </div>
        )}
      </div>
    </Modal>
  );
}

export function ArchiveTestModal({
  open,
  onClose,
  archive,
}: {
  open: boolean;
  onClose: () => void;
  archive: VfsNode | null;
}) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; details: string[] } | null>(null);

  useEffect(() => {
    if (!open || !archive) return;
    setTesting(true);
    setResult(null);
    filesApi.testArchiveIntegrity(archive.id).then((res) => {
      setResult(res);
      setTesting(false);
    });
  }, [open, archive]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Test archive integrity"
      subtitle={archive?.name}
      footer={<Button variant="primary" onClick={onClose}>Close</Button>}
    >
      {testing ? (
        <div className="space-y-2 py-4">
          <div className="font-mono text-xs text-[var(--text-secondary)]">Verifying CRC32 checksums…</div>
          <ProgressBar value={65} />
        </div>
      ) : result ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {result.ok ? (
              <CheckCircle2 size={18} className="text-[var(--status-good)]" />
            ) : (
              <AlertTriangle size={18} className="text-[var(--status-crit)]" />
            )}
            <span className="text-sm font-semibold">{result.message}</span>
            <Pill tone={result.ok ? 'healthy' : 'critical'}>{result.ok ? 'OK' : 'Corrupt'}</Pill>
          </div>
          <ul className="space-y-1.5 font-mono text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] rounded-[var(--radius-control)] p-3">
            {result.details.map((d) => <li key={d}>{d}</li>)}
          </ul>
        </div>
      ) : null}
    </Modal>
  );
}
