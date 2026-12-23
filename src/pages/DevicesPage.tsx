import { startTransition, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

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
  const [pending, setPending] = useState<string | null>(null);
  const draft = pending ?? query;
  const status = parseStatus(params.get('status'));

  function setParam(key: 'q' | 'status', value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value && !(key === 'status' && value === 'all')) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  // The router updates the URL in a transition. Dropping the draft in one too keeps the
  // input from showing the old search in between.
  function releaseDraft() {
    startTransition(() => setPending(null));
  }

  // Read the latest status without restarting the timer when a tab changes.
  const commitSearch = useEffectEvent(() => {
    setParam('q', draft);
    releaseDraft();
  });

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(commitSearch, 300);
    return () => clearTimeout(timer);
  }, [pending]);

  const rows = useMemo(
    () => (data ? filterDevices(data.rows, query, status) : []),
    [data, query, status]
  );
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
            setPending('');
            setParams({}, { replace: true });
            releaseDraft();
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
                value={draft}
                onChange={(event) => {
                  const value = event.target.value;
                  setPending(value);
                  if (!value) {
                    setParam('q', '');
                    releaseDraft();
                  }
                }}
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
