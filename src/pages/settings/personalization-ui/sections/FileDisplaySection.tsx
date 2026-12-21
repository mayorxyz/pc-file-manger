import { SegmentedControl, Select } from '../../../../components/ui';
import { Group, Row, Switch } from './shared';
import { DATE_FORMATS, SIZE_UNITS, SORT_ORDERS, TIME_FORMATS } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';
import type { SizeUnits, SortOrder } from '../../../../types/personalization';

export function FileDisplaySection() {
  const display = usePersonalizationStore((s) => s.settings.fileDisplay);
  const update = usePersonalizationStore((s) => s.updateSection);
  const set = (patch: Partial<typeof display>) => update('fileDisplay', patch);

  return (
    <div className="space-y-4">
      <Group title="Visibility">
        <Row label="Show file extensions">
          <Switch checked={display.showExtensions} onChange={(v) => set({ showExtensions: v })} />
        </Row>
        <Row label="Show hidden files">
          <Switch checked={display.showHidden} onChange={(v) => set({ showHidden: v })} />
        </Row>
      </Group>

      <Group title="Formats">
        <Row label="Date format">
          <Select value={display.dateFormat} onChange={(e) => set({ dateFormat: e.target.value })}>
            {DATE_FORMATS.map((format) => <option key={format} value={format}>{format}</option>)}
          </Select>
        </Row>
        <Row label="Time format">
          <Select value={display.timeFormat} onChange={(e) => set({ timeFormat: e.target.value })}>
            {TIME_FORMATS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </Row>
        <Row label="Size units">
          <SegmentedControl<SizeUnits>
            size="sm"
            value={display.sizeUnits}
            onChange={(v) => set({ sizeUnits: v })}
            options={SIZE_UNITS.map((o) => ({ value: o.value, label: o.label }))}
          />
        </Row>
        <Row label="Default sort order">
          <Select value={display.sortOrder} onChange={(e) => set({ sortOrder: e.target.value as SortOrder })}>
            {SORT_ORDERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </Row>
      </Group>
    </div>
  );
}
