import { useRef } from 'react';

import { RadioTower, Search, SearchX } from 'lucide-react';
import { useSearchParams } from 'react-router';

import { DeviceList } from '@/components/DeviceList';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { ErrorState, LoadingState } from '@/components/QueryState';
import { parseStatus, StatusTabs } from '@/components/StatusTabs';
import { countByStatus, filterDevices } from '@/domain/devices';
import { useDashboard } from '@/hooks/useDashboard';
import { usePageTitle } from '@/hooks/usePageTitle';

export function DevicesPage() {
  const { data, now, isError, retry } = useDashboard();
  // Search and filter live in the URL, so they survive reload and can be shared.
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  usePageTitle('Devices');
  const query = params.get('q') ?? '';
  const status = parseStatus(params.get('status'));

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

  const rows = data ? filterDevices(data.rows, query, status) : [];
  const counts = data && {
    all: data.rows.length,
    ...countByStatus(data.rows.map((row) => row.connectivity)),
  };

  let content;
  if (data?.rows.length === 0) {
    content = <EmptyState icon={RadioTower} title="No devices are registered yet." />;
  } else if (rows.length === 0) {
    content = (
      <EmptyState icon={SearchX} title="No devices match your search and filter.">
        <button
          type="button"
          onClick={() => {
            setParams({}, { replace: true });
            search.current?.focus();
          }}
          className="mt-3 rounded-lg px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-soft"
        >
          Clear filters
        </button>
      </EmptyState>
    );
  } else {
    content = <DeviceList rows={rows} now={now} />;
  }

  return (
    <>
      <PageHeader title="Devices" description="Every registered device and its latest reading." />
      {data ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
            <label className="relative min-w-0 flex-1 basis-64">
              <span className="sr-only">Search devices</span>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
              />
              <input
                ref={search}
                type="search"
                value={query}
                onChange={(event) => setParam('q', event.target.value)}
                placeholder="Search by name, ID or site"
                className="w-full rounded-xl border border-line bg-white py-2.5 pr-3 pl-9 text-sm placeholder:text-muted"
              />
            </label>
            <StatusTabs
              value={status}
              counts={counts}
              onChange={(value) => setParam('status', value)}
            />
          </div>
          <output className="sr-only">{rows.length} devices shown</output>
          {content}
        </div>
      ) : isError ? (
        <ErrorState onRetry={retry} />
      ) : (
        <LoadingState />
      )}
    </>
  );
}
