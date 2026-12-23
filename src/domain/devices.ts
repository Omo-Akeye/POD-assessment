import type { ConnectivityStatus, Device } from '@/domain/types';

export type StatusFilter = ConnectivityStatus | 'all';

interface Searchable {
  id: string;
  name: string;
  site: string;
  connectivity: ConnectivityStatus;
}

export function filterDevices<T extends Searchable>(
  devices: readonly T[],
  query: string,
  status: StatusFilter
): T[] {
  const needle = query.trim().toLowerCase();
  return devices.filter(
    (device) =>
      (status === 'all' || device.connectivity === status) &&
      [device.id, device.name, device.site].some((text) => text.toLowerCase().includes(needle))
  );
}

export function countByStatus(
  statuses: readonly ConnectivityStatus[]
): Record<ConnectivityStatus, number> {
  const counts = { online: 0, stale: 0, offline: 0 };
  for (const status of statuses) counts[status]++;
  return counts;
}

export interface SiteSummary {
  site: string;
  total: number;
  counts: Record<ConnectivityStatus, number>;
}

/** Sites with the most devices not online come first. */
export function summariseSites(
  devices: readonly { site: string; connectivity: ConnectivityStatus }[]
): SiteSummary[] {
  const bySite = new Map<string, ConnectivityStatus[]>();
  for (const { site, connectivity } of devices) {
    bySite.set(site, [...(bySite.get(site) ?? []), connectivity]);
  }
  return [...bySite]
    .map(([site, statuses]) => ({
      site,
      total: statuses.length,
      counts: countByStatus(statuses),
    }))
    .toSorted((a, b) => b.total - b.counts.online - (a.total - a.counts.online));
}

/** Moves last-seen times forward only, so a late event cannot make a device look stale. */
export function applyLastSeen(
  devices: readonly Device[],
  seen: readonly { deviceId: string; lastSeenAt: string }[]
): Device[] {
  const newest = new Map<string, string>();
  for (const { deviceId, lastSeenAt } of seen) {
    // Timestamps are normalised to UTC when they arrive, so they compare as text.
    if (lastSeenAt > (newest.get(deviceId) ?? '')) newest.set(deviceId, lastSeenAt);
  }
  return devices.map((device) => {
    const lastSeenAt = newest.get(device.id);
    return lastSeenAt && lastSeenAt > (device.lastSeenAt ?? '')
      ? { ...device, lastSeenAt }
      : device;
  });
}
