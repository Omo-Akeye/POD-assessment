import { BellRing, CircleCheck, Clock, RadioTower, WifiOff } from 'lucide-react';

import { AlertList } from '@/components/AlertList';
import { FleetHealth } from '@/components/FleetHealth';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { ErrorState, LoadingState } from '@/components/QueryState';
import { StatCard } from '@/components/StatCard';
import { DEFAULT_CONFIG } from '@/domain/config';
import { countByStatus, summariseSites } from '@/domain/devices';
import { useDashboard } from '@/hooks/useDashboard';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAcknowledged } from '@/state/acknowledged';

const minutes = (ms: number) => Math.round(ms / 60_000);

export function OverviewPage() {
  const { data, now, isError, retry } = useDashboard();
  const { acknowledge } = useAcknowledged();
  usePageTitle('Overview');

  let content = isError ? <ErrorState onRetry={retry} /> : <LoadingState />;

  if (data) {
    const counts = countByStatus(data.rows.map((row) => row.connectivity));
    const sites = summariseSites(data.rows);
    const openAlerts = data.alerts.filter((a) => !a.acknowledged).length;

    content = (
      <>
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-5">
          <StatCard
            label="Total devices"
            value={data.rows.length}
            caption={`Across ${sites.length} sites`}
            icon={RadioTower}
            tile="bg-brand-soft text-brand"
            to="/devices"
          />
          <StatCard
            label="Online"
            value={counts.online}
            caption="Reporting normally"
            icon={CircleCheck}
            tile="bg-online-soft text-online-text"
            to="/devices?status=online"
          />
          <StatCard
            label="Stale"
            value={counts.stale}
            caption={`Quiet for ${minutes(DEFAULT_CONFIG.staleAfterMs)}+ min`}
            icon={Clock}
            tile="bg-stale-soft text-stale-text"
            to="/devices?status=stale"
          />
          <StatCard
            label="Offline"
            value={counts.offline}
            caption={`Down, or quiet for ${minutes(DEFAULT_CONFIG.offlineAfterMs)}+ min`}
            icon={WifiOff}
            tile="bg-offline-soft text-offline-text"
            to="/devices?status=offline"
          />
          <div className="col-span-2 lg:col-span-1">
            <StatCard
              label="Active alerts"
              value={openAlerts}
              caption="Not yet acknowledged"
              icon={BellRing}
              tile="bg-canvas text-ink"
              to="#alerts"
            />
          </div>
        </div>

        {/* Read out by screen readers when live data changes the count. */}
        <output className="sr-only">{openAlerts} active alerts</output>

        <div className="mt-4 grid items-start gap-4 md:mt-6 md:gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title="Alerts" id="alerts" flush>
            <AlertList
              alerts={data.alerts}
              deviceNames={new Map(data.rows.map((row) => [row.id, row.name]))}
              now={now}
              onAcknowledge={acknowledge}
            />
          </Panel>
          <Panel title="Status by site">
            <FleetHealth sites={sites} />
          </Panel>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Overview"
        description="Monitor device connectivity, telemetry and active alerts."
      />
      {content}
    </>
  );
}
