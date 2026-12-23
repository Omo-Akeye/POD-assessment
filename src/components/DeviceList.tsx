import { memo } from 'react';

import { ChevronRight, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/StatusBadge';
import { PARAMETER_LABELS } from '@/domain/config';
import { formatReading, formatRelativeTime } from '@/domain/format';
import type { DeviceRow } from '@/domain/rows';
import type { ConnectivityStatus } from '@/domain/types';

/** Only strings and numbers, so memo can skip rows that have not visibly changed. */
interface ItemProps {
  id: string;
  name: string;
  site: string;
  status: ConnectivityStatus;
  lastSeen: string;
  reading: string;
  parameter: string;
  alertCount: number;
}

function toItem(row: DeviceRow, now: number): ItemProps {
  return {
    id: row.id,
    name: row.name,
    site: row.site,
    status: row.connectivity,
    lastSeen: row.lastSeenAt === null ? 'Never' : formatRelativeTime(row.lastSeenAt, now),
    reading: formatReading(row.latest),
    // pH values already carry their name.
    parameter:
      row.latest && row.latest.parameter !== 'ph' ? PARAMETER_LABELS[row.latest.parameter] : '',
    alertCount: row.alertCount,
  };
}

/** The link covers its whole row or card, so all of it can be clicked. */
function DeviceLink({ id, name }: { id: string; name: string }) {
  return (
    <Link to={`/devices/${id}`} className="font-semibold after:absolute after:inset-0">
      {name}
    </Link>
  );
}

function AlertCount({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-offline-soft px-1.5 py-0.5 text-xs font-semibold text-offline-text">
      <TriangleAlert aria-hidden="true" className="size-3" />
      {count} {count === 1 ? 'alert' : 'alerts'}
    </span>
  );
}

const TableRow = memo(function TableRow(item: ItemProps) {
  return (
    <tr className="group relative transition hover:bg-canvas">
      <th scope="row" className="px-5 py-3.5 text-left font-normal">
        <span className="flex flex-wrap items-center gap-2">
          <DeviceLink id={item.id} name={item.name} />
          <AlertCount count={item.alertCount} />
        </span>
        <span className="text-xs text-muted">{item.id}</span>
      </th>
      <td className="px-5 py-3.5 text-muted">{item.site}</td>
      <td className="px-5 py-3.5">
        <StatusBadge status={item.status} />
      </td>
      <td className="px-5 py-3.5">
        <span className="block font-semibold tabular-nums">{item.reading}</span>
        <span className="text-xs text-muted">{item.parameter}</span>
      </td>
      <td className="px-5 py-3.5 whitespace-nowrap text-muted">
        <span className="flex items-center justify-between gap-3">
          {item.lastSeen}
          <ChevronRight
            aria-hidden="true"
            className="size-4 transition group-hover:translate-x-0.5 group-hover:text-brand"
          />
        </span>
      </td>
    </tr>
  );
});

const Card = memo(function Card(item: ItemProps) {
  return (
    <li className="relative p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <DeviceLink id={item.id} name={item.name} />
          <p className="text-xs text-muted">
            {item.id} · {item.site}
          </p>
        </div>
        <StatusBadge status={item.status} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-lg font-bold tabular-nums">{item.reading}</p>
          <p className="text-xs text-muted">{item.parameter}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <AlertCount count={item.alertCount} />
          <p className="text-xs text-muted">Last seen: {item.lastSeen}</p>
        </div>
      </div>
    </li>
  );
});

const HEADINGS = ['Device', 'Site', 'Status', 'Latest reading', 'Last seen'];

export function DeviceList({ rows, now }: { rows: DeviceRow[]; now: number }) {
  const items = rows.map((row) => toItem(row, now));

  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Registered devices</caption>
          <thead className="border-b border-line bg-canvas text-left text-muted">
            <tr>
              {HEADINGS.map((heading) => (
                <th key={heading} scope="col" className="px-5 py-3 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <TableRow key={item.id} {...item} />
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line lg:hidden">
        {items.map((item) => (
          <Card key={item.id} {...item} />
        ))}
      </ul>
    </>
  );
}
