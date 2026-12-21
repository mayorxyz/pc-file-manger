import si from 'systeminformation';
import { execFileSafe, runPowerShell, runPowerShellJson } from '../utils/execSafe';
import { store } from './storeService';

export const processService = {
  async getProcesses() {
    const data = await si.processes().catch(() => null);
    if (!data) return [];
    return data.list
      .sort((a, b) => b.cpu - a.cpu || b.memRss - a.memRss)
      .slice(0, 300)
      .map((p) => {
        const nameLower = (p.name || '').toLowerCase();
        const isSys = ['system', 'root', 'nt authority'].some((u) => (p.user || '').toLowerCase().includes(u));
        const group: 'Apps' | 'Background' | 'Windows' =
          isSys || ['svchost', 'explorer', 'csrss', 'winlogon', 'lsass', 'dwm'].some((s) => nameLower.includes(s))
            ? 'Windows'
            : p.parentPid && p.parentPid > 1
              ? 'Background'
              : 'Apps';

        return {
          pid: p.pid,
          name: p.name || `PID ${p.pid}`,
          group,
          publisher: '',
          path: p.path || '',
          commandLine: p.command || p.name || '',
          user: p.user || '',
          status: p.state === 'sleeping' || p.state === 'running' ? 'Running' : 'Suspended',
          cpu: Number((p.cpu || 0).toFixed(1)),
          memoryMB: Math.round((p.memRss || 0) / 1024),
          diskMBs: 0,
          netMbps: 0,
          gpu: 0,
          powerUsage: p.cpu > 15 ? 'High' : p.cpu > 5 ? 'Moderate' : p.cpu > 1 ? 'Low' : 'Very low',
          threads: 0,
          handles: 0,
          uptime: p.started || '',
        };
      });
  },

  async killProcess(pid: number): Promise<{ ok: boolean; error?: string; needsAdmin?: boolean }> {
    if (!Number.isInteger(pid) || pid <= 4) {
      return { ok: false, error: 'Refused to terminate protected system PID.' };
    }
    if (process.platform === 'win32') {
      const res = await execFileSafe('taskkill', ['/PID', String(pid), '/T', '/F'], 6000);
      if (!res.ok) return { ok: false, error: res.stderr, needsAdmin: res.needsAdmin };
      return { ok: true };
    }
    try {
      process.kill(pid, 'SIGTERM');
      return { ok: true };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return { ok: false, error: msg, needsAdmin: /eperm/i.test(msg) };
    }
  },

  async getHardwareSpecs() {
    const [cpu, mem, memLayout, diskLayout, netIfaces, graphics, battery, time, procs] =
      await Promise.all([
        si.cpu().catch(() => null),
        si.mem().catch(() => null),
        si.memLayout().catch(() => []),
        si.diskLayout().catch(() => []),
        si.networkInterfaces().catch(() => []),
        si.graphics().catch(() => null),
        si.battery().catch(() => null),
        si.time().catch(() => ({ uptime: 0 })),
        si.processes().catch(() => null),
      ]);
    const list = Array.isArray(netIfaces) ? netIfaces : [netIfaces];
    const activeNet = list.find((n) => n && !n.internal && n.ip4) ?? list[0];
    const gpu = graphics?.controllers?.[0];
    const disk = diskLayout[0];
    const sec = Math.max(0, Math.floor(time?.uptime ?? 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const populatedSlots = memLayout.filter((sl) => sl.size > 0).length;

    return {
      cpuCores: cpu?.physicalCores ?? 0,
      cpuThreads: cpu?.cores ?? 0,
      cpuBaseGHz: cpu?.speed ?? 0,
      cpuProcesses: procs?.all ?? procs?.list?.length ?? 0,
      cpuThreadsCount: procs?.running ?? 0,
      cpuHandles: 0,
      cpuUptime: `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
      cpuCacheSummary: cpu?.cache
        ? `${Math.round((cpu.cache.l1d || 0) / 1024)} KB / ${Math.round((cpu.cache.l2 || 0) / 1024)} KB / ${Math.round((cpu.cache.l3 || 0) / 1024 ** 2)} MB`
        : 'Unavailable',
      ramCachedGB: mem ? Number(((mem.buffcache || 0) / 1024 ** 3).toFixed(1)) : 0,
      ramCommittedGB: mem ? Number(((mem.used || 0) / 1024 ** 3).toFixed(1)) : 0,
      ramCommitLimitGB: mem ? Number(((mem.total + mem.swaptotal) / 1024 ** 3).toFixed(1)) : 0,
      ramSpeedMTs: memLayout[0]?.clockSpeed ?? 0,
      ramSlotsUsed: memLayout.length > 0 ? `${populatedSlots} of ${memLayout.length}` : 'Unavailable',
      diskModel: disk ? `${Math.round(disk.size / 1024 ** 3)} GB ${disk.name || disk.type}` : 'Unavailable',
      diskTypeLabel: disk?.interfaceType || disk?.type || 'Unavailable',
      diskLatencyMs: 0,
      netAdapter: activeNet?.ifaceName || activeNet?.iface || 'Unavailable',
      netSsid: activeNet?.type === 'wireless' ? activeNet.iface : 'Wired / N/A',
      netLinkSpeed: activeNet?.speed ? `${activeNet.speed} Mbps` : 'Unavailable',
      netIpv4: activeNet?.ip4 || 'Unavailable',
      gpuName: gpu?.model || 'Unavailable',
      gpuSharedUsedGB: 0,
      gpuSharedTotalGB: gpu?.vram ? Number((gpu.vram / 1024).toFixed(1)) : 0,
      gpuDriverDate: gpu?.driverVersion || 'Unavailable',
      batteryEta: battery?.timeRemaining ? `${Math.floor(battery.timeRemaining / 60)}h ${battery.timeRemaining % 60}m` : 'N/A',
      batteryCycles: battery?.cycleCount ?? 0,
      lastBiosBootSec: 0,
    };
  },

  async getAppHistory() {
    const procs = await si.processes().catch(() => null);
    if (!procs) return [];
    const byName = new Map<string, { name: string; cpuPct: number; memMB: number }>();
    for (const p of procs.list) {
      const k = p.name || 'unknown';
      const cur = byName.get(k) ?? { name: k, cpuPct: 0, memMB: 0 };
      cur.cpuPct += p.cpu || 0;
      cur.memMB += (p.memRss || 0) / 1024;
      byName.set(k, cur);
    }
    return [...byName.values()]
      .sort((a, b) => b.memMB - a.memMB)
      .slice(0, 30)
      .map((r, i) => ({
        id: `ah-${i}`,
        name: r.name,
        publisher: '',
        cpuTimeMin: Number((r.cpuPct * 0.5).toFixed(1)),
        networkMB: 0,
        meteredMB: 0,
        tileUpdates: 0,
        downloadsMB: 0,
      }));
  },

  async getScreenTime() {
    const rows = store.get('screenTime') ?? [];
    const days = rows.slice(-7).map((r) => {
      const d = new Date(r.date);
      const minutes = Object.values(r.appMinutes).reduce((a, b) => a + b, 0);
      return {
        day: d.toLocaleDateString([], { weekday: 'short' }),
        date: r.date,
        minutes,
      };
    });
    const totals = new Map<string, number>();
    for (const r of rows.slice(-7)) {
      for (const [app, min] of Object.entries(r.appMinutes)) {
        totals.set(app, (totals.get(app) ?? 0) + min);
      }
    }
    const apps = [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, minutes], i) => ({ id: `st-${i}`, name, publisher: '', minutes }));
    return { days, apps };
  },

  async getStartup() {
    if (process.platform !== 'win32') return [];
    const script = `
$items = @()
foreach ($hive in @('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run')) {
  if (Test-Path $hive) {
    $props = Get-ItemProperty -Path $hive
    foreach ($p in $props.PSObject.Properties) {
      if ($p.Name -notlike 'PS*') {
        $items += [PSCustomObject]@{ id = "$hive::$($p.Name)"; name = $p.Name; path = [string]$p.Value; enabled = $true; type = 'Registry'; hive = $hive }
      }
    }
  }
}
$items | ConvertTo-Json -Compress
`;
    const res = await runPowerShellJson<unknown>(script, []);
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.map((item: unknown) => {
      const r = item as Record<string, unknown>;
      return {
        id: String(r.id ?? ''),
        name: String(r.name ?? ''),
        publisher: '',
        path: String(r.path ?? ''),
        enabled: Boolean(r.enabled ?? true),
        impact: 'Not measured',
        bootTimeMs: 0,
        type: 'Registry',
        signature: 'Unknown',
      };
    });
  },

  async toggleStartup(id: string, enabled: boolean) {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Startup items are managed on Windows only.' };
    }
    if (!enabled) {
      const [hive, name] = id.split('::');
      if (!hive || !name) return { ok: false, error: 'Invalid startup entry id.' };
      const safeName = name.replace(/'/g, "''");
      const res = await runPowerShell(`Remove-ItemProperty -Path '${hive}' -Name '${safeName}' -ErrorAction Stop`, 6000);
      return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
    }
    return { ok: false, error: 'Re-enabling deleted registry Run values requires restoring from backup.' };
  },

  async getUsers() {
    if (process.platform !== 'win32') return [];
    const res = await execFileSafe('quser', [], 5000);
    if (!res.ok) return [];
    const lines = res.stdout.split(/\r?\n/).slice(1).filter(Boolean);
    return lines.map((line, i) => {
      const parts = line.trim().replace(/^>/, '').split(/\s+/);
      return {
        id: `u-${i}`,
        username: parts[0] || 'unknown',
        sessionId: Number(parts[2]) || Number(parts[1]) || i + 1,
        status: /active/i.test(line) ? 'Active' : 'Disconnected',
        cpu: 0,
        memoryMB: 0,
        diskMBs: 0,
        networkMbps: 0,
      };
    });
  },

  async disconnectUser(sessionId: number) {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Only supported on Windows.' };
    }
    const res = await execFileSafe('logoff', [String(sessionId)], 6000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },

  async getServices() {
    if (process.platform !== 'win32') return [];
    const res = await runPowerShellJson<unknown>(
      'Get-Service | Select-Object Name,DisplayName,@{n="Status";e={$_.Status.ToString()}},@{n="StartType";e={$_.StartType.ToString()}} | ConvertTo-Json -Compress',
      [],
      10000,
    );
    const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    return arr.slice(0, 200).map((s: unknown) => {
      const r = s as Record<string, unknown>;
      return {
        name: String(r.Name ?? ''),
        displayName: String(r.DisplayName ?? r.Name ?? ''),
        pid: null,
        description: '',
        status: r.Status === 'Running' ? 'Running' : 'Stopped',
        startupType:
          r.StartType === 'Automatic'
            ? 'Automatic'
            : r.StartType === 'Disabled'
              ? 'Disabled'
              : 'Manual',
        group: '',
        account: '',
        linkedProcess: '',
        dependencies: [],
        recoveryFirst: '',
      };
    });
  },

  async serviceAction(name: string, action: 'start' | 'stop' | 'restart') {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Service management is only available on Windows.' };
    }
    const safe = name.replace(/'/g, "''");
    const cmd =
      action === 'start'
        ? `Start-Service -Name '${safe}' -ErrorAction Stop`
        : action === 'stop'
          ? `Stop-Service -Name '${safe}' -ErrorAction Stop`
          : `Restart-Service -Name '${safe}' -ErrorAction Stop`;
    const res = await runPowerShell(cmd, 12000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },

  async setServiceStartup(name: string, startupType: 'Automatic' | 'Manual' | 'Disabled') {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Service management is only available on Windows.' };
    }
    const safe = name.replace(/'/g, "''");
    const res = await runPowerShell(`Set-Service -Name '${safe}' -StartupType ${startupType} -ErrorAction Stop`, 8000);
    return { ok: res.ok, error: res.stderr, needsAdmin: res.needsAdmin };
  },
};
