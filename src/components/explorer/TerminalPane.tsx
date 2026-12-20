import { useEffect, useRef, useState } from 'react';
import { Columns, Link2, Plus, Terminal, X } from 'lucide-react';
import { useVfsStore } from '../../store/vfs';
import { joinWinPath, parentOfPath } from '../../lib/path';
import { filesApi } from '../../api/files';
import { formatBytes } from '../../lib/format';
import type { ExplorerMetadata } from '../../types';

type ShellType = 'PowerShell' | 'CMD' | 'WSL';

interface TermLine {
  id: string;
  text: string;
  tone?: 'default' | 'muted' | 'good' | 'warn' | 'crit';
}

interface TermSession {
  id: string;
  shell: ShellType;
  cwd: string;
  lines: TermLine[];
  history: string[];
  histIdx: number;
  pendingDel?: string;
}

const mkLine = (text: string, tone: TermLine['tone'] = 'default'): TermLine => ({
  id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  text,
  tone,
});

function promptFor(shell: ShellType, cwd: string, username: string): string {
  if (shell === 'PowerShell') return `PS ${cwd}> `;
  if (shell === 'CMD') return `${cwd}>`;
  const wsl = cwd.replace(/^C:\\/i, '/mnt/c/').replace(/\\/g, '/');
  return `${username || 'user'}@desktop:${wsl}$ `;
}

function createSession(shell: ShellType, cwd: string, versions?: ExplorerMetadata['shellVersions']): TermSession {
  const banner =
    shell === 'PowerShell'
      ? `${versions?.powershell ?? 'Windows PowerShell'} (DiskPilot simulated terminal). Type "help" for commands.`
      : shell === 'CMD'
        ? 'Microsoft Windows [Simulated CMD]. Type "help" for commands.'
        : `${versions?.wsl ?? 'WSL'} (mock shell). Type "help" for commands.`;
  return {
    id: `ts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    shell,
    cwd,
    lines: [mkLine(banner, 'muted')],
    history: [],
    histIdx: -1,
  };
}

export function TerminalPane({
  open,
  onClose,
  explorerPath,
  onNavigateExplorer,
  runCommandTrigger,
}: {
  open: boolean;
  onClose: () => void;
  explorerPath: string;
  onNavigateExplorer: (path: string) => void;
  runCommandTrigger?: { seq: number; command: string } | null;
}) {
  const listChildren = useVfsStore((s) => s.listChildren);
  const createFolder = useVfsStore((s) => s.createFolder);
  const createFile = useVfsStore((s) => s.createFile);
  const deleteToRecycle = useVfsStore((s) => s.deleteToRecycle);
  const copy = useVfsStore((s) => s.copy);
  const getByPath = useVfsStore((s) => s.getByPath);

  const [meta, setMeta] = useState<ExplorerMetadata | null>(null);
  const [height, setHeight] = useState(240);
  const [syncPath, setSyncPath] = useState(true);
  const [sessions, setSessions] = useState<TermSession[]>(() => [
    createSession('PowerShell', explorerPath),
  ]);
  const [activeId, setActiveId] = useState<string>(() => sessions[0]?.id ?? '');
  const [splitId, setSplitId] = useState<string | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    filesApi.getExplorerMetadata().then(setMeta);
  }, []);

  // Sync terminal cwd when explorer path changes
  useEffect(() => {
    if (!syncPath) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeId ? { ...s, cwd: explorerPath } : s)),
    );
  }, [explorerPath, syncPath, activeId]);

  const execute = (sessionId: string, rawCmd: string) => {
    const cmd = rawCmd.trim();
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const echo = mkLine(`${promptFor(s.shell, s.cwd, meta?.defaultUsername ?? 'user')}${rawCmd}`, 'muted');
        if (!cmd) return { ...s, lines: [...s.lines, echo] };

        // Pending delete confirmation
        if (s.pendingDel) {
          const target = getByPath(s.pendingDel);
          if (cmd.toLowerCase() === 'y' || cmd.toLowerCase() === 'yes') {
            if (target) deleteToRecycle([target.id]);
            return {
              ...s,
              pendingDel: undefined,
              lines: [...s.lines, echo, mkLine(`Moved "${s.pendingDel}" to Recycle Bin.`, 'good')],
            };
          }
          return {
            ...s,
            pendingDel: undefined,
            lines: [...s.lines, echo, mkLine('Delete cancelled.', 'muted')],
          };
        }

        const nextHistory = [cmd, ...s.history.filter((h) => h !== cmd)].slice(0, 40);
        const parts = cmd.split(/\s+/);
        const verb = parts[0].toLowerCase();
        const rest = cmd.slice(parts[0].length).trim();

        const append = (lines: TermLine[], nextCwd = s.cwd, pendingDel?: string): TermSession => ({
          ...s,
          cwd: nextCwd,
          history: nextHistory,
          histIdx: -1,
          pendingDel,
          lines: [...s.lines, echo, ...lines].slice(-180),
        });

        if (verb === 'clear' || verb === 'cls') {
          return { ...s, history: nextHistory, histIdx: -1, lines: [] };
        }
        if (verb === 'help') {
          return append([
            mkLine('Available commands: dir, ls, pwd, cd <path>, mkdir <name>, echo <text> [> file], cat/type <file>, del/rm <file>, copy <src> <dst>, git status, node -v, npm -v, python --version, clear/cls', 'muted'),
          ]);
        }
        if (verb === 'pwd') {
          return append([mkLine(s.cwd)]);
        }
        if (verb === 'dir' || verb === 'ls') {
          const items = listChildren(s.cwd, true);
          if (items.length === 0) return append([mkLine('(empty directory)', 'muted')]);
          const lines = items.slice(0, 24).map((n) =>
            mkLine(
              `${n.kind === 'folder' ? '<DIR>   ' : formatBytes(n.size, 0).padEnd(8)} ${n.modified.slice(0, 10)}  ${n.name}`,
              n.kind === 'folder' ? 'good' : 'default',
            ),
          );
          if (items.length > 24) lines.push(mkLine(`… and ${items.length - 24} more items`, 'muted'));
          return append(lines);
        }
        if (verb === 'cd') {
          if (!rest || rest === '.') return append([]);
          let target = rest === '..' ? parentOfPath(s.cwd) : rest.includes(':') || rest.startsWith('\\\\') ? rest : joinWinPath(s.cwd, rest);
          if (target === 'C:' && meta) target = meta.defaultUserRoot;
          if (syncPath) onNavigateExplorer(target);
          return append([mkLine(`Changed directory to ${target}`, 'muted')], target);
        }
        if (verb === 'mkdir' || verb === 'md') {
          if (!rest) return append([mkLine('Usage: mkdir <name>', 'warn')]);
          createFolder(s.cwd, rest.replace(/^["']|["']$/g, ''));
          return append([mkLine(`Created folder "${rest}"`, 'good')]);
        }
        if (verb === 'echo') {
          const redir = rest.match(/^(.*?)\s*>\s*(.+)$/);
          if (redir) {
            const text = redir[1].replace(/^["']|["']$/g, '');
            const file = redir[2].trim().replace(/^["']|["']$/g, '');
            createFile(s.cwd, file, text);
            return append([mkLine(`Wrote ${text.length} bytes to ${file}`, 'good')]);
          }
          return append([mkLine(rest)]);
        }
        if (verb === 'cat' || verb === 'type') {
          const targetPath = rest.includes(':') ? rest : joinWinPath(s.cwd, rest);
          const node = getByPath(targetPath);
          if (!node) return append([mkLine(`File not found: ${rest}`, 'crit')]);
          return append([mkLine(node.content ?? `// Mock content of ${node.name} (${formatBytes(node.size)})`)]);
        }
        if (verb === 'del' || verb === 'rm') {
          if (!rest) return append([mkLine('Usage: del <filename>', 'warn')]);
          const targetPath = rest.includes(':') ? rest : joinWinPath(s.cwd, rest);
          const node = getByPath(targetPath);
          if (!node) return append([mkLine(`Not found: ${rest}`, 'crit')]);
          return append([mkLine(`Move "${node.name}" to Recycle Bin? Type y/n:`, 'warn')], s.cwd, node.path);
        }
        if (verb === 'copy' || verb === 'cp') {
          const [srcArg, dstArg] = rest.split(/\s+/);
          if (!srcArg || !dstArg) return append([mkLine('Usage: copy <file> <destFolder>', 'warn')]);
          const srcNode = getByPath(srcArg.includes(':') ? srcArg : joinWinPath(s.cwd, srcArg));
          if (!srcNode) return append([mkLine(`Source not found: ${srcArg}`, 'crit')]);
          const dstPath = dstArg.includes(':') ? dstArg : joinWinPath(s.cwd, dstArg);
          copy([srcNode.id], dstPath, 'keep_both');
          return append([mkLine(`Copied ${srcNode.name} → ${dstPath}`, 'good')]);
        }
        if (cmd.toLowerCase() === 'git status') {
          return append([
            mkLine('On branch main', 'good'),
            mkLine('Your branch is up to date with \'origin/main\'.', 'muted'),
            mkLine('nothing to commit, working tree clean'),
          ]);
        }
        if (cmd.toLowerCase() === 'node -v') return append([mkLine(meta?.shellVersions.node ?? '—')]);
        if (cmd.toLowerCase() === 'npm -v') return append([mkLine(meta?.shellVersions.npm ?? '—')]);
        if (cmd.toLowerCase() === 'python --version') return append([mkLine(meta?.shellVersions.python ?? '—')]);
        if (verb.startsWith('./') || verb.endsWith('.ps1') || verb.endsWith('.bat') || verb.endsWith('.js') || verb.endsWith('.py')) {
          return append([
            mkLine(`[mock] Running ${cmd}…`, 'muted'),
            mkLine(`Completed in 0.42s with exit code 0.`, 'good'),
          ]);
        }
        return append([mkLine(`'${verb}' is not recognized. Type "help" for available commands.`, 'warn')]);
      }),
    );

    setTimeout(() => {
      const el = scrollRefs.current[sessionId];
      if (el) el.scrollTop = el.scrollHeight;
    }, 20);
  };

  // Run triggered script from Explorer context menu
  useEffect(() => {
    if (!runCommandTrigger || !activeId) return;
    execute(activeId, runCommandTrigger.command);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runCommandTrigger?.seq]);

  if (!open) return null;

  const addTab = (shell: ShellType) => {
    const next = createSession(shell, explorerPath, meta?.shellVersions);
    setSessions((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const closeTab = (id: string) => {
    if (sessions.length === 1) {
      onClose();
      return;
    }
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    if (activeId === id) setActiveId(next[0].id);
    if (splitId === id) setSplitId(null);
  };

  const toggleSplit = () => {
    if (splitId) {
      setSplitId(null);
      return;
    }
    const other = sessions.find((s) => s.id !== activeId);
    if (other) setSplitId(other.id);
    else {
      const next = createSession('CMD', explorerPath, meta?.shellVersions);
      setSessions((prev) => [...prev, next]);
      setSplitId(next.id);
    }
  };

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = height;
    const onMove = (ev: MouseEvent) => {
      setHeight(Math.max(140, Math.min(480, startH + (startY - ev.clientY))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderSession = (s: TermSession) => {
    const val = inputs[s.id] ?? '';
    return (
      <div key={s.id} className="flex flex-col h-full min-w-0 bg-[var(--bg-surface-subtle)] border-r last:border-r-0 border-[var(--border-hairline)]">
        <div
          ref={(el) => { scrollRefs.current[s.id] = el; }}
          className="flex-1 overflow-y-auto p-3 font-mono text-[11.5px] leading-5 space-y-0.5"
        >
          {s.lines.map((l) => (
            <div
              key={l.id}
              className={
                l.tone === 'muted'
                  ? 'text-[var(--text-tertiary)]'
                  : l.tone === 'good'
                    ? 'text-[var(--status-good)]'
                    : l.tone === 'warn'
                      ? 'text-[var(--status-warn)]'
                      : l.tone === 'crit'
                        ? 'text-[var(--status-crit)]'
                        : 'text-[var(--text-primary)]'
              }
            >
              {l.text}
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            execute(s.id, val);
            setInputs((prev) => ({ ...prev, [s.id]: '' }));
          }}
          className="flex items-center px-3 py-1.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[11.5px]"
        >
          <span className="text-[var(--text-tertiary)] shrink-0 mr-1.5 select-none">{promptFor(s.shell, s.cwd, meta?.defaultUsername ?? 'user')}</span>
          <input
            value={val}
            onChange={(e) => setInputs((prev) => ({ ...prev, [s.id]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && s.history.length > 0) {
                e.preventDefault();
                const nextIdx = Math.min(s.history.length - 1, s.histIdx + 1);
                setSessions((prev) => prev.map((x) => (x.id === s.id ? { ...x, histIdx: nextIdx } : x)));
                setInputs((prev) => ({ ...prev, [s.id]: s.history[nextIdx] }));
              } else if (e.key === 'ArrowDown' && s.history.length > 0) {
                e.preventDefault();
                const nextIdx = Math.max(-1, s.histIdx - 1);
                setSessions((prev) => prev.map((x) => (x.id === s.id ? { ...x, histIdx: nextIdx } : x)));
                setInputs((prev) => ({ ...prev, [s.id]: nextIdx === -1 ? '' : s.history[nextIdx] }));
              }
            }}
            placeholder="Type a command…"
            className="flex-1 bg-transparent outline-none text-[var(--text-primary)]"
          />
        </form>
      </div>
    );
  };

  const primary = sessions.find((s) => s.id === activeId) ?? sessions[0];
  const secondary = splitId ? sessions.find((s) => s.id === splitId) : null;

  return (
    <div
      className="border-t border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col shrink-0"
      style={{ height }}
    >
      {/* Drag resize handle */}
      <div
        onMouseDown={startResize}
        className="h-1.5 cursor-ns-resize hover:bg-[var(--accent-primary)]/30 transition-colors"
        title="Drag to resize terminal"
      />
      {/* Header / tabs */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-1 overflow-x-auto">
          <Terminal size={13} className="text-[var(--text-tertiary)] mr-1 shrink-0" />
          {sessions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-[6px] cursor-pointer transition-colors ${
                s.id === activeId
                  ? 'bg-[var(--bg-surface-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              <span>{s.shell}</span>
              <X
                size={11}
                className="opacity-60 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(s.id);
                }}
              />
            </button>
          ))}
          <div className="inline-flex items-center gap-0.5 ml-1 pl-1 border-l border-[var(--border-hairline)]">
            {(['PowerShell', 'CMD', 'WSL'] as const).map((sh) => (
              <button
                key={sh}
                type="button"
                onClick={() => addTab(sh)}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] rounded-[5px] cursor-pointer"
                title={`New ${sh} tab`}
              >
                <Plus size={10} /> {sh}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSyncPath((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-mono rounded-[6px] border cursor-pointer ${
              syncPath
                ? 'border-[var(--border-strong)] bg-[var(--bg-surface-active)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] text-[var(--text-tertiary)]'
            }`}
            title="Keep terminal directory synced with Explorer"
          >
            <Link2 size={11} /> Sync
          </button>
          <button
            type="button"
            onClick={toggleSplit}
            className="p-1 rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            title="Split terminal"
          >
            <Columns size={13} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            title="Close terminal (Ctrl+`)"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className={`flex-1 min-h-0 grid ${secondary ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {primary && renderSession(primary)}
        {secondary && renderSession(secondary)}
      </div>
    </div>
  );
}
