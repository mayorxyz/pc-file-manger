import { Button, Select } from '../../../../components/ui';
import { ColorField, Group, Row, SwatchGrid } from './shared';
import { FILE_TYPE_COLORS, ICON_PACKS } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';

export function IconsSection() {
  const icons = usePersonalizationStore((s) => s.settings.icons);
  const update = usePersonalizationStore((s) => s.updateSection);
  const setFolderIcon = usePersonalizationStore((s) => s.setFolderIcon);
  const set = (patch: Partial<typeof icons>) => update('icons', patch);
  const folderEntries = Object.entries(icons.folderIcons);

  const setTypeColor = (key: string, color: string) => {
    set({ fileTypeColors: { ...icons.fileTypeColors, [key]: color } });
  };

  return (
    <div className="space-y-4">
      <Group title="Icons">
        <Row label="Icon pack">
          <Select value={icons.pack} onChange={(e) => set({ pack: e.target.value })}>
            {ICON_PACKS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </Row>
        <Row label="Folder color" stacked>
          <SwatchGrid value={icons.folderColor} onChange={(v) => set({ folderColor: v })} />
        </Row>
      </Group>

      <Group title="File type colors">
        {FILE_TYPE_COLORS.map((type) => (
          <Row key={type.key} label={type.label}>
            <ColorField
              value={icons.fileTypeColors[type.key] ?? '#9ca3af'}
              onChange={(v) => setTypeColor(type.key, v)}
            />
          </Row>
        ))}
      </Group>

      <Group title="Custom folder icons">
        {folderEntries.length === 0 && <Row label="Set from a folder context menu" />}
        {folderEntries.map(([path, icon]) => (
          <Row key={path} label={`${path} → ${icon}`}>
            <Button size="sm" variant="ghost" onClick={() => setFolderIcon(path, '')}>Clear</Button>
          </Row>
        ))}
      </Group>
    </div>
  );
}
