import { useEffect, useRef, useState } from 'react';
import { Button, Input, Select } from '../../../../components/ui';
import { Group, Row, Switch, ThemeCard } from './shared';
import { allThemes } from '../../../../lib/personalization';
import { runAutoTheme, usePersonalizationStore } from '../../../../store/personalization';
import { toast } from '../../../../store/toasts';

export function ThemesSection() {
  const themes = usePersonalizationStore((s) => s.settings.themes);
  const colors = usePersonalizationStore((s) => s.settings.colors);
  const update = usePersonalizationStore((s) => s.updateSection);
  const applyTheme = usePersonalizationStore((s) => s.applyTheme);
  const saveCurrentTheme = usePersonalizationStore((s) => s.saveCurrentTheme);
  const removeTheme = usePersonalizationStore((s) => s.removeTheme);
  const importTheme = usePersonalizationStore((s) => s.importTheme);
  const set = (patch: Partial<typeof themes>) => update('themes', patch);
  const [name, setName] = useState('');
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const all = allThemes(usePersonalizationStore.getState().settings);
  const accentOf = (t: object) => (t as { accent?: string }).accent ?? colors.accent;
  const isActive = (t: { mode: string }) => t.mode === colors.mode && accentOf(t) === colors.accent;

  useEffect(() => {
    runAutoTheme(true);
  }, [themes.autoSwitch, themes.dayTheme, themes.nightTheme, themes.dayStart, themes.nightStart]);

  const exportTheme = () => {
    const payload = JSON.stringify({ name: 'Current theme', mode: colors.mode, accent: colors.accent }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'diskpilot-theme.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const raw: unknown = JSON.parse(await file.text());
      if (importTheme(raw)) {
        setImportError('');
        toast.success('Theme imported', file.name);
      } else {
        setImportError('Invalid theme file');
      }
    } catch {
      setImportError('Invalid theme file');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = () => {
    if (!name.trim()) return;
    saveCurrentTheme(name);
    setName('');
  };

  return (
    <div className="space-y-4">
      <Group title="Presets">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2 py-2">
          {themes.presets.map((theme) => (
            <ThemeCard
              key={theme.id}
              name={theme.name}
              mode={theme.mode}
              accent={accentOf(theme)}
              active={isActive(theme)}
              onApply={() => applyTheme(theme)}
            />
          ))}
        </div>
      </Group>

      <Group title="Saved themes">
        {themes.userThemes.length === 0 ? (
          <Row label="No saved themes" />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2 py-2">
            {themes.userThemes.map((theme) => (
              <ThemeCard
                key={theme.id}
                name={theme.name}
                mode={theme.mode}
                accent={accentOf(theme)}
                active={isActive(theme)}
                onApply={() => applyTheme(theme)}
                onRemove={() => removeTheme(theme.id)}
              />
            ))}
          </div>
        )}
        <Row label="Save current as theme">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Theme name" className="w-44 h-8" />
          <Button size="sm" variant="secondary" disabled={!name.trim()} onClick={save}>Save</Button>
        </Row>
        <Row label="Theme file">
          <Button size="sm" variant="secondary" onClick={exportTheme}>Export</Button>
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>Import</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void onImport(e.target.files?.[0]); }} />
        </Row>
      </Group>
      {importError && <div className="text-xs text-[var(--status-crit)]">{importError}</div>}

      <Group title="Auto-switch by time">
        <Row label="Auto-switch">
          <Switch checked={themes.autoSwitch} onChange={(v) => set({ autoSwitch: v })} />
        </Row>
        <Row label="Day theme">
          <Select value={themes.dayTheme} onChange={(e) => set({ dayTheme: e.target.value })}>
            {all.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Row>
        <Row label="Night theme">
          <Select value={themes.nightTheme} onChange={(e) => set({ nightTheme: e.target.value })}>
            {all.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Row>
        <Row label="Day starts">
          <Input type="time" value={themes.dayStart} onChange={(e) => set({ dayStart: e.target.value })} className="w-32 h-8" />
        </Row>
        <Row label="Night starts">
          <Input type="time" value={themes.nightStart} onChange={(e) => set({ nightStart: e.target.value })} className="w-32 h-8" />
        </Row>
      </Group>
    </div>
  );
}
