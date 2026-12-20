import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Checkbox, Input, Pill, Select, Tabs, Toggle } from '../../components/ui';
import { DataTable, KeyValueList, UsageBar } from '../../components/data';
import { appsApi } from '../../api/apps';
import { formatBytes } from '../../lib/format';
import { toast } from '../../store/toasts';
import type { DebloatApp, InstalledApp } from '../../types';

export function AppsLandingPage() {
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [debloat, setDebloat] = useState<DebloatApp[]>([]);

  useEffect(() => {
    appsApi.getInstalled().then(setApps);
    appsApi.getDebloat().then(setDebloat);
  }, []);

  const totalBytes = apps.reduce((s, a) => s + a.sizeBytes, 0);
  const updatesPending = apps.filter((a) => a.hasUpdate).length;
  const updatesBlocked = apps.filter((a) => a.autoUpdateBlocked).length;
  const bgUpdaters = apps.filter((a) => a.hasUpdater && a.runsInBackground).length;
  const flaggedUpdaters = apps.filter((a) => a.hasUpdater && a.watchReblock && !a.autoUpdateBlocked).length;
  const debloatReady = debloat.filter((d) => !d.removed);
  const debloatBytes = debloatReady.reduce((s, d) => s + d.sizeBytes, 0);

  return (
    <SectionLanding
      groupId="apps"
      subtitle="Control installed applications, block persistent auto-updaters, and remove preinstalled bloat."
      stats={[
        { label: 'TRACKED APPS', value: String(apps.length), sublabel: `${formatBytes(totalBytes, 1)} total` },
        { label: 'UPDATES PENDING', value: String(updatesPending), delta: `${updatesBlocked} blocked`, deltaTone: 'neutral' },
        { label: 'BG UPDATERS', value: String(bgUpdaters), delta: `${flaggedUpdaters} flagged`, deltaTone: flaggedUpdaters > 0 ? 'bad' : 'good' },
        { label: 'DEBLOAT READY', value: String(debloatReady.length), sublabel: formatBytes(debloatBytes, 0) },
      ]}
    />
  );
}

export function AppsInstalledPage() {
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'large' | 'unused' | 'updater'>('all');

  useEffect(() => {
    appsApi.getInstalled().then(setApps);
  }, []);

  const rows = apps.filter((a) => {
    if (search.trim() && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'large') return a.sizeBytes > 2 * 1000 * 1000 * 1000;
    if (filter === 'unused') return a.unusedDays >= 90;
    if (filter === 'updater') return a.hasUpdater;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader kicker="APPS" title="Installed apps" subtitle="Per-app updater blockers, network caps, and cache cleanup." />
      <PageStateBoundary>
        <div className="space-y-4">
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search installed apps…" className="w-64" />
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: 'All' },
                { id: 'large', label: 'Large' },
                { id: 'unused', label: 'Unused 90d' },
                { id: 'updater', label: 'Has updater' },
              ].map((f) => (
                <Button key={f.id} size="sm" variant={filter === f.id ? 'primary' : 'secondary'} onClick={() => setFilter(f.id as typeof filter)}>
                  {f.label}
                </Button>
              ))}
            </div>
          </Card>
          <DataTable
            rows={rows}
            getRowId={(r) => r.id}
            columns={[
              {
                id: 'name',
                header: 'App',
                sortValue: (r) => r.name,
                cell: (r) => (
                  <div>
                    <Link to={`/apps/installed/${r.id}`} className="font-medium hover:underline">{r.name}</Link>
                    <div className="text-xs text-[var(--text-tertiary)]">{r.publisher} · v{r.version}</div>
                  </div>
                ),
              },
              { id: 'size', header: 'Size', align: 'right', sortValue: (r) => r.sizeBytes, cell: (r) => <span className="font-mono text-xs">{formatBytes(r.sizeBytes)}</span> },
              { id: 'last', header: 'Last used', cell: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.lastUsed}</span> },
              { id: 'upd', header: 'Update', cell: (r) => r.autoUpdateBlocked ? <Pill tone="idle">Blocked</Pill> : r.hasUpdate ? <Pill tone="warning">Available</Pill> : <Pill tone="healthy">Current</Pill> },
              { id: 'open', header: '', align: 'right', cell: (r) => <Link to={`/apps/installed/${r.id}`} className="text-xs font-medium hover:underline">Manage</Link> },
            ]}
          />
        </div>
      </PageStateBoundary>
    </div>
  );
}

export function AppDetailPage() {
  const { appId = 'brave' } = useParams();
  const [app, setApp] = useState<InstalledApp | null>(null);
  const [tab, setTab] = useState('updates');

  useEffect(() => {
    appsApi.getApp(appId).then(setApp);
  }, [appId]);

  if (!app) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`APP PROFILE · v${app.version}`}
        title={app.name}
        subtitle={app.installPath}
        tabs={
          <Tabs
            activeId={tab}
            onChange={setTab}
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'updates', label: 'Updates' },
              { id: 'network', label: 'Network' },
              { id: 'background', label: 'Background' },
              { id: 'storage', label: 'Storage' },
              { id: 'uninstall', label: 'Uninstall' },
            ]}
          />
        }
      />

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <div className="font-mono-label">KEY FACTS</div>
            <KeyValueList
              items={[
                { key: 'Publisher', value: app.publisher },
                { key: 'Version', value: app.version, mono: true },
                { key: 'Last used', value: app.lastUsed },
                { key: 'Data used today', value: `${app.dataUsedTodayMB} MB`, mono: true },
              ]}
            />
          </Card>
          <Card className="space-y-4">
            <div className="font-mono-label">SIZE BREAKDOWN ({formatBytes(app.sizeBytes)})</div>
            <UsageBar
              total={app.sizeBytes}
              formatValue={(v) => formatBytes(v, 0)}
              segments={[
                { label: 'Program', value: app.programBytes, color: 'var(--series-1)' },
                { label: 'Data', value: app.dataBytes, color: 'var(--series-2)' },
                { label: 'Cache', value: app.cacheBytes, color: 'var(--series-3)' },
              ]}
            />
          </Card>
        </div>
      )}

      {tab === 'updates' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-mono-label">AUTO-UPDATE CONTROL</div>
              <div className="text-[15px] font-semibold mt-1">Block auto-updates</div>
              <p className="text-xs text-[var(--text-secondary)]">
                Disables scheduled tasks, update services, registry policy, and updater firewall rule.
              </p>
            </div>
            <Toggle
              checked={app.autoUpdateBlocked}
              onChange={(v) => {
                setApp({
                  ...app,
                  autoUpdateBlocked: v,
                  updaterItems: app.updaterItems.map((i) => ({ ...i, applied: v })),
                });
                toast.success(v ? `Auto-updates blocked for ${app.name}` : `Auto-updates allowed for ${app.name}`);
              }}
              label="Block auto-updates"
            />
          </Card>

          <Card className="space-y-3">
            <div className="font-mono-label">ENFORCEMENT ITEMS</div>
            <div className="divide-y divide-[var(--border-hairline)]">
              {app.updaterItems.length === 0 ? (
                <p className="py-3 text-xs text-[var(--text-secondary)]">No background updater components detected.</p>
              ) : (
                app.updaterItems.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs text-[var(--text-primary)]">{u.label}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">{u.kind}</div>
                    </div>
                    <Pill tone={u.applied ? 'healthy' : 'warning'}>{u.applied ? 'Applied' : 'Not applied'}</Pill>
                  </div>
                ))
              )}
            </div>
            <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">Watch and re-block if it re-enables</div>
                <div className="text-xs text-[var(--text-secondary)]">Monitors scheduled tasks and restores block policy automatically.</div>
              </div>
              <Toggle
                checked={app.watchReblock}
                onChange={(v) => setApp({ ...app, watchReblock: v })}
                label="Watch and re-block"
              />
            </div>
          </Card>
          <Card className="space-y-3">
            <div className="font-mono-label">BLOCK HISTORY</div>
            {app.blockHistory.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No update enforcement events recorded yet.</p>
            ) : (
              <DataTable
                rows={app.blockHistory}
                getRowId={(r) => r.id}
                columns={[
                  { id: 'date', header: 'Date', cell: (r) => <span className="font-mono text-xs">{r.date}</span> },
                  { id: 'event', header: 'Event', cell: (r) => <span className="text-xs font-medium">{r.event}</span> },
                  { id: 'outcome', header: 'Outcome', align: 'right', cell: (r) => <Pill tone={r.outcome.toLowerCase().includes('block') ? 'healthy' : 'neutral'}>{r.outcome}</Pill> },
                ]}
              />
            )}
          </Card>
        </div>
      )}

      {tab === 'network' && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-label">DAILY DATA ALLOWANCE</span>
                <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">{app.dataUsedTodayMB} / {app.dailyCapMB} MB</span>
              </div>
              <UsageBar
                total={Math.max(app.dailyCapMB, app.dataUsedTodayMB, 1)}
                formatValue={(v) => `${Math.round(v)} MB`}
                segments={[
                  { label: 'Used today', value: app.dataUsedTodayMB, color: app.dataUsedTodayMB > app.dailyCapMB * 0.85 ? 'var(--status-warn)' : 'var(--series-1)' },
                  { label: 'Remaining', value: Math.max(app.dailyCapMB - app.dataUsedTodayMB, 0), color: 'var(--bg-surface-subtle)' },
                ]}
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
              <span className="text-sm font-medium">Allow internet access</span>
              <Toggle checked={app.allowInternet} onChange={(v) => setApp({ ...app, allowInternet: v })} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Block on metered connections</span>
              <Toggle checked={app.blockMetered} onChange={(v) => setApp({ ...app, blockMetered: v })} />
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <span className="text-xs text-[var(--text-secondary)]">Daily data cap (MB):</span>
              <Input
                type="number"
                value={app.dailyCapMB}
                onChange={(e) => setApp({ ...app, dailyCapMB: Math.max(0, Number(e.target.value) || 0) })}
                className="w-28"
                mono
              />
              <Select
                value={app.capAction}
                onChange={(e) => setApp({ ...app, capAction: e.target.value as InstalledApp['capAction'] })}
              >
                <option value="Alert">Alert</option>
                <option value="Throttle">Throttle</option>
                <option value="Block">Block</option>
              </Select>
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="font-mono-label">TOP DESTINATIONS</div>
            {app.topDestinations.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No remote traffic recorded today.</p>
            ) : (
              <DataTable
                rows={app.topDestinations}
                getRowId={(r) => `${r.host}:${r.port}`}
                columns={[
                  { id: 'host', header: 'Host', cell: (r) => <span className="font-mono text-xs">{r.host}</span> },
                  { id: 'proto', header: 'Port / Proto', cell: (r) => <span className="font-mono text-xs text-[var(--text-secondary)]">{r.protocol}/{r.port}</span> },
                  { id: 'bytes', header: 'Volume', align: 'right', sortValue: (r) => r.bytesMB, cell: (r) => <span className="font-mono text-xs tabular-nums">{r.bytesMB} MB</span> },
                ]}
              />
            )}
          </Card>
        </div>
      )}

      {tab === 'background' && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Run in background</span>
              <Toggle checked={app.runsInBackground} onChange={(v) => setApp({ ...app, runsInBackground: v })} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Launch at startup</span>
              <Toggle checked={app.runsAtStartup} onChange={(v) => setApp({ ...app, runsAtStartup: v })} />
            </div>
          </Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <div className="font-mono-label">SCHEDULED TASKS</div>
              {app.scheduledTasks.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No scheduled tasks registered.</p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {app.scheduledTasks.map((t) => (
                    <li key={t} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs truncate">{t}</span>
                      <Pill tone="neutral" hideDot>Task</Pill>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="space-y-3">
              <div className="font-mono-label">LINKED SERVICES</div>
              {app.services.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No background Windows services linked.</p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {app.services.map((svc) => (
                    <li key={svc} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs truncate">{svc}</span>
                      <Pill tone="healthy">Registered</Pill>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'storage' && (
        <Card className="space-y-3">
          <div className="font-mono-label">CACHE FOLDERS</div>
          {app.cacheFolders.map((cf) => (
            <div key={cf.path} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border-hairline)] last:border-b-0">
              <span className="font-mono text-xs truncate">{cf.path}</span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs">{formatBytes(cf.sizeBytes)}</span>
                <Button size="sm" variant="secondary" onClick={() => toast.success('Cache cleaned', formatBytes(cf.sizeBytes))}>Clean</Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'uninstall' && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="font-mono-label">UNINSTALL & LEFTOVERS</div>
            <p className="text-xs text-[var(--text-secondary)]">
              Runs the vendor uninstaller and scans leftover AppData and registry paths.
            </p>
            <Button variant="danger" onClick={() => toast.warning('Uninstall queued (simulated)', app.name)}>
              Run uninstaller
            </Button>
          </Card>
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-mono-label">LEFTOVER SCAN PREVIEW</div>
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {formatBytes(app.leftoverPaths.reduce((sum, lp) => sum + lp.sizeBytes, 0))}
              </span>
            </div>
            {app.leftoverPaths.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No leftover paths detected outside the main install directory.</p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {app.leftoverPaths.map((lp) => (
                  <div key={lp.path} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="font-mono text-xs truncate text-[var(--text-secondary)]">{lp.path}</span>
                    <span className="font-mono text-xs shrink-0">{formatBytes(lp.sizeBytes)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export function UpdateManagerPage() {
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [schedule, setSchedule] = useState('Weekly · Sun 03:00');
  const [pauseMetered, setPauseMetered] = useState(true);

  useEffect(() => {
    appsApi.getInstalled().then((list) => setApps(list.filter((a) => a.hasUpdate)));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="APPS" title="Update manager" subtitle="Update, skip, or pin application versions globally." />
      <Card className="space-y-4">
        <div className="font-mono-label">GLOBAL UPDATE SCHEDULE</div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Check & install window</div>
            <div className="text-xs text-[var(--text-secondary)]">Downloads updates only during idle maintenance windows.</div>
          </div>
          <Select value={schedule} onChange={(e) => setSchedule(e.target.value)} className="w-52">
            <option>Manual only</option>
            <option>Daily · 03:00</option>
            <option>Weekly · Sun 03:00</option>
            <option>Monthly · 1st 04:00</option>
          </Select>
        </div>
        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--border-hairline)]">
          <div>
            <div className="text-sm font-medium">Pause updates on metered connections</div>
            <div className="text-xs text-[var(--text-secondary)]">Defers large installers while tethered to a hotspot or data bundle.</div>
          </div>
          <Toggle checked={pauseMetered} onChange={setPauseMetered} label="Pause on metered" />
        </div>
      </Card>
      <DataTable
        rows={apps}
        getRowId={(r) => r.id}
        columns={[
          { id: 'name', header: 'App', cell: (r) => <span className="font-medium">{r.name}</span> },
          { id: 'ver', header: 'Version', cell: (r) => <span className="font-mono text-xs">{r.version} → {r.latestVersion}</span> },
          {
            id: 'act',
            header: 'Actions',
            align: 'right',
            cell: (r) => (
              <div className="inline-flex gap-1.5">
                <Button size="sm" variant="primary" onClick={() => toast.success(`Updating ${r.name}`, r.latestVersion)}>Update</Button>
                <Button size="sm" variant="secondary" onClick={() => toast.show(`Pinned ${r.name} at ${r.version}`)}>Pin</Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function DebloatPage() {
  const [items, setItems] = useState<DebloatApp[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [restorePoint, setRestorePoint] = useState(true);

  useEffect(() => {
    appsApi.getDebloat().then((list) => {
      setItems(list);
      const init: Record<string, boolean> = {};
      list.forEach((d) => {
        if (d.recommended && !d.removed) init[d.id] = true;
      });
      setSelected(init);
    });
  }, []);

  const hasRemoved = items.some((x) => x.removed);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="APPS"
        title="Debloat"
        subtitle="Remove preinstalled packages safely with an optional system restore point."
        actions={
          <div className="flex items-center gap-2">
            {hasRemoved && (
              <Button
                variant="secondary"
                onClick={() => {
                  setItems((prev) => prev.map((x) => ({ ...x, removed: false })));
                  toast.success('Restored removed packages (simulated)');
                }}
              >
                Restore removed
              </Button>
            )}
            <Button
              variant="danger"
              onClick={() => {
                setItems((prev) => prev.map((x) => (selected[x.id] ? { ...x, removed: true } : x)));
                toast.success('Selected packages removed (simulated)');
              }}
            >
              Remove selected
            </Button>
          </div>
        }
      />
      <Card padding="sm" className="flex items-center justify-between">
        <span className="text-sm font-medium">Create Windows restore point before changes</span>
        <Toggle checked={restorePoint} onChange={setRestorePoint} />
      </Card>
      <div className="space-y-2.5">
        {items.map((item) => (
          <Card key={item.id} className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Checkbox
                checked={!!selected[item.id] && !item.removed}
                disabled={item.removed}
                onChange={(v) => setSelected((s) => ({ ...s, [item.id]: v }))}
                className="mt-1"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[14px]">{item.name}</span>
                  {item.removed ? (
                    <Pill tone="idle">Removed</Pill>
                  ) : item.recommended ? (
                    <Pill tone="warning">Recommended</Pill>
                  ) : null}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{item.description}</p>
              </div>
            </div>
            <span className="font-mono text-xs text-[var(--text-secondary)] shrink-0">{formatBytes(item.sizeBytes, 0)}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
