import React, { useMemo, useState } from 'react';
import { Box, FileText, Image as ImageIcon, Layers, LayoutDashboard, Palette, Power, Search, Square, Type } from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Button, Card, Input } from '../../../components/ui';
import { usePersonalizationStore } from '../../../store/personalization';
import type { PersonalizationSection } from '../../../types/personalization';
import { BackgroundSection } from './sections/BackgroundSection';
import { ColorsSection } from './sections/ColorsSection';
import { ThemesSection } from './sections/ThemesSection';
import { LayoutSection } from './sections/LayoutSection';
import { FontsSection } from './sections/FontsSection';
import { IconsSection } from './sections/IconsSection';
import { WindowEffectsSection } from './sections/WindowEffectsSection';
import { FileDisplaySection } from './sections/FileDisplaySection';
import { StartupSection } from './sections/StartupSection';

type Entry = {
  id: PersonalizationSection;
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  Component: React.ComponentType;
  keywords: string[];
};

const SECTIONS: Entry[] = [
  { id: 'background', label: 'Background', Icon: ImageIcon, Component: BackgroundSection, keywords: ['type', 'image', 'solid color', 'gradient', 'fit', 'lock screen', 'slideshow', 'interval', 'dim', 'blur'] },
  { id: 'colors', label: 'Colors', Icon: Palette, Component: ColorsSection, keywords: ['mode', 'light', 'dark', 'high contrast', 'accent', 'hex', 'apply accent', 'selection', 'progress bars', 'title bar', 'folder icons'] },
  { id: 'themes', label: 'Themes', Icon: Layers, Component: ThemesSection, keywords: ['presets', 'saved themes', 'import', 'export', 'auto-switch', 'day theme', 'night theme'] },
  { id: 'layout', label: 'Layout and density', Icon: LayoutDashboard, Component: LayoutSection, keywords: ['row height', 'default view', 'icon size', 'thumbnail size', 'sidebar width', 'sidebar side'] },
  { id: 'fonts', label: 'Fonts and text', Icon: Type, Component: FontsSection, keywords: ['ui font', 'text size'] },
  { id: 'icons', label: 'Icons', Icon: Box, Component: IconsSection, keywords: ['icon pack', 'folder color', 'file type colors', 'custom folder icons'] },
  { id: 'effects', label: 'Window effects', Icon: Square, Component: WindowEffectsSection, keywords: ['corner radius', 'transparency', 'blur', 'animations'] },
  { id: 'fileDisplay', label: 'File display', Icon: FileText, Component: FileDisplaySection, keywords: ['extensions', 'hidden files', 'date format', 'time format', 'size units', 'sort order'] },
  { id: 'startup', label: 'Startup and behavior', Icon: Power, Component: StartupSection, keywords: ['open on launch', 'open items', 'pinned folders'] },
];

const STORAGE_KEY = 'personalization:section';

export function PersonalizationPage() {
  const [activeId, setActiveId] = useState<PersonalizationSection>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (SECTIONS.some((s) => s.id === saved)) return saved as PersonalizationSection;
    } catch {
      /* ignore */
    }
    return 'background';
  });
  const [query, setQuery] = useState('');
  const resetSection = usePersonalizationStore((s) => s.resetSection);
  const resetAll = usePersonalizationStore((s) => s.resetAll);

  const select = (id: PersonalizationSection) => {
    setActiveId(id);
    try {
      sessionStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => (q ? SECTIONS.filter((s) => s.label.toLowerCase().includes(q) || s.keywords.some((k) => k.includes(q))) : SECTIONS),
    [q],
  );
  const active = SECTIONS.find((s) => s.id === activeId) ?? SECTIONS[0];
  const ActiveComponent = active.Component;

  return (
    <div className="space-y-6">
      <PageHeader kicker="SETTINGS" title="Personalization" />
      <div className="grid grid-cols-1 items-start gap-4 min-[800px]:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="min-[800px]:sticky min-[800px]:top-[84px]">
          <Card padding="sm" className="space-y-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search settings" className="h-8 w-full pl-8" />
            </div>
            <nav className="flex gap-0.5 overflow-x-auto min-[800px]:flex-col min-[800px]:overflow-visible">
              {visible.length === 0 && <div className="px-3 py-2 text-xs text-[var(--text-tertiary)]">No results</div>}
              {visible.map(({ id, label, Icon }) => {
                const on = id === active.id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={on ? 'page' : undefined}
                    onClick={() => select(id)}
                    className={`flex h-9 shrink-0 items-center gap-2.5 rounded-r-[var(--radius-control)] border-l-2 px-3 text-left text-[13px] ${
                      on
                        ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon size={15} className={on ? 'text-[var(--accent)]' : ''} />
                    {label}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[var(--border-hairline)] pt-2">
              <Button size="sm" variant="ghost" className="w-full justify-start" onClick={resetAll}>
                Reset all
              </Button>
            </div>
          </Card>
        </aside>

        <Card
          padding="md"
          className="min-w-0 space-y-4 min-[800px]:col-start-2"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold">{active.label}</div>
            <button
              type="button"
              onClick={() => resetSection(active.id)}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Reset
            </button>
          </div>
          <ActiveComponent />
        </Card>
      </div>
    </div>
  );
}
