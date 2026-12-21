import { Select } from '../../../../components/ui';
import { Group, Row, SliderField } from './shared';
import { TEXT_SCALE_LIMITS, UI_FONTS } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';

export function FontsSection() {
  const fonts = usePersonalizationStore((s) => s.settings.fonts);
  const update = usePersonalizationStore((s) => s.updateSection);
  const set = (patch: Partial<typeof fonts>) => update('fonts', patch);

  return (
    <div className="space-y-4">
      <Group title="Text">
        <Row label="UI font">
          <Select value={fonts.uiFont} onChange={(e) => set({ uiFont: e.target.value })}>
            {UI_FONTS.map((font) => <option key={font} value={font}>{font}</option>)}
          </Select>
        </Row>
        <Row label="Text size">
          <SliderField
            value={fonts.textScale}
            min={TEXT_SCALE_LIMITS.min}
            max={TEXT_SCALE_LIMITS.max}
            step={TEXT_SCALE_LIMITS.step}
            suffix="%"
            onChange={(v) => set({ textScale: v })}
          />
        </Row>
      </Group>
    </div>
  );
}
