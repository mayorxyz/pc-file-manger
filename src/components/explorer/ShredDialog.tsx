import { useEffect, useState } from 'react';
import { AlertTriangle, Flame, HardDrive } from 'lucide-react';
import { Button, Card, Input, Modal, ProgressBar, Select } from '../ui';
import { useVfsStore } from '../../store/vfs';
import { storageApi } from '../../api/storage';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { DriveInfo, DriveWipeConfig } from '../../types';
import type { VfsNode } from '../../types/vfs';

export function ShredModal({
  open,
  onClose,
  items,
  onComplete,
}: {
  open: boolean;
  onClose: () => void;
  items: VfsNode[];
  onComplete?: () => void;
}) {
  const shred = useVfsStore((s) => s.shred);
  const [passes, setPasses] = useState(3);
  const [confirmText, setConfirmText] = useState('');
  const [running, setRunning] = useState(false);
  const [currentPass, setCurrentPass] = useState(0);
  const [progress, setProgress] = useState(0);

  const totalSize = items.reduce((s, n) => s + n.size, 0);
  const ready = confirmText.trim() === 'SHRED' && !running && items.length > 0;

  const runShred = () => {
    setRunning(true);
    setCurrentPass(1);
    setProgress(8);
    let step = 0;
    const totalSteps = passes * 4;
    const id = window.setInterval(() => {
      step += 1;
      setCurrentPass(Math.min(passes, Math.ceil(step / 4)));
      setProgress(Math.min(100, Math.round((step / totalSteps) * 100)));
      if (step >= totalSteps) {
        window.clearInterval(id);
        shred(items.map((i) => i.id), passes);
        toast.warning(`Shredded ${items.length} item${items.length > 1 ? 's' : ''}`, `Irreversible ${passes}-pass wipe complete.`);
        setRunning(false);
        setConfirmText('');
        setCurrentPass(0);
        setProgress(0);
        onComplete?.();
        onClose();
      }
    }, 180);
  };

  return (
    <Modal
      open={open}
      onClose={() => !running && onClose()}
      title="Shred (secure delete)"
      subtitle="Cannot be undone. Not stored in the Recycle Bin."
      footer={
        <>
          <Button variant="secondary" disabled={running} onClick={onClose}>Cancel</Button>
          <Button variant="danger" disabled={!ready} iconLeft={<Flame size={14} />} onClick={runShred}>
            {running ? `Pass ${currentPass} of ${passes}…` : 'Shred permanently'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="p-3 rounded-[var(--radius-control)] bg-[var(--status-crit-bg)] border border-[var(--status-crit-border)] text-xs text-[var(--status-crit)] flex items-start gap-2.5">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Irreversible operation</div>
            <div>{items.length} item(s) totaling {formatBytes(totalSize)} will be permanently destroyed and marked Irreversible in the Action log.</div>
          </div>
        </div>

        <div className="p-3 rounded-[var(--radius-control)] bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] text-xs text-[var(--status-warn)]">
          <strong>SSD note:</strong> Overwriting individual files is less reliable on SSDs due to wear leveling. For sensitive data on solid-state drives, full-disk encryption (BitLocker) is recommended.
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Overwrite method</label>
          <Select value={String(passes)} onChange={(e) => setPasses(Number(e.target.value))} className="w-full" disabled={running}>
            <option value="1">1 pass (zeros — fast)</option>
            <option value="3">3 pass (DoD 5220.22-M style)</option>
            <option value="7">7 pass (paranoid overwrite)</option>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            Type <span className="font-mono font-semibold text-[var(--text-primary)]">SHRED</span> to confirm
          </label>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="SHRED"
            mono
            disabled={running}
          />
        </div>

        {running && (
          <div className="space-y-1.5">
            <div className="flex justify-between font-mono text-xs text-[var(--text-secondary)]">
              <span>Pass {currentPass} of {passes}</span>
              <span>{progress}%</span>
            </div>
            <ProgressBar value={progress} tone="crit" />
          </div>
        )}
      </div>
    </Modal>
  );
}

export function WipeFreeSpaceCard() {
  const [configs, setConfigs] = useState<DriveWipeConfig[]>([]);
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [drive, setDrive] = useState('');
  const [passes, setPasses] = useState(1);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    Promise.all([storageApi.getDriveWipeConfigs(), storageApi.getDrives()]).then(([cfgs, ds]) => {
      setConfigs(cfgs);
      setDrives(ds);
      if (cfgs[0]) setDrive(cfgs[0].path);
    });
  }, []);

  const selectedConfig = configs.find((c) => c.path === drive) ?? configs[0];
  const etaMin = (selectedConfig?.minutesPerPass ?? 0) * passes;

  const startWipe = () => {
    setRunning(true);
    setProgress(10);
    const id = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 95) {
          window.clearInterval(id);
          setRunning(false);
          toast.success(`Free space wiped on ${drive}`, `${passes}-pass simulated wipe finished.`);
          return 100;
        }
        return p + 18;
      });
    }, 240);
  };

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-label">
          <HardDrive size={13} /> WIPE FREE SPACE
        </div>
        <span className="font-mono text-[11px] text-[var(--text-tertiary)]">Est. ~{etaMin} min</span>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Overwrites unallocated space left behind by previously deleted files without touching active data.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={drive} onChange={(e) => setDrive(e.target.value)}>
          {configs.map((cfg) => {
            const drv = drives.find((d) => d.id === cfg.id);
            const freeText = drv ? ` (${formatBytes(drv.freeBytes, 0)} free)` : '';
            return (
              <option key={cfg.id} value={cfg.path}>
                {cfg.label}{freeText}
              </option>
            );
          })}
        </Select>
        <Select value={String(passes)} onChange={(e) => setPasses(Number(e.target.value))}>
          <option value="1">1 pass zeros</option>
          <option value="3">3 pass DoD-style</option>
        </Select>
        <Button size="sm" variant="secondary" disabled={running} onClick={startWipe}>
          {running ? 'Wiping…' : 'Start wipe'}
        </Button>
      </div>
      {running && <ProgressBar value={progress} tone="warn" />}
    </Card>
  );
}
