import { useQuery } from '@tanstack/react-query';

import { useApi } from '@/state/api';

export const queryKeys = {
  devices: ['devices'] as const,
  readings: ['readings'] as const,
};

export function useDevices() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.devices, queryFn: ({ signal }) => api.getDevices(signal) });
}

export function useReadings() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.readings,
    queryFn: ({ signal }) => api.getReadings(signal),
  });
}
