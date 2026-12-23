import type { SiteSummary } from '@/domain/devices';
import type { ConnectivityStatus } from '@/domain/types';

const SEGMENTS: { status: ConnectivityStatus; label: string; className: string }[] = [
  { status: 'online', label: 'Online', className: 'bg-online' },
  { status: 'stale', label: 'Stale', className: 'bg-stale' },
  { status: 'offline', label: 'Offline', className: 'bg-offline' },
];

/** Online, stale and offline devices at each site. Every count is also written out. */
export function FleetHealth({ sites }: { sites: SiteSummary[] }) {
  return (
    <>
      <ul aria-hidden="true" className="mb-5 flex flex-wrap gap-4 text-xs text-muted">
        {SEGMENTS.map(({ status, label, className }) => (
          <li key={status} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${className}`} />
            {label}
          </li>
        ))}
      </ul>
      <ul className="space-y-5">
        {sites.map(({ site, total, counts }) => (
          <li key={site}>
            <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{site}</span>
              <span className="text-muted">
                {counts.online} of {total} online
              </span>
            </div>
            <div aria-hidden="true" className="flex h-2 gap-0.5">
              {SEGMENTS.filter(({ status }) => counts[status] > 0).map(
                ({ status, label, className }) => (
                  <span
                    key={status}
                    title={`${label}: ${counts[status]}`}
                    style={{ flexGrow: counts[status] }}
                    className={`rounded-xs first:rounded-l-full last:rounded-r-full ${className}`}
                  />
                )
              )}
            </div>
            {total > counts.online && (
              <p className="mt-1.5 text-xs text-muted">
                {[
                  counts.stale > 0 && `${counts.stale} stale`,
                  counts.offline > 0 && `${counts.offline} offline`,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
