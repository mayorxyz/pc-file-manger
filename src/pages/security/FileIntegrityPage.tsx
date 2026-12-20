import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Copy,
  Upload,
  RotateCw,
  Hash,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { Button, Card, EmptyState, Input, Pill, Select } from '../../components/ui';
import { DataTable } from '../../components/data';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { integrityApi } from '../../api/integrity';
import { useActionLogStore } from '../../store/actionLog';
import { toast } from '../../store/toasts';
import { formatBytes } from '../../lib/format';
import type { HashAlgorithm, IntegrityCheckRecord } from '../../types';

function HighlightedHash({ value, other }: { value: string; other: string }) {
  const maxLen = Math.max(value.length, other.length);
  const chars = value.split('');
  return (
    <code className="block font-mono text-[12px] leading-relaxed break-all tracking-tight text-[var(--text-primary)]">
      {chars.map((ch, idx) => {
        const diff = (other[idx] ?? '').toLowerCase() !== ch.toLowerCase();
        return (
          <span
            key={idx}
            className={
              diff
                ? 'rounded-[2px] bg-[var(--status-crit-bg)] text-[var(--status-crit)] font-semibold px-[1px]'
                : undefined
            }
          >
            {ch}
          </span>
        );
      })}
      {value.length < maxLen && (
        <span className="text-[var(--status-crit)] text-[11px] ml-1">
          (shorter by {maxLen - value.length})
        </span>
      )}
    </code>
  );
}

function fileNameFromPath(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] || path;
}

export function FileIntegrityPage() {
  const [searchParams] = useSearchParams();
  const addLogEntry = useActionLogStore((s) => s.addEntry);

  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<IntegrityCheckRecord[]>([]);
  const [sampleFiles, setSampleFiles] = useState<{ name: string; path: string; sizeBytes: number }[]>([]);

  const [filePath, setFilePath] = useState('');
  const [pickedFile, setPickedFile] = useState<{ name: string; sizeBytes: number } | null>(null);
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>('SHA-256');
  const [expectedHash, setExpectedHash] = useState('');

  const [checking, setChecking] = useState(false);
  const [checkProgress, setCheckProgress] = useState(0);
  const [result, setResult] = useState<IntegrityCheckRecord | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  const queryFile = searchParams.get('file');
  const queryPath = searchParams.get('path');
  const querySize = Number(searchParams.get('size') ?? 0);

  useEffect(() => {
    let active = true;
    Promise.all([integrityApi.getHistory(), integrityApi.getSampleFiles()]).then(
      ([hist, samples]) => {
        if (!active) return;
        setHistory(hist);
        setSampleFiles(samples);
        if (queryPath || queryFile) {
          setFilePath(queryPath || queryFile || '');
          setPickedFile({
            name: queryFile || fileNameFromPath(queryPath || ''),
            sizeBytes: Number.isFinite(querySize) && querySize > 0 ? querySize : 0,
          });
        } else if (samples[0]) {
          setFilePath(samples[0].path);
        }
        if (hist[0]) setResult(hist[0]);
        setLoading(false);
      },
    );
    return () => {
      active = false;
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [queryFile, queryPath, querySize]);

  const runCheck = (override?: {
    filePath: string;
    fileName?: string;
    sizeBytes?: number;
    algorithm: HashAlgorithm;
    expectedHash?: string;
  }) => {
    const targetPath = (override?.filePath ?? filePath).trim();
    if (!targetPath || checking) return;

    const matchedSample = sampleFiles.find((s) => s.path.toLowerCase() === targetPath.toLowerCase());
    const matchedHistory = history.find((h) => h.filePath.toLowerCase() === targetPath.toLowerCase());
    const fileName = override?.fileName ?? pickedFile?.name ?? matchedSample?.name ?? fileNameFromPath(targetPath);
    const sizeBytes = override?.sizeBytes ?? pickedFile?.sizeBytes ?? matchedSample?.sizeBytes ?? matchedHistory?.sizeBytes ?? 0;
    const algo = override?.algorithm ?? algorithm;
    const exp = override?.expectedHash ?? expectedHash;

    if (override) {
      setFilePath(override.filePath);
      setAlgorithm(override.algorithm);
      setExpectedHash(override.expectedHash ?? '');
      setPickedFile(override.fileName ? { name: override.fileName, sizeBytes } : null);
    }

    setChecking(true);
    setCheckProgress(10);
    if (timerRef.current !== null) window.clearInterval(timerRef.current);

    let progress = 10;
    timerRef.current = window.setInterval(() => {
      progress = Math.min(100, progress + 22 + Math.round(Math.random() * 14));
      setCheckProgress(progress);
      if (progress >= 100) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        integrityApi
          .checkFile({
            fileName,
            filePath: targetPath,
            sizeBytes,
            algorithm: algo,
            expectedHash: exp,
          })
          .then((record) => {
            setChecking(false);
            setResult(record);
            setHistory((prev) => [record, ...prev]);

            const verdictMsg =
              record.verdict === 'Match'
                ? 'Match - this file is genuine.'
                : record.verdict === 'Mismatch'
                  ? 'Mismatch - do not trust this file.'
                  : `${record.algorithm} hash calculated.`;

            if (record.verdict === 'Mismatch') {
              toast.danger('File hash mismatch', `${record.fileName} did not match the expected hash.`);
            } else {
              toast.success('Check complete', verdictMsg);
            }

            addLogEntry({
              operation: 'Integrity check',
              source: `${record.fileName} (${record.algorithm})`,
              destination: record.verdict,
              sizeBytes: record.sizeBytes,
              status: 'Completed',
              undoable: false,
            });
          });
      }
    }, 150);
  };

  const handleCopy = (value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    toast.success('Hash copied to clipboard');
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPickedFile({ name: file.name, sizeBytes: file.size });
    setFilePath(file.name);
    toast.show('File selected', file.name);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Security"
        title="File integrity"
        subtitle="Check that a downloaded file is genuine and was not changed."
      />

      <PageStateBoundary loading={loading}>
        <div className="space-y-5">
          {/* Card 1: Check a file */}
          <Card className="space-y-4">
            <div>
              <div className="text-[14px] font-semibold">Check a file</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Pick a file or enter its path, then optionally paste the expected hash from the download page.
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-9 flex flex-col sm:flex-row gap-2">
                <Input
                  value={filePath}
                  onChange={(e) => {
                    setFilePath(e.target.value);
                    setPickedFile(null);
                  }}
                  placeholder="Choose a file or enter a path…"
                  mono
                  className="flex-1"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFilePick}
                />
                <Button
                  variant="secondary"
                  iconLeft={<Upload size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>
              </div>
              <div className="md:col-span-3">
                <Select
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value as HashAlgorithm)}
                  aria-label="Hash algorithm"
                  className="w-full"
                >
                  <option value="SHA-256">SHA-256</option>
                  <option value="SHA-1">SHA-1</option>
                  <option value="MD5">MD5</option>
                </Select>
              </div>
            </div>

            {sampleFiles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>Quick picks:</span>
                {sampleFiles.map((s) => (
                  <button
                    key={s.path}
                    type="button"
                    onClick={() => {
                      setFilePath(s.path);
                      setPickedFile({ name: s.name, sizeBytes: s.sizeBytes });
                    }}
                    className="px-2 py-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[12px] text-[var(--text-secondary)]">
                Expected hash <span className="text-[var(--text-tertiary)]">(optional)</span>
              </label>
              <Input
                value={expectedHash}
                onChange={(e) => setExpectedHash(e.target.value)}
                placeholder="Paste the hash from the website to compare…"
                mono
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[var(--text-tertiary)]">
                Checks are simulated locally — files are never uploaded.
              </span>
              <Button
                variant="primary"
                iconLeft={<Hash size={14} />}
                disabled={!filePath.trim() || checking}
                onClick={() => runCheck()}
              >
                {checking ? 'Checking…' : 'Check file'}
              </Button>
            </div>

            {checking && (
              <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--text-secondary)]">
                    Calculating {algorithm} hash…
                  </span>
                  <span className="tabular-nums text-[var(--text-primary)] font-medium">
                    {checkProgress}%
                  </span>
                </div>
                <SegmentedProgress value={checkProgress} segments={36} tone="default" active />
              </div>
            )}
          </Card>

          {/* Result card */}
          {result && (
            <Card
              className="space-y-4"
              style={
                result.verdict === 'Match'
                  ? { borderColor: 'var(--status-good-border)', backgroundColor: 'var(--status-good-bg)' }
                  : result.verdict === 'Mismatch'
                    ? { borderColor: 'var(--status-crit-border)', backgroundColor: 'var(--status-crit-bg)' }
                    : undefined
              }
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {result.verdict === 'Match' ? (
                    <CheckCircle2 size={22} className="text-[var(--status-good)] shrink-0 mt-0.5" />
                  ) : result.verdict === 'Mismatch' ? (
                    <XCircle size={22} className="text-[var(--status-crit)] shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck size={22} className="text-[var(--text-secondary)] shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div
                      className={`text-[17px] font-semibold tracking-[-0.02em] ${
                        result.verdict === 'Match'
                          ? 'text-[var(--status-good)]'
                          : result.verdict === 'Mismatch'
                            ? 'text-[var(--status-crit)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {result.verdict === 'Match'
                        ? 'Match - this file is genuine'
                        : result.verdict === 'Mismatch'
                          ? 'Mismatch - do not trust this file'
                          : 'Hash calculated'}
                    </div>
                    <div className="text-[12.5px] text-[var(--text-secondary)]">
                      {result.fileName}
                      {result.sizeBytes > 0 ? ` · ${formatBytes(result.sizeBytes)}` : ''} · {result.algorithm}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  iconLeft={<Copy size={13} />}
                  onClick={() => handleCopy(result.calculatedHash)}
                >
                  Copy hash
                </Button>
              </div>

              {result.verdict === 'Mismatch' && result.expectedHash ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-1.5">
                    <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                      Calculated hash
                    </div>
                    <HighlightedHash value={result.calculatedHash} other={result.expectedHash} />
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-1.5">
                    <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                      Expected hash
                    </div>
                    <HighlightedHash value={result.expectedHash} other={result.calculatedHash} />
                  </div>
                </div>
              ) : (
                <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-1">
                  <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                    Calculated hash
                  </div>
                  <code className="block font-mono text-[12px] break-all text-[var(--text-primary)]">
                    {result.calculatedHash}
                  </code>
                </div>
              )}
            </Card>
          )}

          {/* History card */}
          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
              <div className="text-[14px] font-semibold">Recent checks</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Previous verification results. Click Check again to re-run a file.
              </div>
            </div>

            {history.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No checks yet"
                  description="Run your first file check above to see it saved here."
                />
              </div>
            ) : (
              <DataTable
                rows={history}
                getRowId={(r) => r.id}
                columns={[
                  {
                    id: 'file',
                    header: 'File',
                    cell: (r) => (
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                          {r.fileName}
                        </div>
                        <div className="text-[11px] text-[var(--text-tertiary)] truncate">
                          {r.sizeBytes > 0 ? formatBytes(r.sizeBytes) : 'Unknown size'}
                        </div>
                      </div>
                    ),
                  },
                  {
                    id: 'algo',
                    header: 'Algorithm',
                    cell: (r) => <span className="font-mono text-[12px] text-[var(--text-secondary)]">{r.algorithm}</span>,
                  },
                  {
                    id: 'result',
                    header: 'Result',
                    cell: (r) => (
                      <Pill
                        tone={
                          r.verdict === 'Match'
                            ? 'healthy'
                            : r.verdict === 'Mismatch'
                              ? 'critical'
                              : 'neutral'
                        }
                        hideDot
                      >
                        {r.verdict}
                      </Pill>
                    ),
                  },
                  {
                    id: 'time',
                    header: 'Checked',
                    cell: (r) => <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">{r.checkedAt}</span>,
                  },
                  {
                    id: 'action',
                    header: '',
                    align: 'right',
                    cell: (r) => (
                      <Button
                        size="sm"
                        variant="secondary"
                        iconLeft={<RotateCw size={12} />}
                        disabled={checking}
                        onClick={() =>
                          runCheck({
                            filePath: r.filePath,
                            fileName: r.fileName,
                            sizeBytes: r.sizeBytes,
                            algorithm: r.algorithm,
                            expectedHash: r.expectedHash,
                          })
                        }
                      >
                        Check again
                      </Button>
                    ),
                  },
                ]}
              />
            )}
          </Card>
        </div>
      </PageStateBoundary>
    </div>
  );
}
