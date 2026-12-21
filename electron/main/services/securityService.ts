import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { app } from 'electron';
import si from 'systeminformation';
import { runPowerShell, runPowerShellJson } from '../utils/execSafe';
import { store } from './storeService';

export const securityService = {
  async getStartupAudit() {
    if (process.platform !== 'win32') return [];
    const script = `
$items = @()
foreach ($hive in @('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run')) {
  if (Test-Path $hive) {
    $props = Get-ItemProperty -Path $hive
    foreach ($p in $props.PSObject.Properties) {
      if ($p.Name -notlike 'PS*') {
        $raw = ([string]$p.Value).Trim()
        $exe = if ($raw.StartsWith('"')) { $raw.Split('"')[1] } else { $raw.Split(' ')[0] }
        $sig = 'Unknown'
        if (Test-Path $exe) {
          $sig = (Get-AuthenticodeSignature -FilePath $exe).Status.ToString()
        }
        $items += [PSCustomObject]@{ id = "$hive::$($p.Name)"; name = $p.Name; path = $raw; signature = $sig; enabled = $true; impact = 'Not measured'; type = 'Registry' }
      }
    }
  }
}
$items | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson<unknown>(script, [], 15000);
    return Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  },

  async getPermissions() {
    if (process.platform !== 'win32') return [];
    const script = `
$caps = @('webcam','microphone','location')
$out = @{}
foreach ($cap in $caps) {
  $base = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\$cap\\NonPackaged"
  if (Test-Path $base) {
    Get-ChildItem $base -ErrorAction SilentlyContinue | ForEach-Object {
      $name = $_.PSChildName -replace '#','\\'
      if (-not $out.ContainsKey($name)) { $out[$name] = @{ app = (Split-Path $name -Leaf); path = $name; camera = $null; microphone = $null; location = $null } }
      $val = (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).LastUsedTimeStop
      if ($val -and $val -gt 0) {
        $dt = [DateTime]::FromFileTime($val).ToString('yyyy-MM-dd HH:mm')
        if ($cap -eq 'webcam') { $out[$name].camera = $dt }
        elseif ($cap -eq 'microphone') { $out[$name].microphone = $dt }
        else { $out[$name].location = $dt }
      }
    }
  }
}
$out.Values | Select-Object -First 60 | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson<unknown>(script, [], 10000);
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((it: unknown, i: number) => ({ id: `perm-${i}`, ...(it as object) }));
  },

  async getUsbDevices() {
    const list = await si.usb().catch(() => []);
    return list.map((d, i) => ({
      id: `usb-${d.id ?? i}`,
      name: d.name || d.type || 'USB Device',
      vendor: d.vendor || '',
      serial: String(d.deviceId ?? ''),
      removable: Boolean(d.removable),
      path: d.name || '',
    }));
  },

  async ejectUsb(devicePath: string) {
    if (process.platform !== 'win32') return { ok: false, error: 'USB safe eject is only supported on Windows.' };
    const safe = devicePath.replace(/'/g, "''");
    const res = await runPowerShell(
      `$d = New-Object -ComObject Shell.Application; $d.Namespace(17).ParseName('${safe}').InvokeVerb('Eject')`,
      8000,
    );
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },

  getVaults() {
    return store.get('vaults') ?? [];
  },

  async createVault(name: string, folderPath: string, password: string) {
    if (!name.trim() || !password) throw new Error('Vault name and password are required.');
    const id = `vault-${Date.now()}`;
    const vaultDir = path.join(app.getPath('userData'), 'vaults');
    await fsp.mkdir(vaultDir, { recursive: true });
    const encryptedPath = path.join(vaultDir, `${id}.dpv`);

    // Encrypt manifest metadata using AES-256-GCM with scrypt-derived key
    const salt = crypto.randomBytes(16);
    const key = crypto.scryptSync(password, salt, 32);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const payload = JSON.stringify({ name, folderPath, createdAt: new Date().toISOString() });
    const enc = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    await fsp.writeFile(encryptedPath, Buffer.concat([salt, iv, tag, enc]));

    const entry = {
      id,
      name,
      folderPath,
      encryptedPath,
      locked: true,
      createdAt: new Date().toISOString(),
    };
    store.set('vaults', [entry, ...(store.get('vaults') ?? [])]);
    return entry;
  },

  async toggleVaultLock(id: string, password: string) {
    const vaults = store.get('vaults') ?? [];
    const vault = vaults.find((v) => v.id === id);
    if (!vault) throw new Error('Vault not found.');
    const buf = await fsp.readFile(vault.encryptedPath);
    const salt = buf.subarray(0, 16);
    const iv = buf.subarray(16, 28);
    const tag = buf.subarray(28, 44);
    const enc = buf.subarray(44);
    const key = crypto.scryptSync(password, salt, 32);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    Buffer.concat([decipher.update(enc), decipher.final()]);

    vault.locked = !vault.locked;
    store.set('vaults', vaults);
    return vault.locked;
  },

  async checkIntegrity(filePath: string, algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-512', expectedHash?: string) {
    const st = await fsp.stat(filePath);
    const nodeAlgo = algo.toLowerCase().replace('-', '');
    const actualHash = await new Promise<string>((resolve, reject) => {
      const hash = crypto.createHash(nodeAlgo);
      const stream = fs.createReadStream(filePath);
      stream.on('data', (c) => hash.update(c));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
    const cleanExpected = expectedHash?.trim().toLowerCase() || undefined;
    const match = cleanExpected ? actualHash.toLowerCase() === cleanExpected : null;
    const rec = {
      id: `int-${Date.now()}`,
      fileName: path.basename(filePath),
      filePath,
      sizeBytes: st.size,
      algorithm: algo,
      hash: actualHash,
      expectedHash: cleanExpected,
      match,
      checkedAt: new Date().toISOString(),
    };
    const hist = (store.get('integrityHistory') as unknown[] | undefined) ?? [];
    store.set('integrityHistory', [rec, ...hist].slice(0, 100));
    return rec;
  },

  getIntegrityHistory: () => store.get('integrityHistory') ?? [],
};
