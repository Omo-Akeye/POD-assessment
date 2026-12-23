import { lazy, Suspense, useMemo } from 'react';

import { Activity, ArrowLeft, SearchX, TriangleAlert } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';

import { AlertList } from '@/components/AlertList';
import { EmptyState } from '@/components/EmptyState';
import { Panel } from '@/components/Panel';
import { ErrorState, LoadingState } from '@/components/QueryState';
import { StatusBadge } from '@/components/StatusBadge';
import { findBreach } from '@/domain/alerts';
import { buildChartSeries } from '@/domain/chart';
import { DEFAULT_CONFIG, PARAMETER_LABELS } from '@/domain/config';
import { formatReading, formatRelativeTime } from '@/domain/format';
import { groupSeries } from '@/domain/series';
import type { Parameter, Reading } from '@/domain/types';
import { useReadings } from '@/hooks/queries';
import { useDashboard } from '@/hooks/useDashboard';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAcknowledged } from '@/state/acknowledged';

/** The charting library is large, so it is only downloaded when a chart is shown. */
const TelemetryChart = lazy(() => import('@/components/TelemetryChart'));

const WINDOW_MS = 2 * 60 * 60_000;
/** History arrives every minute, so a longer silence than this is missing data. */
const MAX_GAP_MS = 3 * 60_000;
const TABLE_ROWS = 20;

function isOutsideLimit(reading: Reading): boolean {
  const threshold = DEFAULT_CONFIG.thresholds[reading.parameter];
  return threshold !== undefined && findBreach(reading, threshold) !== null;
}

export function DeviceDetailPage() {
  const { deviceId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { data, now, isError, retry } = useDashboard();
  const readings = useReadings();
  const { acknowledge } = useAcknowledged();
  usePageTitle(data?.rows.find((row) => row.id === deviceId)?.name ?? 'Device');

  const series = useMemo(
    () =>
      groupSeries((readings.data ?? []).filter((r) => r.deviceId === deviceId)).get(deviceId) ??
      new Map<Parameter, Reading[]>(),
    [readings.data, deviceId]
  );

  const back = (
    <Link
      to="/devices"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      Back to devices
    </Link>
  );

  if (!data) return isError ? <ErrorState onRetry={retry} /> : <LoadingState />;

  const device = data.rows.find((row) => row.id === deviceId);
  if (!device) {
    return (
      <>
        {back}
        <h1 className="mt-3 mb-6 text-2xl font-bold tracking-tight md:text-3xl">
          Device not found
        </h1>
        <div className="rounded-2xl border border-line bg-white">
          <EmptyState icon={SearchX} title={`There is no device with the ID ${deviceId}.`} />
        </div>
      </>
    );
  }

  const latest = [...series.values()].flatMap((values) => values.slice(-1));
  // Open on the parameter the URL asks for, else one with a problem, else the first.
  const selected =
    latest.find((r) => r.parameter === params.get('parameter')) ??
    latest.find(isOutsideLimit) ??
    latest[0];
  const chart =
    selected && buildChartSeries(series.get(selected.parameter)!, now, WINDOW_MS, MAX_GAP_MS);
  const values = chart?.readings.map((r) => r.value) ?? [];

  const details = [
    ['Site', device.site],
    ['Firmware', device.firmwareVersion],
    [
      'Last seen',
      device.lastSeenAt
        ? `${new Date(device.lastSeenAt).toLocaleString('en-GB')} (${formatRelativeTime(device.lastSeenAt, now)})`
        : 'Never',
    ],
  ];

  return (
    <>
      {back}
      <div className="mt-3 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{device.name}</h1>
          <StatusBadge status={device.connectivity} />
        </div>
        <p className="mt-1 text-muted">{device.id}</p>
      </div>

      <div className="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4 md:space-y-6">
          {selected && chart ? (
            <>
              <fieldset className="min-w-0">
                <legend className="mb-3 text-base font-semibold">Latest readings</legend>
                <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
                  {latest.map((reading) => (
                    <button
                      key={reading.parameter}
                      type="button"
                      aria-pressed={reading.parameter === selected.parameter}
                      onClick={() => setParams({ parameter: reading.parameter }, { replace: true })}
                      className="flex flex-col rounded-2xl border border-line bg-white p-4 text-left transition hover:border-brand/40 aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand"
                    >
                      <span className="text-sm text-muted">
                        {PARAMETER_LABELS[reading.parameter]}{' '}
                      </span>
                      <span className="mt-1 text-xl font-bold tracking-tight tabular-nums">
                        {formatReading(reading)}{' '}
                      </span>
                      <span className="mt-1 text-xs text-muted">
                        {formatRelativeTime(reading.recordedAt, now)}{' '}
                      </span>
                      {isOutsideLimit(reading) && (
                        <span className="mt-2 inline-flex items-center gap-1 self-start rounded-md bg-offline-soft px-1.5 py-0.5 text-xs font-semibold text-offline-text">
                          <TriangleAlert aria-hidden="true" className="size-3" />
                          Outside limit
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </fieldset>

              <Panel title={`${PARAMETER_LABELS[selected.parameter]}, last 2 hours`}>
                {values.length === 0 ? (
                  <EmptyState icon={Activity} title="No readings in the last 2 hours." />
                ) : (
                  <figure>
                    <figcaption className="mb-4 text-sm text-muted">
                      Lowest {Math.min(...values)}, highest {Math.max(...values)} {chart.unit}.
                      Breaks in the line are missing data.
                      {chart.excluded > 0 &&
                        ` ${chart.excluded} readings in another unit are not shown.`}
                    </figcaption>
                    <Suspense
                      fallback={
                        <div className="h-75 rounded-xl bg-canvas motion-safe:animate-pulse" />
                      }
                    >
                      <TelemetryChart
                        points={chart.points}
                        unit={chart.unit}
                        threshold={DEFAULT_CONFIG.thresholds[selected.parameter]}
                        from={now - WINDOW_MS}
                        to={now}
                      />
                    </Suspense>
                    <details className="mt-3 text-sm">
                      <summary className="cursor-pointer font-medium text-brand">
                        Show recent values as a table
                      </summary>
                      <table className="mt-3 w-full max-w-sm tabular-nums">
                        <caption className="sr-only">
                          Recent {PARAMETER_LABELS[selected.parameter]} readings, newest first
                        </caption>
                        <thead className="text-left text-muted">
                          <tr>
                            <th scope="col" className="py-1.5 font-medium">
                              Time
                            </th>
                            <th scope="col" className="py-1.5 font-medium">
                              Value
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {chart.readings
                            .slice(-TABLE_ROWS)
                            .toReversed()
                            .map((reading) => (
                              <tr key={reading.recordedAt}>
                                <td className="py-1.5">
                                  {new Date(reading.recordedAt).toLocaleTimeString('en-GB')}
                                </td>
                                <td className="py-1.5">{formatReading(reading)}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </details>
                  </figure>
                )}
              </Panel>
            </>
          ) : (
            <Panel title="Latest readings">
              <EmptyState icon={Activity} title="This device has not sent any readings." />
            </Panel>
          )}
        </div>

        <div className="min-w-0 space-y-4 md:space-y-6">
          <Panel title="Alerts" flush>
            <AlertList
              alerts={data.alerts.filter((a) => a.deviceId === device.id)}
              now={now}
              onAcknowledge={acknowledge}
            />
          </Panel>
          <Panel title="Device details">
            <dl className="space-y-3 text-sm">
              {details.map(([term, value]) => (
                <div key={term} className="flex justify-between gap-4">
                  <dt className="text-muted">{term}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
