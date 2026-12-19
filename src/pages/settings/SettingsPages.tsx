import { useEffect, useState } from 'react';
import { Lock, Shield, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { SectionLanding } from '../_shared/SectionLanding';
import { Button, Card, Input, SegmentedControl, Select, Toggle } from '../../components/ui';
import { useSettingsStore } from '../../store/settings';
import { useUiStore } from '../../store/ui';
import { settingsApi } from '../../api/settings';
import { toast } from '../../store/toasts';
import type { AccentTone, DensityMode, FontSizeMode, ThemeMode } from '../../types';

export function SettingsLandingPage() {
  return (
    <SectionLanding
      groupId="settings"
      subtitle="Customize theme, density, safety guardrails, exclusions, and administrator privileges."
    />
  );
}

export function SettingsGeneralPage() {
  const s = useSettingsStore();
  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="General" subtitle="Startup behavior, tray integration, and unit preferences." />
      <Card className="divide-y divide-[var(--border-hairline)]">
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Launch with Windows</div>
            <div className="text-xs text-[var(--text-secondary)]">Start quietly in the background to monitor alerts and rules.</div>
          </div>
          <Toggle checked={s.startWithWindows} onChange={(v) => s.update({ startWithWindows: v })} />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Minimize to system tray</div>
            <div className="text-xs text-[var(--text-secondary)]">Keep live guards active when closing the main window.</div>
          </div>
          <Toggle checked={s.minimizeToTray} onChange={(v) => s.update({ minimizeToTray: v })} />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="text-sm font-medium">Storage unit base</div>
          <SegmentedControl
            size="sm"
            value={s.unitBase}
            onChange={(v) => s.update({ unitBase: v })}
            options={[{ value: 'decimal', label: 'GB (1000)' }, { value: 'binary', label: 'GiB (1024)' }]}
          />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="text-sm font-medium">Language</div>
          <Select value={s.language} onChange={(e) => s.update({ language: e.target.value })}>
            <option>English (US)</option>
            <option>English (UK)</option>
            <option>Deutsch</option>
          </Select>
        </div>
      </Card>
    </div>
  );
}

export function SettingsAppearancePage() {
  const s = useSettingsStore();
  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Appearance" subtitle="Theme, density, neutral accent tone, and font scaling." />
      <Card className="divide-y divide-[var(--border-hairline)]">
        <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Theme</div>
            <div className="text-xs text-[var(--text-secondary)]">Choose warm light canvas, deep dark canvas, or match Windows.</div>
          </div>
          <SegmentedControl<ThemeMode>
            size="sm"
            value={s.theme}
            onChange={s.setTheme}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]}
          />
        </div>
        <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm font-medium">Table density</div>
          <SegmentedControl<DensityMode>
            size="sm"
            value={s.density}
            onChange={s.setDensity}
            options={[{ value: 'compact', label: 'Compact' }, { value: 'default', label: 'Default' }, { value: 'comfortable', label: 'Comfortable' }]}
          />
        </div>
        <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm font-medium">Accent tone</div>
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
        </div>
        <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm font-medium">Font size</div>
          <SegmentedControl<FontSizeMode>
            size="sm"
            value={s.fontSize}
            onChange={s.setFontSize}
            options={[{ value: 'small', label: 'Small' }, { value: 'default', label: 'Default' }, { value: 'large', label: 'Large' }]}
          />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Animations</div>
            <div className="text-xs text-[var(--text-secondary)]">Enable smooth transitions across Explorer overlays and panels.</div>
          </div>
          <Toggle checked={s.animations} onChange={(v) => s.update({ animations: v })} />
        </div>
      </Card>
    </div>
  );
}

export function SettingsSafetyPage() {
  const s = useSettingsStore();
  const [protectedPaths, setProtectedPaths] = useState<string[]>([]);

  useEffect(() => {
    settingsApi.getProtectedPaths().then(setProtectedPaths);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Safety" subtitle="Hard guardrails that prevent accidental data loss." />
      <Card className="divide-y divide-[var(--border-hairline)]">
        <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm font-medium">Delete mode</div>
          <SegmentedControl
            size="sm"
            value={s.deleteMode}
            onChange={(v) => s.update({ deleteMode: v })}
            options={[{ value: 'recycle', label: 'Recycle Bin' }, { value: 'permanent_junk', label: 'Permanent (junk only)' }]}
          />
        </div>
        <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Confirmation prompts</div>
            <div className="text-xs text-[var(--text-secondary)]">Choose when DiskPilot asks before executing changes.</div>
          </div>
          <Select
            value={s.confirmLevel}
            onChange={(e) => s.update({ confirmLevel: e.target.value as 'all' | 'destructive' | 'minimal' })}
            className="w-48"
          >
            <option value="all">All changes</option>
            <option value="destructive">Destructive only</option>
            <option value="minimal">Minimal</option>
          </Select>
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Always dry-run auto-arrange</div>
            <div className="text-xs text-[var(--text-secondary)]">Require preview approval before automated moves run.</div>
          </div>
          <Toggle checked={s.alwaysDryRun} onChange={(v) => s.update({ alwaysDryRun: v })} />
        </div>
      </Card>
      <Card className="space-y-3">
        <div className="font-mono-label">PROTECTED SYSTEM PATHS (LOCKED)</div>
        <div className="divide-y divide-[var(--border-hairline)]">
          {protectedPaths.map((p) => (
            <div key={p} className="py-2.5 flex items-center gap-2.5 font-mono text-xs text-[var(--text-secondary)]">
              <Lock size={13} className="text-[var(--text-tertiary)] shrink-0" />
              <span>{p}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function SettingsExclusionsPage() {
  const exclusions = useSettingsStore((s) => s.exclusions);
  const addExclusion = useSettingsStore((s) => s.addExclusion);
  const removeExclusion = useSettingsStore((s) => s.removeExclusion);
  const [draft, setDraft] = useState('');

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Exclusions" subtitle="Folders skipped during cleanup scans and duplicate detection." />
      <Card padding="sm" className="flex items-center gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="D:\\MyFolder" mono className="flex-1" />
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            if (!draft.trim()) return;
            addExclusion(draft.trim());
            setDraft('');
            toast.success('Exclusion added');
          }}
        >
          Add path
        </Button>
      </Card>
      <Card className="divide-y divide-[var(--border-hairline)]">
        {exclusions.map((p) => (
          <div key={p} className="py-2.5 flex items-center justify-between gap-3">
            <span className="font-mono text-xs">{p}</span>
            <Button size="sm" variant="ghost" iconLeft={<Trash2 size={13} />} onClick={() => removeExclusion(p)}>
              Remove
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function SettingsNotificationsPage() {
  const s = useSettingsStore();
  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Notifications" subtitle="Choose which alerts surface in the top bar and desktop." />
      <Card className="divide-y divide-[var(--border-hairline)]">
        <div className="py-3.5 flex items-center justify-between"><span className="text-sm font-medium">Low free disk space</span><Toggle checked={s.notifyLowDisk} onChange={(v) => s.update({ notifyLowDisk: v })} /></div>
        <div className="py-3.5 flex items-center justify-between"><span className="text-sm font-medium">Battery wear changes</span><Toggle checked={s.notifyBatteryWear} onChange={(v) => s.update({ notifyBatteryWear: v })} /></div>
        <div className="py-3.5 flex items-center justify-between"><span className="text-sm font-medium">Background data spikes</span><Toggle checked={s.notifyBgData} onChange={(v) => s.update({ notifyBgData: v })} /></div>
        <div className="py-3.5 flex items-center justify-between"><span className="text-sm font-medium">Pending app updates</span><Toggle checked={s.notifyUpdates} onChange={(v) => s.update({ notifyUpdates: v })} /></div>
      </Card>
    </div>
  );
}

export function SettingsElevationPage() {
  const elevation = useUiStore((s) => s.elevation);
  const setElevation = useUiStore((s) => s.setElevation);
  const [features, setFeatures] = useState<string[]>([]);

  useEffect(() => {
    settingsApi.getAdminFeatures().then(setFeatures);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Elevation" subtitle="Manage Standard vs Administrator privileges." />
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield size={20} className="text-[var(--text-primary)]" />
          <div>
            <div className="text-sm font-semibold">Current mode: {elevation === 'administrator' ? 'Administrator' : 'Standard user'}</div>
            <div className="text-xs text-[var(--text-secondary)]">Standard mode keeps routine browsing safe; elevate only when needed.</div>
          </div>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            const next = elevation === 'standard' ? 'administrator' : 'standard';
            setElevation(next);
            toast.success(next === 'administrator' ? 'Elevated (simulated)' : 'Returned to Standard mode');
          }}
        >
          {elevation === 'standard' ? 'Restart as administrator' : 'Switch to Standard'}
        </Button>
      </Card>
      <Card className="space-y-2.5">
        <div className="font-mono-label">FEATURES REQUIRING ADMINISTRATOR</div>
        <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
          {features.map((f) => (
            <li key={f}>· {f}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function SettingsAboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="About DiskPilot" subtitle="Front-end UI preview ready for Tauri 2 desktop integration." />
      <Card className="space-y-3">
        <div className="text-[15px] font-semibold">DiskPilot Desktop Utility</div>
        <p className="text-xs text-[var(--text-secondary)] max-w-xl">
          Calm, precise system utility combining file management, safe disk cleanup, live performance monitoring, per-app update/network control, and hardware diagnostics. All data in this build is mocked client-side under <span className="font-mono">src/mock/</span> and accessed via <span className="font-mono">src/api/</span>.
        </p>
        <div className="pt-2">
          <Button variant="secondary" size="sm" onClick={() => toast.success('Diagnostics bundle exported (simulated)')}>
            Export diagnostics
          </Button>
        </div>
      </Card>
    </div>
  );
}
