import type { MonitoringConfig } from '@/domain/config';
import type { ConnectivityStatus, Device } from '@/domain/types';

export function deriveStatus(
  device: Device,
  now: number,
  config: MonitoringConfig
): ConnectivityStatus {
  if (device.status === 'offline' || device.lastSeenAt === null) return 'offline';

  const lastSeen = Date.parse(device.lastSeenAt);
  if (Number.isNaN(lastSeen)) return 'offline';

  // A slightly future timestamp (clock skew) gives a negative age: still online.
  const age = now - lastSeen;
  if (age >= config.offlineAfterMs) return 'offline';
  if (age >= config.staleAfterMs) return 'stale';
  return 'online';
}
