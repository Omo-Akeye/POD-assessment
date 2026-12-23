import { type MonitoringConfig, PARAMETER_LABELS, type Threshold } from '@/domain/config';
import { groupSeries } from '@/domain/series';
import { deriveStatus } from '@/domain/status';
import type { Alert, Device, Parameter, Reading } from '@/domain/types';

type Breach = 'below' | 'above';

export function findBreach(reading: Reading, threshold: Threshold): Breach | null {
  if (reading.unit !== threshold.unit) return null;
  if (threshold.min !== undefined && reading.value < threshold.min) return 'below';
  if (threshold.max !== undefined && reading.value > threshold.max) return 'above';
  return null;
}

function connectivityAlert(
  device: Device,
  now: number,
  config: MonitoringConfig
): Omit<Alert, 'acknowledged'> | null {
  const status = deriveStatus(device, now, config);
  if (status === 'online') return null;

  const lastSeen = device.lastSeenAt === null ? NaN : Date.parse(device.lastSeenAt);
  const limit = status === 'stale' ? config.staleAfterMs : config.offlineAfterMs;
  const minutes = Math.round(limit / 60_000);

  let message = 'Device has no valid last-seen time';
  let createdAt: string | null = null;
  if (now - lastSeen >= limit) {
    message = `No data received for over ${minutes} minutes`;
    createdAt = new Date(lastSeen + limit).toISOString();
  } else if (!Number.isNaN(lastSeen)) {
    // The platform marked it offline before our time limit passed.
    message = 'Device is reported offline';
    createdAt = new Date(lastSeen).toISOString();
  }

  return {
    id: `${device.id}:${status}:${device.lastSeenAt ?? 'never'}`,
    deviceId: device.id,
    kind: status,
    severity: status === 'offline' ? 'critical' : 'warning',
    message,
    createdAt,
  };
}

/** Alerts on the latest reading only, dated from the start of the unbroken breach. */
function thresholdAlert(
  deviceId: string,
  parameter: Parameter,
  series: readonly Reading[],
  threshold: Threshold
): Omit<Alert, 'acknowledged'> | null {
  const latest = series.at(-1);
  if (!latest) return null;
  const breach = findBreach(latest, threshold);
  if (!breach) return null;

  let first = latest;
  for (let i = series.length - 2; i >= 0; i--) {
    if (findBreach(series[i], threshold) !== breach) break;
    first = series[i];
  }

  const limit = breach === 'below' ? threshold.min : threshold.max;
  return {
    id: `${deviceId}:${parameter}:${breach}:${first.recordedAt}`,
    deviceId,
    kind: 'threshold',
    severity: 'warning',
    message: `${PARAMETER_LABELS[parameter]} is ${latest.value} ${latest.unit}, ${breach} the limit of ${limit} ${threshold.unit}`,
    createdAt: first.recordedAt,
  };
}

/** Critical first, then newest first. */
export function deriveAlerts(
  devices: readonly Device[],
  readings: readonly Reading[],
  now: number,
  config: MonitoringConfig,
  acknowledgedIds: ReadonlySet<string> = new Set()
): Alert[] {
  const groups = groupSeries(readings);
  const found: Omit<Alert, 'acknowledged'>[] = [];

  for (const device of devices) {
    const connectivity = connectivityAlert(device, now, config);
    if (connectivity) found.push(connectivity);

    for (const [parameter, series] of groups.get(device.id) ?? []) {
      const threshold = config.thresholds[parameter];
      if (!threshold) continue;
      const alert = thresholdAlert(device.id, parameter, series, threshold);
      if (alert) found.push(alert);
    }
  }

  return found
    .map((alert) => ({ ...alert, acknowledged: acknowledgedIds.has(alert.id) }))
    .toSorted(
      (a, b) =>
        Number(b.severity === 'critical') - Number(a.severity === 'critical') ||
        (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
    );
}
