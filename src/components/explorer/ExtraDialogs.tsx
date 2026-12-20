import { useEffect, useState } from 'react';
import { Folder, Lock, QrCode, Smartphone, Wifi } from 'lucide-react';
import { Button, Checkbox, Input, Modal, Pill, Select } from '../ui';
import { useVfsStore } from '../../store/vfs';
import { filesApi } from '../../api/files';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { VfsConflictItem, VfsNode } from '../../types/vfs';

export function FolderPickerModal({
  open,
  onClose,
  title,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onPick: (path: string) => void;
}) {
  const nodes = useVfsStore((s) => s.nodes);
  const [selected, setSelected] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => setSelected((prev) => prev || m.defaultDocsPath));
  }, []);
  const folders = nodes
    .filter((n) => n.kind === 'folder' && !n.inRecycleBin && !n.path.includes('.zip\\') && !n.path.includes('.7z\\') && !n.path.includes('.iso\\'))
    .slice(0, 32);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Choose a destination folder."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => { onPick(selected); onClose(); }}>Choose folder</Button>
        </>
      }
    >
      <div className="space-y-3">
        <Input value={selected} onChange={(e) => setSelected(e.target.value)} mono />
        <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-[var(--radius-control)]">
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelected(f.path)}
              className={`w-full text-left px-3 py-2 flex items-center gap-2 text-xs cursor-pointer hover:bg-[var(--bg-surface-hover)] ${
                selected === f.path ? 'bg-[var(--bg-surface-active)] font-medium' : ''
              }`}
            >
              <Folder size={13} className="text-[var(--text-secondary)] shrink-0" />
              <span className="font-mono truncate">{f.path}</span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export function AddLocationModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const addLocation = useVfsStore((s) => s.addLocation);
  const [type, setType] = useState<'SMB' | 'FTP' | 'SFTP' | 'WebDAV'>('SMB');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('445');
  const [username, setUsername] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => {
      setHost((prev) => prev || m.defaultHost);
      setUsername((prev) => prev || m.defaultUsername);
    });
  }, []);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await filesApi.testLocationConnection(host);
    setTesting(false);
    setTestResult(res.ok ? { ok: true, msg: `Connected (${res.latencyMs} ms)` } : { ok: false, msg: res.error ?? 'Failed' });
  };

  const handleSave = () => {
    if (!host.trim()) return;
    const isNetwork = type === 'SMB';
    const path = isNetwork ? `\\\\${host}\\share` : `${type.toLowerCase()}://${host}:${port}`;
    addLocation({
      name: isNetwork ? `\\\\${host}\\share` : `${type} · ${host}`,
      path,
      kind: isNetwork ? 'network' : 'network',
      protocol: type,
      host,
      status: host.trim().toLowerCase() === 'bad.host' ? 'Offline' : 'Connected',
    });
    toast.success('Location added', path);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add network location"
      subtitle="Connect SMB, FTP, SFTP, or WebDAV shares (tip: try bad.host to simulate failure)."
      footer={
        <>
          <Button variant="secondary" onClick={handleTest} disabled={testing}>
            {testing ? 'Testing…' : 'Test connection'}
          </Button>
          <Button variant="primary" onClick={handleSave}>Add location</Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Protocol</label>
            <Select
              value={type}
              onChange={(e) => {
                const v = e.target.value as typeof type;
                setType(v);
                setPort(v === 'SMB' ? '445' : v === 'FTP' ? '21' : v === 'SFTP' ? '22' : '443');
              }}
              className="w-full"
            >
              <option>SMB</option>
              <option>FTP</option>
              <option>SFTP</option>
              <option>WebDAV</option>
            </Select>
          </div>
          <div className="col-span-2 space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Host</label>
            <Input value={host} onChange={(e) => setHost(e.target.value)} mono />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Port</label>
            <Input value={port} onChange={(e) => setPort(e.target.value)} mono />
          </div>
          <div className="col-span-2 space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Username</label>
            <Input value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Password</label>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <Checkbox checked={remember} onChange={setRemember} label="Remember credentials" />
        {testResult && (
          <div className="flex items-center gap-2 text-xs">
            <Wifi size={13} />
            <Pill tone={testResult.ok ? 'healthy' : 'critical'}>{testResult.msg}</Pill>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function SelectByPatternModal({
  open,
  onClose,
  nodes,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  nodes: VfsNode[];
  onSelect: (ids: string[]) => void;
}) {
  const [pattern, setPattern] = useState('*.pdf');

  const regex = (() => {
    try {
      const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
      return new RegExp(`^${escaped}$`, 'i');
    } catch {
      return null;
    }
  })();

  const matches = regex ? nodes.filter((n) => regex.test(n.name)) : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Select by pattern"
      subtitle="Use wildcards like *.jpg, invoice_*, or report?.pdf."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={matches.length === 0} onClick={() => { onSelect(matches.map((m) => m.id)); onClose(); }}>
            Select {matches.length} item{matches.length === 1 ? '' : 's'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Input value={pattern} onChange={(e) => setPattern(e.target.value)} mono autoFocus />
        <div className="text-xs font-mono text-[var(--text-secondary)]">
          Live matches: <span className="font-semibold text-[var(--text-primary)]">{matches.length}</span> of {nodes.length} items
        </div>
      </div>
    </Modal>
  );
}

export function CreateLinkModal({
  open,
  onClose,
  parentPath,
  defaultTarget,
  defaultType = 'symbolic',
}: {
  open: boolean;
  onClose: () => void;
  parentPath: string;
  defaultTarget?: string;
  defaultType?: 'symbolic' | 'hard' | 'junction';
}) {
  const createLink = useVfsStore((s) => s.createLink);
  const [linkType, setLinkType] = useState<'symbolic' | 'hard' | 'junction'>(defaultType);
  const [name, setName] = useState('link_target');
  const [target, setTarget] = useState(defaultTarget ?? '');
  const [fallbackTarget, setFallbackTarget] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => setFallbackTarget(m.defaultDocsPath));
  }, []);

  useEffect(() => {
    if (open) {
      setLinkType(defaultType);
      setTarget(defaultTarget ?? fallbackTarget);
      const base = (defaultTarget ?? 'target').split('\\').pop() || 'target';
      setName(`${base}_link`);
    }
  }, [open, defaultTarget, defaultType, fallbackTarget]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create filesystem link"
      subtitle="Symbolic links on Windows normally require Administrator privileges."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              const res = createLink(parentPath, name, target, linkType);
              if (res.ok) toast.success(`Created ${linkType} link`, name);
              else if (res.error) toast.danger(res.error.title, res.error.message);
              onClose();
            }}
          >
            Create link
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Link type</label>
          <Select value={linkType} onChange={(e) => setLinkType(e.target.value as typeof linkType)} className="w-full">
            <option value="symbolic">Symbolic link (admin required)</option>
            <option value="hard">Hard link (files on same drive)</option>
            <option value="junction">Junction (folder redirect)</option>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Link name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} mono />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Target path</label>
          <Input value={target} onChange={(e) => setTarget(e.target.value)} mono />
        </div>
      </div>
    </Modal>
  );
}

export function EncryptDecryptModal({
  open,
  onClose,
  mode,
  items,
}: {
  open: boolean;
  onClose: () => void;
  mode: 'encrypt' | 'decrypt';
  items: VfsNode[];
}) {
  const encrypt = useVfsStore((s) => s.encrypt);
  const decrypt = useVfsStore((s) => s.decrypt);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [demoPassword, setDemoPassword] = useState('');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => setDemoPassword(m.demoExtractPasswordHint));
  }, []);

  const handleSubmit = () => {
    if (mode === 'encrypt') {
      if (!pw) {
        setErr('Enter a password to encrypt.');
        return;
      }
      encrypt(items.map((i) => i.id));
      toast.success(`Encrypted ${items.length} item(s)`, 'AES-256 .enc created');
      setPw('');
      onClose();
    } else {
      if (pw !== demoPassword) {
        setErr(`Wrong password. Mock demo password: ${demoPassword}`);
        return;
      }
      items.forEach((i) => decrypt(i.id));
      toast.success('Decrypted file', items[0]?.name);
      setPw('');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'encrypt' ? 'Encrypt file (AES-256)' : 'Decrypt file'}
      subtitle={items.length === 1 ? items[0]?.name : `${items.length} selected items`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" iconLeft={<Lock size={13} />} onClick={handleSubmit}>
            {mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}
          </Button>
        </>
      }
    >
      <div className="space-y-2.5">
        <label className="text-xs font-medium text-[var(--text-secondary)]">
          {mode === 'encrypt' ? 'Choose encryption password' : `Enter password${demoPassword ? ` (mock: ${demoPassword})` : ''}`}
        </label>
        <Input type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(null); }} autoFocus />
        {err && <div className="text-xs text-[var(--status-crit)]">{err}</div>}
      </div>
    </Modal>
  );
}

export function SendToPhoneModal({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: VfsNode[];
}) {
  const addPhoneTransfer = useVfsStore((s) => s.addPhoneTransfer);
  const recent = useVfsStore((s) => s.phoneRecentTransfers);
  const [pin, setPin] = useState('—');

  useEffect(() => {
    filesApi.getExplorerMetadata().then((m) => setPin(m.demoPin));
  }, []);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send to Phone"
      subtitle="Simulated QR / PIN local Wi-Fi handoff."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button
            variant="primary"
            iconLeft={<Smartphone size={13} />}
            onClick={() => {
              const total = items.reduce((s, n) => s + n.size, 0);
              const label = items.length === 1 ? items[0].name : `${items.length} files`;
              addPhoneTransfer(label, total);
              toast.success('Sent to phone (simulated)', label);
              onClose();
            }}
          >
            Simulate send
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-28 rounded-[var(--radius-card)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
            <QrCode size={68} />
          </div>
          <div className="space-y-1">
            <div className="font-mono-label">PAIRING PIN</div>
            <div className="font-mono text-[24px] tracking-[0.2em] font-semibold">{pin}</div>
            <div className="font-mono text-xs text-[var(--text-tertiary)]">Sending {items.length} item(s) · {formatBytes(items.reduce((s, n) => s + n.size, 0))}</div>
          </div>
        </div>
        <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
          <div className="font-mono-label">RECENT HANDOFFS</div>
          {recent.slice(0, 3).map((r) => (
            <div key={r.id} className="flex justify-between font-mono text-xs text-[var(--text-secondary)]">
              <span className="truncate">{r.file}</span>
              <span>{formatBytes(r.size)} · {r.time}</span>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export function ConflictCompareModal({
  open,
  onClose,
  title,
  conflicts,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  conflicts: VfsConflictItem[];
  onApply: (decisions: Record<string, 'replace' | 'skip' | 'keep_both'>) => void;
}) {
  const [decisions, setDecisions] = useState<Record<string, 'replace' | 'skip' | 'keep_both'>>({});
  const [applyAll, setApplyAll] = useState(false);

  useEffect(() => {
    const map: Record<string, 'replace' | 'skip' | 'keep_both'> = {};
    conflicts.forEach((c) => { map[c.id] = c.resolution; });
    setDecisions(map);
  }, [conflicts, open]);

  const setChoice = (id: string, choice: 'replace' | 'skip' | 'keep_both') => {
    if (applyAll) {
      const next: Record<string, 'replace' | 'skip' | 'keep_both'> = {};
      conflicts.forEach((c) => { next[c.id] = choice; });
      setDecisions(next);
    } else {
      setDecisions((prev) => ({ ...prev, [id]: choice }));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={`${conflicts.length} destination conflict(s) found`}
      size="lg"
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <Checkbox checked={applyAll} onChange={setApplyAll} label="Apply choice to all" />
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={() => { onApply(decisions); onClose(); }}>Apply choices</Button>
          </div>
        </div>
      }
    >
      <div className="divide-y divide-[var(--border-hairline)]">
        {conflicts.map((c) => (
          <div key={c.id} className="py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold">{c.name}</span>
              <Select
                value={decisions[c.id] ?? 'replace'}
                onChange={(e) => setChoice(c.id, e.target.value as 'replace' | 'skip' | 'keep_both')}
              >
                <option value="replace">Replace destination</option>
                <option value="skip">Skip file</option>
                <option value="keep_both">Keep both</option>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
                <div className="text-[var(--text-tertiary)]">SOURCE · {formatBytes(c.sourceSize)} · {c.sourceModified}</div>
                {c.sourcePreview && <pre className="mt-1 whitespace-pre-wrap text-[10px] text-[var(--text-secondary)]">{c.sourcePreview}</pre>}
              </div>
              <div className="p-2 rounded-[6px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
                <div className="text-[var(--text-tertiary)]">DESTINATION · {formatBytes(c.destSize)} · {c.destModified}</div>
                {c.destPreview && <pre className="mt-1 whitespace-pre-wrap text-[10px] text-[var(--text-secondary)]">{c.destPreview}</pre>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
