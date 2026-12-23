import { memo } from 'react';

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
  alertCount: number;
}

function describeReading(reading: DeviceRow['latest']): string {
  const value = formatReading(reading);
  // pH values already carry their name.
  if (!reading || reading.parameter === 'ph') return value;
  return `${PARAMETER_LABELS[reading.parameter]}: ${value}`;
}

function toItem(row: DeviceRow, now: number): ItemProps {
  return {
    id: row.id,
    name: row.name,
    site: row.site,
    status: row.connectivity,
    lastSeen: row.lastSeenAt === null ? 'Never' : formatRelativeTime(row.lastSeenAt, now),
    reading: describeReading(row.latest),
    alertCount: row.alertCount,
  };
}

function NameCell({ id, name, alertCount }: ItemProps) {
  return (
    <>
      <Link to={`/devices/${id}`} className="font-medium underline">
        {name}
      </Link>
      <span className="block text-xs text-slate-600">{id}</span>
      {alertCount > 0 && (
        <span className="mt-1 block text-xs font-semibold text-red-800">
          <span aria-hidden="true">▲ </span>
          {alertCount} {alertCount === 1 ? 'alert' : 'alerts'}
        </span>
      )}
    </>
  );
}

const TableRow = memo(function TableRow(item: ItemProps) {
  return (
    <tr>
      <th scope="row" className="p-3 text-left font-normal">
        <NameCell {...item} />
      </th>
      <td className="p-3">{item.site}</td>
      <td className="p-3">
        <StatusBadge status={item.status} />
      </td>
      <td className="p-3">{item.lastSeen}</td>
      <td className="p-3">{item.reading}</td>
    </tr>
  );
});

const Card = memo(function Card(item: ItemProps) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <NameCell {...item} />
        </div>
        <StatusBadge status={item.status} />
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-slate-600">Site</dt>
        <dd>{item.site}</dd>
        <dt className="text-slate-600">Last seen</dt>
        <dd>{item.lastSeen}</dd>
        <dt className="text-slate-600">Latest</dt>
        <dd>{item.reading}</dd>
      </dl>
    </li>
  );
});

export function DeviceList({ rows, now }: { rows: DeviceRow[]; now: number }) {
  const items = rows.map((row) => toItem(row, now));

  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Registered devices</caption>
          <thead className="border-b border-slate-200 bg-slate-100 text-left">
            <tr>
              {['Device', 'Site', 'Status', 'Last seen', 'Latest reading'].map((heading) => (
                <th key={heading} scope="col" className="p-3 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.map((item) => (
              <TableRow key={item.id} {...item} />
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <Card key={item.id} {...item} />
        ))}
      </ul>
    </>
  );
}
