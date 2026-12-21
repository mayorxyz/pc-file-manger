import { Group, OptionTiles, Row, SliderField } from './shared';
import { DEFAULT_VIEWS, ROW_HEIGHTS, SIDEBAR_SIDES } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';
import type { DefaultView, RowHeight, SidebarSide } from '../../../../types/personalization';

export function LayoutSection() {
  const layout = usePersonalizationStore((s) => s.settings.layout);
  const update = usePersonalizationStore((s) => s.updateSection);
  const set = (patch: Partial<typeof layout>) => update('layout', patch);

  return (
    <div className="space-y-4">
      <Group title="Rows and views">
        <Row label="Row height" stacked>
          <OptionTiles<RowHeight> value={layout.rowHeight} onChange={(v) => set({ rowHeight: v })} options={ROW_HEIGHTS} />
        </Row>
        <Row label="Default view" stacked>
          <OptionTiles<DefaultView> value={layout.defaultView} onChange={(v) => set({ defaultView: v })} options={DEFAULT_VIEWS} />
        </Row>
        <Row label="Icon size">
          <SliderField value={layout.iconSize} min={14} max={40} suffix="px" onChange={(v) => set({ iconSize: v })} />
        </Row>
        <Row label="Thumbnail size">
          <SliderField value={layout.thumbnailSize} min={24} max={128} suffix="px" onChange={(v) => set({ thumbnailSize: v })} />
        </Row>
      </Group>

      <Group title="Sidebar">
        <Row label="Sidebar side" stacked>
          <OptionTiles<SidebarSide> value={layout.sidebarSide} onChange={(v) => set({ sidebarSide: v })} options={SIDEBAR_SIDES} />
        </Row>
        <Row label="Sidebar width">
          <SliderField value={layout.sidebarWidth} min={180} max={360} suffix="px" onChange={(v) => set({ sidebarWidth: v })} />
        </Row>
      </Group>
    </div>
  );
}
