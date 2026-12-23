import { useState } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router';

import { Layout } from '@/components/Layout';
import type { DeviceApi } from '@/data/api';
import { DeviceDetailPage } from '@/pages/DeviceDetailPage';
import { DevicesPage } from '@/pages/DevicesPage';
import { OverviewPage } from '@/pages/OverviewPage';
import { AcknowledgedProvider } from '@/state/acknowledged';
import { ApiContext } from '@/state/api';
import { LiveFeedProvider } from '@/state/live';

export function App({ api }: { api: DeviceApi }) {
  // The live feed keeps the cache current, so it never goes stale on its own.
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: 1 } } })
  );

  return (
    <ApiContext value={api}>
      <QueryClientProvider client={queryClient}>
        <LiveFeedProvider>
          <AcknowledgedProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<OverviewPage />} />
                <Route path="devices" element={<DevicesPage />} />
                <Route path="devices/:deviceId" element={<DeviceDetailPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </AcknowledgedProvider>
        </LiveFeedProvider>
      </QueryClientProvider>
    </ApiContext>
  );
}
