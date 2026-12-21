import React from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageStateBoundary } from '../../components/layout/DevStatePanel';
import { NavCard, StatTile } from '../../components/data';
import { ROUTE_GROUPS } from '../../routes.config';

export function SectionLanding({
  groupId,
  subtitle,
  stats,
  hero,
  cardLayout = 'grid',
}: {
  groupId: string;
  subtitle: string;
  stats?: { label: string; value: string; sublabel?: string; delta?: string; deltaTone?: 'good' | 'bad' | 'neutral'; deltaCaption?: string }[];
  hero?: React.ReactNode;
  cardLayout?: 'grid' | 'list';
}) {
  const group = ROUTE_GROUPS.find((g) => g.id === groupId);
  if (!group) return null;

  return (
    <div className="space-y-6">
      <PageHeader kicker={group.label.toUpperCase()} title={group.label} subtitle={subtitle} />
      <PageStateBoundary>
        <div className="space-y-6">
          {hero}
          <div className={cardLayout === 'list' ? 'flex flex-col gap-3' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavCard
                  key={item.id}
                  icon={<Icon size={18} />}
                  title={item.label}
                  description={item.description}
                  summary={item.summary}
                  to={item.path}
                />
              );
            })}
          </div>
          {stats && stats.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="font-mono-label">Summary</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((st) => (
                  <StatTile key={st.label} {...st} />
                ))}
              </div>
            </div>
          )}
        </div>
      </PageStateBoundary>
    </div>
  );
}
