import { useState } from 'react';
import { Button, Input, SegmentedControl } from '../../../../components/ui';
import { Group, Row } from './shared';
import { OPEN_MODES } from '../../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../../store/personalization';
import type { OpenMode } from '../../../../types/personalization';

export function StartupSection() {
  const startup = usePersonalizationStore((s) => s.settings.startup);
  const update = usePersonalizationStore((s) => s.updateSection);
  const addPinnedFolder = usePersonalizationStore((s) => s.addPinnedFolder);
  const removePinnedFolder = usePersonalizationStore((s) => s.removePinnedFolder);
  const movePinnedFolder = usePersonalizationStore((s) => s.movePinnedFolder);
  const set = (patch: Partial<typeof startup>) => update('startup', patch);
  const [folder, setFolder] = useState('');

  const add = () => {
    if (!folder.trim()) return;
    addPinnedFolder(folder);
    setFolder('');
  };

  return (
    <div className="space-y-4">
      <Group title="Launch">
        <Row label="Open on launch">
          <Input value={startup.openOnLaunch} onChange={(e) => set({ openOnLaunch: e.target.value })} placeholder="/files/explorer" className="w-56 h-8" />
        </Row>
        <Row label="Open items with">
          <SegmentedControl<OpenMode>
            size="sm"
            value={startup.openMode}
            onChange={(v) => set({ openMode: v })}
            options={OPEN_MODES.map((o) => ({ value: o.value, label: o.label }))}
          />
        </Row>
      </Group>

      <Group title="Pinned folders">
        <Row label="Add folder">
          <Input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="Folder path" className="w-56 h-8" onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
          <Button size="sm" variant="secondary" disabled={!folder.trim()} onClick={add}>Add</Button>
        </Row>
        {startup.pinnedFolders.length === 0 && <Row label="No pinned folders" />}
        {startup.pinnedFolders.map((path, index) => (
          <Row key={path} label={path}>
            <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => movePinnedFolder(path, -1)}>Up</Button>
            <Button size="sm" variant="ghost" disabled={index === startup.pinnedFolders.length - 1} onClick={() => movePinnedFolder(path, 1)}>Down</Button>
            <Button size="sm" variant="ghost" onClick={() => removePinnedFolder(path)}>Remove</Button>
          </Row>
        ))}
      </Group>
    </div>
  );
}
