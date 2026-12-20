export function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx <= 0 || idx === name.length - 1) return '';
  return name.slice(idx + 1).toLowerCase();
}

export function joinWinPath(parent: string, name: string): string {
  const clean = parent.replace(/\\+$/, '');
  return `${clean}\\${name}`;
}

export function parentOfPath(p: string): string {
  const clean = p.replace(/\\+$/, '');
  const idx = clean.lastIndexOf('\\');
  if (idx <= 0) return clean;
  const candidate = clean.slice(0, idx);
  if (candidate.startsWith('\\\\') && !candidate.slice(2).includes('\\')) return clean;
  return candidate;
}
