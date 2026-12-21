import { Button, Checkbox, Input } from '../../../../components/ui';
import { Group, OptionTiles, Row, Switch, SwatchGrid } from './shared';
import { ACCENT_TARGETS, COLOR_MODES } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';
import type { AccentTarget, ColorMode } from '../../../../types/personalization';

export function ColorsSection() {
  const colors = usePersonalizationStore((s) => s.settings.colors);
  const update = usePersonalizationStore((s) => s.updateSection);
  const pickAccent = usePersonalizationStore((s) => s.pickAccentFromBackground);
  const set = (patch: Partial<typeof colors>) => update('colors', patch);

  const toggleTarget = (key: AccentTarget, value: boolean) => {
    set({ accentTargets: { ...colors.accentTargets, [key]: value } });
  };

  return (
    <div className="space-y-4">
      <Group title="Mode">
        <Row label="Mode" stacked>
          <OptionTiles<ColorMode> value={colors.mode} onChange={(v) => set({ mode: v })} options={COLOR_MODES} />
        </Row>
        <Row label="High contrast">
          <Switch checked={colors.highContrast} onChange={(v) => set({ highContrast: v })} />
        </Row>
      </Group>

      <Group title="Accent">
        <Row label="Accent color" stacked>
          <SwatchGrid value={colors.accent} onChange={(v) => set({ accent: v })} />
        </Row>
        <Row label="Hex">
          <Input mono value={colors.accent} onChange={(e) => set({ accent: e.target.value })} className="w-28 h-8" />
        </Row>
        <Row label="Pick accent from background">
          <Button size="sm" variant="secondary" onClick={() => { void pickAccent(); }}>Pick</Button>
        </Row>
      </Group>

      <Group title="Apply accent to">
        {ACCENT_TARGETS.map((target) => (
          <Row key={target.key} label={target.label}>
            <Switch checked={colors.accentTargets[target.key]} onChange={(v) => toggleTarget(target.key, v)} />
          </Row>
        ))}
      </Group>
    </div>
  );
}
