import { useState, type CSSProperties } from 'react';
import { File as FileIcon, Folder } from 'lucide-react';
import { Card, SegmentedControl } from '../../../components/ui';
import { FILE_TYPE_COLORS } from '../../../lib/personalizationOptions';
import { usePersonalizationStore } from '../../../store/personalization';

type View = 'desktop' | 'lock';

const FILES = ['notes.txt', 'photo.png', 'clip.mp4', 'backup.zip'];
const ROW_HEIGHT: Record<string, number> = { compact: 20, normal: 26, spacious: 34 };

const FIT: Record<string, CSSProperties> = {
  fill: { backgroundSize: 'cover', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' },
  fit: { backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' },
  stretch: { backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat' },
  tile: { backgroundSize: 'auto', backgroundRepeat: 'repeat' },
  center: { backgroundSize: 'auto', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' },
};

export function PreviewPane() {
  const s = usePersonalizationStore((st) => st.settings);
  const [view, setView] = useState<View>('desktop');
  const { background: b, colors: c, layout: l, fonts: f, icons: ic, effects: e, fileDisplay: fd } = s;

  const dark =
    c.mode === 'dark' ||
    (c.mode === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const p = dark
    ? { bg: '#0e1014', surface: '#161a20', raised: '#1d222a', border: '#2a303a', text: '#e6e8eb', muted: '#8b929c' }
    : { bg: '#f4f5f7', surface: '#ffffff', raised: '#eceef1', border: '#d5d9df', text: '#14171c', muted: '#5f6773' };
  const text = c.highContrast ? (dark ? '#ffffff' : '#000000') : p.text;
  const muted = c.highContrast ? text : p.muted;
  const border = c.highContrast ? text : p.border;

  const targetOn = (fragment: string) => {
    const hit = Object.entries(c.accentTargets as Record<string, boolean>).find(([k]) =>
      k.toLowerCase().includes(fragment),
    );
    return hit ? hit[1] : true;
  };

  let deskBg: CSSProperties = { background: b.solidColor };
  if (b.type === 'image' && b.image) {
    deskBg = { backgroundImage: `url("${b.image}")`, ...(FIT[b.fit] ?? FIT.fill) };
  } else if (b.type === 'gradient') {
    deskBg = { background: `linear-gradient(135deg, ${b.gradientFrom}, ${b.gradientTo})` };
  }

  const rowH = ROW_HEIGHT[l.rowHeight] ?? 26;
  const iconPx = Math.round(l.iconSize * 0.55);
  const sidebarPx = Math.round(l.sidebarWidth * 0.3);
  const units = fd.sizeUnits === 'KiB' ? 'KiB' : 'KB';
  const name = (n: string) => (fd.showExtensions ? n : n.replace(/\.[^.]+$/, ''));
  const accent = c.accent;

  return (
    <Card padding="sm" className="space-y-3">
      <SegmentedControl<View>
        size="sm"
        value={view}
        onChange={setView}
        options={[
          { value: 'desktop', label: 'Desktop' },
          { value: 'lock', label: 'Lock screen' },
        ]}
      />
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-hairline)]">
        {view === 'desktop' ? (
          <>
            <div
              className="absolute inset-0"
              style={{
                ...deskBg,
                filter: b.blur ? `blur(${b.blur / 4}px)` : undefined,
                transform: b.blur ? 'scale(1.08)' : undefined,
              }}
            />
            <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${b.dim / 100})` }} />
            <div
              className="absolute inset-3 flex flex-col overflow-hidden"
              style={{
                background: e.transparency ? `color-mix(in srgb, ${p.surface} 78%, transparent)` : p.surface,
                backdropFilter: e.transparency && e.blur ? 'blur(8px)' : undefined,
                borderRadius: Math.round(e.cornerRadius * 0.6),
                border: `1px solid ${border}`,
                color: text,
                fontFamily: `${f.uiFont}, sans-serif`,
                fontSize: (11 * f.textScale) / 100,
              }}
            >
              <div
                className="flex items-center px-2"
                style={{
                  height: 24,
                  borderBottom: targetOn('title') ? `2px solid ${accent}` : `1px solid ${border}`,
                }}
              >
                Files
              </div>
              <div className={`flex min-h-0 flex-1 ${l.sidebarSide === 'right' ? 'flex-row-reverse' : ''}`}>
                <div
                  className="shrink-0 space-y-1 p-1.5"
                  style={{
                    width: sidebarPx,
                    background: p.raised,
                    [l.sidebarSide === 'right' ? 'borderLeft' : 'borderRight']: `1px solid ${border}`,
                  }}
                >
                  {['Home', 'Documents', 'Disk'].map((n) => (
                    <div key={n} className="truncate" style={{ color: muted }}>
                      {n}
                    </div>
                  ))}
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between p-1.5">
                  <div className="overflow-hidden">
                    <div className="flex items-center gap-1.5" style={{ height: rowH }}>
                      <Folder size={iconPx} style={{ color: targetOn('folder') ? accent : ic.folderColor }} />
                      <span className="truncate">Documents</span>
                    </div>
                    {FILES.map((n, i) => {
                      const selected = i === 1;
                      const color = ic.fileTypeColors[FILE_TYPE_COLORS[i % FILE_TYPE_COLORS.length].key] ?? '#9ca3af';
                      return (
                        <div
                          key={n}
                          className="flex items-center gap-1.5 px-1"
                          style={{
                            height: rowH,
                            background: selected
                              ? targetOn('select')
                                ? `color-mix(in srgb, ${accent} 24%, transparent)`
                                : p.raised
                              : undefined,
                            borderLeft: selected && targetOn('select') ? `2px solid ${accent}` : '2px solid transparent',
                          }}
                        >
                          <FileIcon size={iconPx} style={{ color }} />
                          <span className="min-w-0 flex-1 truncate">{name(n)}</span>
                          <span style={{ color: muted }}>{12 + i * 7} {units}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div>
                    <div className="flex justify-between" style={{ color: muted }}>
                      <span>Storage</span>
                      <span>64%</span>
                    </div>
                    <div className="mt-1 h-1" style={{ background: border }}>
                      <div className="h-full" style={{ width: '64%', background: targetOn('progress') ? accent : muted }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              className="absolute inset-0"
              style={
                s.background.lockScreenImage
                  ? { backgroundImage: `url("${s.background.lockScreenImage}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
                  : { background: p.bg }
              }
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ color: s.background.lockScreenImage ? '#fff' : text, fontFamily: `${f.uiFont}, sans-serif` }}>
              <div style={{ fontSize: 36, lineHeight: 1 }}>09:41</div>
              <div className="mt-1" style={{ fontSize: (11 * f.textScale) / 100 }}>
                {s.background.lockScreenImage ? 'Sunday' : 'No lock screen image'}
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
