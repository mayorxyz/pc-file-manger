import { execFileSafe, runPowerShell, runPowerShellJson } from '../utils/execSafe';

export const appsService = {
  async getInstalled() {
    if (process.platform !== 'win32') return [];
    const script = `
$paths = @(
  'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
)
Get-ItemProperty $paths -ErrorAction SilentlyContinue |
  Where-Object { $_.DisplayName } |
  Sort-Object DisplayName -Unique |
  Select-Object -First 250 DisplayName,DisplayVersion,Publisher,InstallDate,EstimatedSize,UninstallString |
  ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson<unknown>(script, [], 15000);
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((it: unknown, i: number) => {
      const r = it as Record<string, unknown>;
      return {
        id: String(r.DisplayName ?? `app-${i}`),
        name: String(r.DisplayName ?? ''),
        version: String(r.DisplayVersion ?? ''),
        publisher: String(r.Publisher ?? ''),
        installedAt: String(r.InstallDate ?? ''),
        sizeBytes: Number(r.EstimatedSize ?? 0) * 1024,
        hasUpdate: false,
        pinned: false,
      };
    });
  },

  async getUpdates() {
    if (process.platform !== 'win32') return [];
    const res = await execFileSafe('winget', ['upgrade', '--accept-source-agreements'], 15000);
    if (!res.ok) return [];
    return [];
  },

  async uninstall(id: string, name: string) {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Uninstalling applications is only available on Windows.' };
    }
    const target = name || id;
    const res = await execFileSafe('winget', ['uninstall', '--name', target, '--accept-source-agreements'], 30000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },

  async getDebloatList() {
    if (process.platform !== 'win32') return [];
    const res = await runPowerShellJson<unknown>(
      'Get-AppxPackage | Where-Object { -not $_.IsFramework -and $_.SignatureKind -eq "Store" } | Select-Object -First 120 Name,PackageFullName,Publisher | ConvertTo-Json -Compress',
      [],
      15000,
    );
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((it: unknown) => {
      const r = it as Record<string, unknown>;
      return {
        id: String(r.PackageFullName ?? r.Name ?? ''),
        name: String(r.Name ?? ''),
        packageFullName: String(r.PackageFullName ?? ''),
        publisher: String(r.Publisher ?? ''),
        safeToRemove: false,
      };
    });
  },

  async removeDebloat(packageNames: string[]) {
    if (process.platform !== 'win32') {
      return { removed: [], failed: packageNames, error: 'Appx removal is only available on Windows.' };
    }
    const removed: string[] = [];
    const failed: string[] = [];
    for (const pkg of packageNames) {
      const safe = pkg.replace(/'/g, "''");
      const res = await runPowerShell(`Get-AppxPackage -Name '${safe}' | Remove-AppxPackage -ErrorAction Stop`, 15000);
      if (res.ok) removed.push(pkg);
      else failed.push(pkg);
    }
    return { removed, failed };
  },
};
