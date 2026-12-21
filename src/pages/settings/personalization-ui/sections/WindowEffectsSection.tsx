import { Group, OptionTiles, Row, SliderField, Switch } from './shared';
import { ANIMATION_MODES } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';
import type { AnimationsMode } from '../../../../types/personalization';

export function WindowEffectsSection() {
  const effects = usePersonalizationStore((s) => s.settings.effects);
  const update = usePersonalizationStore((s) => s.updateSection);
  const set = (patch: Partial<typeof effects>) => update('effects', patch);

  return (
    <div className="space-y-4">
      <Group title="Window">
        <Row label="Corner radius">
          <SliderField value={effects.cornerRadius} min={0} max={24} suffix="px" onChange={(v) => set({ cornerRadius: v })} />
        </Row>
        <Row label="Transparency">
          <Switch checked={effects.transparency} onChange={(v) => set({ transparency: v })} />
        </Row>
        <Row label="Blur">
          <Switch checked={effects.blur} onChange={(v) => set({ blur: v })} />
        </Row>
      </Group>

      <Group title="Motion">
        <Row label="Animations" stacked>
          <OptionTiles<AnimationsMode> value={effects.animations} onChange={(v) => set({ animations: v })} options={ANIMATION_MODES} />
        </Row>
      </Group>
    </div>
  );
}
