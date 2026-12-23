import { findBreach } from '@/domain/alerts';
import type { MonitoringConfig } from '@/domain/config';
import type { SeriesByDevice } from '@/domain/series';
import { deriveStatus } from '@/domain/status';
import type { Alert, ConnectivityStatus, Device, Reading } from '@/domain/types';

export interface DeviceRow extends Device {
  connectivity: ConnectivityStatus;
  latest: Reading | null;
  /** Unacknowledged alerts. */
  alertCount: number;
}

export function buildDeviceRows(
  devices: readonly Device[],
  series: SeriesByDevice,
  alerts: readonly Alert[],
  now: number,
  config: MonitoringConfig
): DeviceRow[] {
  return devices.map((device) => {
    // The newest reading. Where several share a time, one outside its limit wins.
    let latest: Reading | null = null;
    for (const readings of series.get(device.id)?.values() ?? []) {
      const last = readings.at(-1);
      if (!last) continue;
      const threshold = config.thresholds[last.parameter];
      const breaching = threshold !== undefined && findBreach(last, threshold) !== null;
      if (
        !latest ||
        last.recordedAt > latest.recordedAt ||
        (breaching && last.recordedAt === latest.recordedAt)
      ) {
        latest = last;
      }
    }

    return {
      ...device,
      latest,
      connectivity: deriveStatus(device, now, config),
      alertCount: alerts.filter((a) => a.deviceId === device.id && !a.acknowledged).length,
    };
  });
}
