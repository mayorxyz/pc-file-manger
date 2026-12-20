import { useEffect, useState } from 'react';
import { Lock, Shield, Trash2, Sun, Moon, Monitor, Folder } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, SegmentedControl, Select, Toggle } from '../../components/ui';
import { SegmentedProgress } from '../../components/explorer/SegmentedProgress';
import { useSettingsStore } from '../../store/settings';
import { useUiStore } from '../../store/ui';
import { settingsApi } from '../../api/settings';
import { toast } from '../../store/toasts';
import type { AccentTone, DensityMode, FontSizeMode, SettingsAboutInfo, ThemeMode } from '../../types';

export function SettingsLandingPage() {
  return (
    <SectionLanding
      groupId="settings"
      cardLayout="list"
      subtitle="Customize theme, density, safety guardrails, exclusions, and administrator privileges."
    />
  );
}

// Imports to update at the top of the shared file (paths may differ):
// import { Folder, Lock, Monitor, Moon, Shield, Sun, Trash2 } from 'lucide-react';
// import { SegmentedProgress } from '../../components/transfers/SegmentedProgress';
//
// Replace every page below SettingsLandingPage (General through About) with everything in this file.
// SettingsLandingPage is unchanged.

const setMetric =
  'text-[clamp(20px,2.2vw,24px)] leading-none font-medium tracking-[-0.03em] tabular-nums';

function SetStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-4 py-3 min-w-0">
      <div className="text-[12px] text-[var(--text-tertiary)] mb-2">{label}</div>
      <div className={`${setMetric} truncate`}>{value}</div>
      {hint && <div className="text-[12px] text-[var(--text-secondary)] mt-1.5 truncate">{hint}</div>}
    </div>
  );
}

function SetSection({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <div className="text-[14px] font-semibold">{title}</div>
        {desc && <div className="text-xs text-[var(--text-secondary)] mt-0.5">{desc}</div>}
      </div>
      <Card className="divide-y divide-[var(--border-hairline)] py-1">{children}</Card>
    </section>
  );
}

function SetRow({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="py-4 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 max-w-[460px]">
        <div className="text-[14px] font-medium">{title}</div>
        {desc && <div className="text-[13px] text-[var(--text-secondary)] mt-0.5">{desc}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/* ───────────────────────── General ───────────────────────── */

export function SettingsGeneralPage() {
  const s = useSettingsStore();
  return (
    <div className="space-y-7">
      <PageHeader kicker="SETTINGS" title="General" subtitle="How the app starts, runs in the background, and shows sizes." />

      <SetSection title="Startup and background">
        <SetRow title="Launch with Windows" desc="Starts quietly in the background so alerts and rules keep working.">
          <Toggle checked={s.startWithWindows} onChange={(v) => s.update({ startWithWindows: v })} />
        </SetRow>
        <SetRow title="Keep running in the tray" desc="Closing the window leaves the app running near the clock.">
          <Toggle checked={s.minimizeToTray} onChange={(v) => s.update({ minimizeToTray: v })} />
        </SetRow>
      </SetSection>

      <SetSection title="Language and units">
        <SetRow title="Storage unit" desc="GB counts in 1000s, GiB counts in 1024s. Windows uses GiB but labels it GB.">
          <SegmentedControl
            size="sm"
            value={s.unitBase}
            onChange={(v) => s.update({ unitBase: v })}
            options={[{ value: 'decimal', label: 'GB (1000)' }, { value: 'binary', label: 'GiB (1024)' }]}
          />
        </SetRow>
        <SetRow title="Language">
          <Select value={s.language} onChange={(e) => s.update({ language: e.target.value })}>
            <option>English (US)</option>
            <option>English (UK)</option>
            <option>Deutsch</option>
          </Select>
        </SetRow>
      </SetSection>
    </div>
  );
}

/* ───────────────────────── Appearance ───────────────────────── */

function ThemeTile({
  label,
  icon,
  preview,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  preview: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-[var(--radius-card)] border p-3 cursor-pointer transition-colors duration-150 ${
        active
          ? 'border-[var(--accent-primary)] bg-[var(--bg-surface-hover)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="h-16 rounded-[6px] border border-[var(--border-hairline)] mb-3" style={{ background: preview }} />
      <div className="flex items-center gap-2 text-[13px] font-medium">
        {icon}
        {label}
      </div>
    </button>
  );
}

export function SettingsAppearancePage() {
  const s = useSettingsStore();
  return (
    <div className="space-y-7">
      <PageHeader kicker="SETTINGS" title="Appearance" subtitle="Colors, spacing, and text size. Changes apply right away." />

      <section className="space-y-3">
        <div>
          <div className="text-[14px] font-semibold">Theme</div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">Light, dark, or follow Windows.</div>
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-[560px]">
          <ThemeTile label="Light" icon={<Sun size={14} />} preview="#F5F3EE" active={s.theme === 'light'} onClick={() => s.setTheme('light')} />
          <ThemeTile label="Dark" icon={<Moon size={14} />} preview="#161617" active={s.theme === 'dark'} onClick={() => s.setTheme('dark')} />
          <ThemeTile
            label="System"
            icon={<Monitor size={14} />}
            preview="linear-gradient(90deg, #F5F3EE 50%, #161617 50%)"
            active={s.theme === 'system'}
            onClick={() => s.setTheme('system')}
          />
        </div>
      </section>

      <SetSection title="Layout and text">
        <SetRow title="Table density" desc="How tightly rows are packed.">
          <SegmentedControl<DensityMode>
            size="sm"
            value={s.density}
            onChange={s.setDensity}
            options={[{ value: 'compact', label: 'Compact' }, { value: 'default', label: 'Default' }, { value: 'comfortable', label: 'Comfortable' }]}
          />
        </SetRow>
        <SetRow title="Font size">
          <SegmentedControl<FontSizeMode>
            size="sm"
            value={s.fontSize}
            onChange={s.setFontSize}
            options={[{ value: 'small', label: 'Small' }, { value: 'default', label: 'Default' }, { value: 'large', label: 'Large' }]}
          />
        </SetRow>
        <SetRow title="Accent tone" desc="The neutral shade used for highlights.">
          <SegmentedControl<AccentTone>
            size="sm"
            value={s.accent}
            onChange={s.setAccent}
            options={[
              { value: 'obsidian', label: 'Obsidian' },
              { value: 'graphite', label: 'Graphite' },
              { value: 'slate', label: 'Slate' },
              { value: 'stone', label: 'Stone' },
            ]}
          />
        </SetRow>
        <SetRow title="Animations" desc="Smooth transitions in panels and overlays. Turn off for a snappier feel.">
          <Toggle checked={s.animations} onChange={(v) => s.update({ animations: v })} />
        </SetRow>
      </SetSection>
    </div>
  );
}

/* ───────────────────────── Safety ───────────────────────── */

export function SettingsSafetyPage() {
  const s = useSettingsStore();
  const [protectedPaths, setProtectedPaths] = useState<string[]>([]);

  useEffect(() => {
    settingsApi.getProtectedPaths().then(setProtectedPaths);
  }, []);

  const guards = [s.deleteMode === 'recycle', s.confirmLevel !== 'minimal', s.alwaysDryRun];
  const on = guards.filter(Boolean).length;

  return (
    <div className="space-y-7">
      <PageHeader kicker="SETTINGS" title="Safety" subtitle="Protections that stop accidental data loss." />

      <Card className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <div className="text-[12px] text-[var(--text-tertiary)] mb-2">Safety guards on</div>
            <div className={setMetric}>{on} of {guards.length}</div>
          </div>
          <div className="text-[13px] text-[var(--text-secondary)] text-right">
            {on === guards.length ? 'Fully protected' : 'Some protections are relaxed'}
          </div>
        </div>
        <SegmentedProgress value={(on / guards.length) * 100} tone={on === guards.length ? 'good' : 'warn'} segments={guards.length * 8} />
      </Card>

      <SetSection title="Deleting and confirming">
        <SetRow title="Delete mode" desc="Recycle Bin lets you restore files. Permanent skips it for junk files only.">
          <SegmentedControl
            size="sm"
            value={s.deleteMode}
            onChange={(v) => s.update({ deleteMode: v })}
            options={[{ value: 'recycle', label: 'Recycle Bin' }, { value: 'permanent_junk', label: 'Permanent (junk only)' }]}
          />
        </SetRow>
        <SetRow title="Ask before making changes" desc="Choose when DiskPilot asks you to confirm.">
          <Select
            value={s.confirmLevel}
            onChange={(e) => s.update({ confirmLevel: e.target.value as 'all' | 'destructive' | 'minimal' })}
            className="w-48"
          >
            <option value="all">All changes</option>
            <option value="destructive">Destructive only</option>
            <option value="minimal">Minimal</option>
          </Select>
        </SetRow>
        <SetRow title="Preview auto-arrange first" desc="Shows a preview and waits for your approval before any automatic move.">
          <Toggle checked={s.alwaysDryRun} onChange={(v) => s.update({ alwaysDryRun: v })} />
        </SetRow>
      </SetSection>

      <section className="space-y-3">
        <div>
          <div className="text-[14px] font-semibold">Protected system folders</div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">The app can never delete or move these. They cannot be changed.</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {protectedPaths.map((p) => (
            <div
              key={p}
              className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-xs text-[var(--text-secondary)]"
            >
              <Lock size={13} className="text-[var(--text-tertiary)] shrink-0" />
              <span className="truncate">{p}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ───────────────────────── Exclusions ───────────────────────── */

export function SettingsExclusionsPage() {
  const exclusions = useSettingsStore((s) => s.exclusions);
  const addExclusion = useSettingsStore((s) => s.addExclusion);
  const removeExclusion = useSettingsStore((s) => s.removeExclusion);
  const [draft, setDraft] = useState('');

  const add = () => {
    if (!draft.trim()) return;
    addExclusion(draft.trim());
    setDraft('');
    toast.success('Exclusion added');
  };

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Exclusions" subtitle="Folders the app skips when cleaning up or looking for duplicates." />

      <Card className="space-y-3">
        <div className="text-[14px] font-semibold">Add a folder to skip</div>
        <div className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') add();
            }}
            placeholder="D:\\MyFolder"
            mono
            className="flex-1"
          />
          <Button variant="primary" size="sm" onClick={add}>Add folder</Button>
        </div>
      </Card>

      <section className="space-y-3">
        <div className="text-[14px] font-semibold">
          Skipped folders <span className="text-[var(--text-tertiary)] font-normal tabular-nums">({exclusions.length})</span>
        </div>
        {exclusions.length === 0 ? (
          <Card className="py-10 text-center text-xs text-[var(--text-tertiary)]">No folders are being skipped.</Card>
        ) : (
          <div className="space-y-2">
            {exclusions.map((p) => (
              <Card key={p} padding="sm" className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Folder size={16} className="text-[var(--text-secondary)] shrink-0" />
                  <span className="font-mono text-xs truncate">{p}</span>
                </div>
                <Button size="sm" variant="ghost" iconLeft={<Trash2 size={13} />} onClick={() => removeExclusion(p)}>
                  Remove
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ───────────────────────── Notifications ───────────────────────── */

export function SettingsNotificationsPage() {
  const s = useSettingsStore();
  const flags = [s.notifyLowDisk, s.notifyBatteryWear, s.notifyBgData, s.notifyUpdates];
  const on = flags.filter(Boolean).length;

  return (
    <div className="space-y-7">
      <PageHeader kicker="SETTINGS" title="Notifications" subtitle="Pick which alerts show up in the top bar and on your desktop." />

      <div className="grid grid-cols-2 gap-3 max-w-[420px]">
        <SetStat label="Alerts on" value={`${on}/${flags.length}`} hint="enabled" />
        <SetStat label="Muted" value={String(flags.length - on)} hint="turned off" />
      </div>

      <SetSection title="Tell me when">
        <SetRow title="Disk space is low" desc="A drive is running out of free space.">
          <Toggle checked={s.notifyLowDisk} onChange={(v) => s.update({ notifyLowDisk: v })} />
        </SetRow>
        <SetRow title="Battery wear changes" desc="The battery holds noticeably less charge than before.">
          <Toggle checked={s.notifyBatteryWear} onChange={(v) => s.update({ notifyBatteryWear: v })} />
        </SetRow>
        <SetRow title="Apps use data in the background" desc="An app sends or receives an unusual amount of data.">
          <Toggle checked={s.notifyBgData} onChange={(v) => s.update({ notifyBgData: v })} />
        </SetRow>
        <SetRow title="App updates are waiting" desc="Installed apps have updates ready.">
          <Toggle checked={s.notifyUpdates} onChange={(v) => s.update({ notifyUpdates: v })} />
        </SetRow>
      </SetSection>
    </div>
  );
}

/* ───────────────────────── Elevation ───────────────────────── */

export function SettingsElevationPage() {
  const elevation = useUiStore((s) => s.elevation);
  const setElevation = useUiStore((s) => s.setElevation);
  const [features, setFeatures] = useState<string[]>([]);

  useEffect(() => {
    settingsApi.getAdminFeatures().then(setFeatures);
  }, []);

  const admin = elevation === 'administrator';
  const color = admin ? 'var(--status-warn, #E0A33A)' : 'var(--status-good, #3FB67A)';

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Elevation" subtitle="Standard mode is safer. Switch to administrator only when a task needs it." />

      <Card className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
            style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
          >
            <Shield size={22} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] text-[var(--text-tertiary)] mb-1">Current mode</div>
            <div className="text-[18px] font-semibold tracking-[-0.02em]">{admin ? 'Administrator' : 'Standard user'}</div>
            <div className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              {admin ? 'Full access is on. Return to Standard when you are done.' : 'Routine browsing stays safe.'}
            </div>
          </div>
        </div>
        <Button
          variant={admin ? 'secondary' : 'primary'}
          onClick={() => {
            const next = elevation === 'standard' ? 'administrator' : 'standard';
            setElevation(next);
            toast.success(next === 'administrator' ? 'Elevated (simulated)' : 'Returned to Standard mode');
          }}
        >
          {elevation === 'standard' ? 'Restart as administrator' : 'Switch to Standard'}
        </Button>
      </Card>

      <section className="space-y-3">
        <div>
          <div className="text-[14px] font-semibold">Needs administrator</div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">These features only work in administrator mode.</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {features.map((f) => (
            <div
              key={f}
              className={`flex items-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-3 text-[13px] ${
                admin ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Lock size={13} className="shrink-0 text-[var(--text-tertiary)]" />
              {f}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ───────────────────────── About ───────────────────────── */

export function SettingsAboutPage() {
  const [info, setInfo] = useState<SettingsAboutInfo | null>(null);

  useEffect(() => {
    settingsApi.getAboutInfo().then(setInfo);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="About DiskPilot" subtitle="A front-end preview, ready to connect to a Tauri 2 desktop app." />

      <Card className="space-y-4">
        {info ? (
          <>
            <div>
              <div className="text-[18px] font-semibold tracking-[-0.02em]">{info.productName}</div>
              <p className="text-[13px] text-[var(--text-secondary)] max-w-xl mt-2">{info.description}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <SetStat label="Build" value={info.buildChannel} hint={info.buildNote} />
              <SetStat label="Desktop target" value={info.desktopTarget} hint={info.desktopTargetNote} />
              <SetStat label="Data" value={info.dataSource} hint={info.dataSourceNote} />
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-xs text-[var(--text-tertiary)]">Loading app info…</div>
        )}
        <Button variant="secondary" size="sm" onClick={() => toast.success('Diagnostics bundle exported (simulated)')}>
          Export diagnostics
        </Button>
      </Card>
    </div>
  );
}