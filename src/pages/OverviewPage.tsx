import { Link } from 'react-router';

import { AlertList } from '@/components/AlertList';
import { ErrorState, LoadingState } from '@/components/QueryState';
import { countByStatus } from '@/domain/devices';
import { useDashboard } from '@/hooks/useDashboard';
import { useAcknowledged } from '@/state/acknowledged';

export function OverviewPage() {
  const { data, now, isError, retry } = useDashboard();
  const { acknowledge } = useAcknowledged();

  let content = isError ? <ErrorState onRetry={retry} /> : <LoadingState />;

  if (data) {
    const counts = countByStatus(data.rows.map((row) => row.connectivity));
    const cards = [
      { label: 'Total devices', value: data.rows.length, to: '/devices' },
      { label: 'Online', value: counts.online, to: '/devices?status=online' },
      { label: 'Stale', value: counts.stale, to: '/devices?status=stale' },
      { label: 'Offline', value: counts.offline, to: '/devices?status=offline' },
      {
        label: 'Alerts needing attention',
        value: data.alerts.filter((a) => !a.acknowledged).length,
        to: '#alerts',
      },
    ];

    content = (
      <>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {cards.map((card) => (
            <li key={card.label}>
              <Link
                to={card.to}
                className="block h-full rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <span className="block text-sm text-slate-600">{card.label}</span>
                <span className="block text-3xl font-bold">{card.value}</span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 id="alerts" className="mt-8 mb-3 text-lg font-semibold">
          Alerts
        </h2>
        <AlertList
          alerts={data.alerts}
          deviceNames={new Map(data.rows.map((row) => [row.id, row.name]))}
          now={now}
          onAcknowledge={acknowledge}
        />
      </>
    );
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Overview</h1>
      {content}
    </>
  );
}
