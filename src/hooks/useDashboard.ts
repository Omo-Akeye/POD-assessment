import { useMemo } from 'react';

import { deriveAlerts } from '@/domain/alerts';
import { DEFAULT_CONFIG } from '@/domain/config';
import { buildDeviceRows } from '@/domain/rows';
import { useDevices, useReadings } from '@/hooks/queries';
import { useAcknowledged } from '@/state/acknowledged';
import { useLiveFeed } from '@/state/live';

/** Joins the two requests and derives what the pages show. */
export function useDashboard() {
  const devices = useDevices();
  const readings = useReadings();
  const { now } = useLiveFeed();
  const { ids } = useAcknowledged();

  const data = useMemo(() => {
    if (!devices.data || !readings.data) return null;
    const alerts = deriveAlerts(devices.data, readings.data, now, DEFAULT_CONFIG, ids);
    const rows = buildDeviceRows(devices.data, readings.data, alerts, now, DEFAULT_CONFIG);
    return { alerts, rows };
  }, [devices.data, readings.data, now, ids]);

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
