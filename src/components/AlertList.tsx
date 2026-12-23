import { Link } from 'react-router';

import { formatRelativeTime } from '@/domain/format';
import type { Alert } from '@/domain/types';

interface Props {
  alerts: Alert[];
  deviceNames: ReadonlyMap<string, string>;
  now: number;
  onAcknowledge: (id: string) => void;
}

export function AlertList({ alerts, deviceNames, now, onAcknowledge }: Props) {
  if (alerts.length === 0) {
    return <p className="rounded-lg border border-slate-200 bg-white p-6">No alerts right now.</p>;
  }

  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {alerts.map((alert) => {
        const name = deviceNames.get(alert.deviceId) ?? alert.deviceId;
        const critical = alert.severity === 'critical';
        return (
          <li key={alert.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <span
              className={`w-20 text-xs font-bold uppercase ${critical ? 'text-red-800' : 'text-amber-800'}`}
            >
              {alert.severity}
            </span>
            <div className="min-w-0 flex-1 basis-60">
              <Link to={`/devices/${alert.deviceId}`} className="font-medium underline">
                {name}
              </Link>
              <p className="text-sm text-slate-700">{alert.message}</p>
              <p className="text-xs text-slate-600">
                {alert.createdAt ? (
                  <>
                    Since{' '}
                    <time dateTime={alert.createdAt}>
                      {new Date(alert.createdAt).toLocaleString('en-GB')}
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
              aria-label={`${alert.acknowledged ? 'Acknowledged' : 'Acknowledge'} alert for ${name}: ${alert.message}`}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 aria-disabled:cursor-default aria-disabled:border-transparent aria-disabled:text-slate-600 aria-disabled:hover:bg-transparent"
            >
              {alert.acknowledged ? 'Acknowledged' : 'Acknowledge'}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
