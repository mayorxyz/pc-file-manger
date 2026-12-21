import { useState } from 'react';
import { OptionTiles, Group, ImagePicker, Row, SliderField, SwatchGrid, ColorField, Switch } from './shared';
import { BACKGROUND_FITS, BACKGROUND_TYPES } from '../../../../lib/personalizationOptions';
import { readImageFile } from '../../../../lib/personalization';
import { usePersonalizationStore } from '../../../../store/personalization';
import type { BackgroundFit, BackgroundType } from '../../../../types/personalization';

export function BackgroundSection() {
  const bg = usePersonalizationStore((s) => s.settings.background);
  const update = usePersonalizationStore((s) => s.updateSection);
  const set = (patch: Partial<typeof bg>) => update('background', patch);
  const [error, setError] = useState('');

  const onUpload = async (file: File | undefined, key: 'image' | 'lockScreenImage') => {
    if (!file) return;
    try {
      const dataUrl = await readImageFile(file);
      set(key === 'image' ? { image: dataUrl, type: 'image' } : { lockScreenImage: dataUrl });
      setError('');
    } catch {
      setError('Could not read image');
    }
  };

  return (
    <div className="space-y-4">
      <Group title="Desktop">
        <Row label="Type" stacked>
          <OptionTiles<BackgroundType> value={bg.type} onChange={(v) => set({ type: v })} options={BACKGROUND_TYPES} />
        </Row>
        <Row label="Image" stacked>
          <ImagePicker value={bg.image} onFile={(f) => void onUpload(f, 'image')} onRemove={() => set({ image: null })} />
        </Row>
        <Row label="Fit" stacked>
          <OptionTiles<BackgroundFit> value={bg.fit} onChange={(v) => set({ fit: v })} options={BACKGROUND_FITS} />
        </Row>
        <Row label="Solid color" stacked>
          <SwatchGrid value={bg.solidColor} onChange={(v) => set({ solidColor: v })} />
        </Row>
        <Row label="Gradient from">
          <ColorField value={bg.gradientFrom} onChange={(v) => set({ gradientFrom: v })} />
        </Row>
        <Row label="Gradient to">
          <ColorField value={bg.gradientTo} onChange={(v) => set({ gradientTo: v })} />
        </Row>
      </Group>

      <Group title="Lock screen">
        <Row label="Lock screen image" stacked>
          <ImagePicker
            value={bg.lockScreenImage}
            onFile={(f) => void onUpload(f, 'lockScreenImage')}
            onRemove={() => set({ lockScreenImage: null })}
          />
        </Row>
      </Group>

      <Group title="Slideshow and effects">
        <Row label="Slideshow">
          <Switch checked={bg.slideshow} onChange={(v) => set({ slideshow: v })} />
        </Row>
        <Row label="Interval">
          <input
            type="number"
            min={5}
            value={bg.slideshowInterval}
            onChange={(e) => set({ slideshowInterval: Math.max(5, Number(e.target.value) || 5) })}
            className="h-7 w-20 px-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs"
          />
          <span className="text-xs text-[var(--text-tertiary)]">seconds</span>
        </Row>
        <Row label="Dim">
          <SliderField value={bg.dim} min={0} max={80} suffix="%" onChange={(v) => set({ dim: v })} />
        </Row>
        <Row label="Blur">
          <SliderField value={bg.blur} min={0} max={40} suffix="px" onChange={(v) => set({ blur: v })} />
        </Row>
      </Group>
      {error && <div className="text-xs text-[var(--status-crit)]">{error}</div>}
    </div>
  );
}
