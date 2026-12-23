import { useMemo } from 'react';

import { deriveAlerts } from '@/domain/alerts';
import { DEFAULT_CONFIG } from '@/domain/config';
import { buildDeviceRows } from '@/domain/rows';
import { groupSeries } from '@/domain/series';
import { useDevices, useReadings } from '@/hooks/queries';
import { useAcknowledged } from '@/state/acknowledged';
import { useLiveFeed } from '@/state/live';

/** Joins the two requests and derives what the pages show. */
export function useDashboard() {
  const devices = useDevices();
  const readings = useReadings();
  const { now } = useLiveFeed();
  const { ids } = useAcknowledged();

  // Grouping is the costly step, so it runs only when readings change, not on every clock tick.
  const series = useMemo(() => readings.data && groupSeries(readings.data), [readings.data]);

  const data = useMemo(() => {
    if (!devices.data || !series) return null;
    const alerts = deriveAlerts(devices.data, series, now, DEFAULT_CONFIG, ids);
    const rows = buildDeviceRows(devices.data, series, alerts, now, DEFAULT_CONFIG);
    return { alerts, rows, series };
  }, [devices.data, series, now, ids]);

  return {
    data,
    now,
    isError: !data && (devices.isError || readings.isError),
    retry: () => {
      void devices.refetch();
      void readings.refetch();
    },
  };
}
