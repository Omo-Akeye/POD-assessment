import { useRef } from 'react';

import { useSearchParams } from 'react-router';

import { DeviceList } from '@/components/DeviceList';
import { ErrorState, LoadingState } from '@/components/QueryState';
import { filterDevices, type StatusFilter } from '@/domain/devices';
import { useDashboard } from '@/hooks/useDashboard';
import { usePageTitle } from '@/hooks/usePageTitle';

const OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'online', label: 'Online' },
  { value: 'stale', label: 'Stale' },
  { value: 'offline', label: 'Offline' },
];

export function DevicesPage() {
  const { data, now, isError, retry } = useDashboard();
  // Search and filter live in the URL, so they survive reload and can be shared.
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  usePageTitle('Devices');
  const query = params.get('q') ?? '';
  const status = OPTIONS.find((o) => o.value === params.get('status'))?.value ?? 'all';

  function setParam(key: 'q' | 'status', value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value && value !== 'all') next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  let content = isError ? <ErrorState onRetry={retry} /> : <LoadingState />;

  if (data) {
    const rows = filterDevices(data.rows, query, status);

    if (data.rows.length === 0) {
      content = <p className="rounded-lg bg-white p-6">No devices are registered yet.</p>;
    } else if (rows.length === 0) {
      content = (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center">
          <p>No devices match your search and filter.</p>
          <button
            type="button"
            onClick={() => {
              setParams({}, { replace: true });
              search.current?.focus();
            }}
            className="mt-3 underline"
          >
            Clear filters
          </button>
        </div>
      );
    } else {
      content = <DeviceList rows={rows} now={now} />;
    }
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Devices</h1>
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="flex-1 basis-60 text-sm">
          <span className="mb-1 block font-medium">Search</span>
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(event) => setParam('q', event.target.value)}
            placeholder="Name, ID or site"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">Status</span>
          <select
            value={status}
            onChange={(event) => setParam('status', event.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2"
          >
            {OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {data && (
        <output className="sr-only">
          {filterDevices(data.rows, query, status).length} devices shown
        </output>
      )}
      {content}
    </>
  );
}
