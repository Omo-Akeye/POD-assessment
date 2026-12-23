import { CircleCheck, Clock, Gauge, type LucideIcon, WifiOff } from 'lucide-react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/EmptyState';
import { formatRelativeTime } from '@/domain/format';
import type { Alert, AlertKind } from '@/domain/types';

const ICONS: Record<AlertKind, LucideIcon> = {
  offline: WifiOff,
  stale: Clock,
  threshold: Gauge,
};

interface Props {
  alerts: Alert[];
  /** Leave out on a device's own page, where its name is already the heading. */
  deviceNames?: ReadonlyMap<string, string>;
  now: number;
  onAcknowledge: (id: string) => void;
}

export function AlertList({ alerts, deviceNames, now, onAcknowledge }: Props) {
  if (alerts.length === 0) return <EmptyState icon={CircleCheck} title="No alerts right now" />;

  return (
    <ul className="divide-y divide-line">
      {alerts.map((alert) => {
        const Icon = ICONS[alert.kind];
        const name = deviceNames && (deviceNames.get(alert.deviceId) ?? alert.deviceId);
        const tone =
          alert.severity === 'critical'
            ? 'bg-offline-soft text-offline-text'
            : 'bg-stale-soft text-stale-text';
        return (
          <li key={alert.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}>
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1 basis-48">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {name && (
                  <Link to={`/devices/${alert.deviceId}`} className="font-semibold hover:underline">
                    {name}
                  </Link>
                )}
                <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${tone}`}>
                  {alert.severity === 'critical' ? 'Critical' : 'Warning'}
                </span>
              </p>
              <p className="mt-0.5 text-sm">{alert.message}</p>
              <p className="mt-0.5 text-xs text-muted">
                {alert.createdAt ? (
                  <>
                    Since{' '}
                    <time dateTime={alert.createdAt}>
                      {new Date(alert.createdAt).toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>{' '}
                    ({formatRelativeTime(alert.createdAt, now)})
                  </>
                ) : (
                  'Start time unknown'
                )}
              </p>
            </div>
            {/* The button stays after use, so keyboard focus is not lost. */}
            <button
              type="button"
              aria-disabled={alert.acknowledged}
              onClick={() => !alert.acknowledged && onAcknowledge(alert.id)}
              aria-label={`${alert.acknowledged ? 'Acknowledged' : 'Acknowledge'} alert${name ? ` for ${name}` : ''}: ${alert.message}`}
              className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium transition hover:border-brand hover:text-brand aria-disabled:cursor-default aria-disabled:border-transparent aria-disabled:text-muted"
            >
              {alert.acknowledged ? 'Acknowledged' : 'Acknowledge'}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
