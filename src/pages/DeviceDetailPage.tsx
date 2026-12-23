import { lazy, Suspense, useMemo } from 'react';

import { Link, useParams, useSearchParams } from 'react-router';

import { AlertList } from '@/components/AlertList';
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
    <Link to="/devices" className="text-sm underline">
      ← Back to devices
    </Link>
  );

  if (!data) return isError ? <ErrorState onRetry={retry} /> : <LoadingState />;

  const device = data.rows.find((row) => row.id === deviceId);
  if (!device) {
    return (
      <>
        {back}
        <h1 className="mt-3 text-2xl font-bold">Device not found</h1>
        <p>There is no device with the ID {deviceId}.</p>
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
    ['Device ID', device.id],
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
      <div className="mt-3 mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{device.name}</h1>
        <StatusBadge status={device.connectivity} />
      </div>

      <dl className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        {details.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-slate-600">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Alerts</h2>
      <AlertList
        alerts={data.alerts.filter((a) => a.deviceId === device.id)}
        deviceNames={new Map([[device.id, device.name]])}
        now={now}
        onAcknowledge={acknowledge}
      />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Latest readings</h2>
      {latest.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6">
          This device has not sent any readings.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {latest.map((reading) => (
            <li key={reading.parameter} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-600">{PARAMETER_LABELS[reading.parameter]}</p>
              <p className="text-2xl font-bold">{formatReading(reading)}</p>
              <p className="text-xs text-slate-600">
                {formatRelativeTime(reading.recordedAt, now)}
              </p>
              {isOutsideLimit(reading) && (
                <p className="mt-1 text-xs font-semibold text-red-800">▲ Outside limit</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {selected && chart && (
        <section aria-labelledby="history" className="mt-8">
          <h2 id="history" className="mb-3 text-lg font-semibold">
            Last 2 hours
          </h2>
          <fieldset className="mb-3 flex flex-wrap gap-2">
            <legend className="sr-only">Parameter to chart</legend>
            {latest.map(({ parameter }) => (
              <button
                key={parameter}
                type="button"
                aria-pressed={parameter === selected.parameter}
                onClick={() => setParams({ parameter }, { replace: true })}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white"
              >
                {PARAMETER_LABELS[parameter]}
              </button>
            ))}
          </fieldset>

          {values.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-white p-6">
              No readings in the last 2 hours.
            </p>
          ) : (
            <figure className="rounded-lg border border-slate-200 bg-white p-3">
              <figcaption className="mb-2 text-sm text-slate-700">
                {PARAMETER_LABELS[selected.parameter]} in {chart.unit}: lowest {Math.min(...values)}
                , highest {Math.max(...values)}. Breaks in the line are missing data.
                {chart.excluded > 0 && ` ${chart.excluded} readings in another unit are not shown.`}
              </figcaption>
              <Suspense
                fallback={<div className="h-75 rounded bg-slate-100 motion-safe:animate-pulse" />}
              >
                <TelemetryChart
                  points={chart.points}
                  unit={chart.unit}
                  threshold={DEFAULT_CONFIG.thresholds[selected.parameter]}
                  from={now - WINDOW_MS}
                  to={now}
                />
              </Suspense>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer underline">
                  Show recent values as a table
                </summary>
                <table className="mt-2 w-full max-w-sm">
                  <caption className="sr-only">
                    Recent {PARAMETER_LABELS[selected.parameter]} readings, newest first
                  </caption>
                  <thead className="text-left">
                    <tr>
                      <th scope="col">Time</th>
                      <th scope="col">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chart.readings
                      .slice(-TABLE_ROWS)
                      .toReversed()
                      .map((reading) => (
                        <tr key={reading.recordedAt}>
                          <td>{new Date(reading.recordedAt).toLocaleTimeString('en-GB')}</td>
                          <td>{formatReading(reading)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </details>
            </figure>
          )}
        </section>
      )}
    </>
  );
}
