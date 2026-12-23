import type { DeviceApi } from '@/data/api';
import { readNumber } from '@/data/env';
import { createMockDeviceApi } from '@/data/mockApi';

/** Swap this line for a real implementation when there is a backend. */
export const deviceApi: DeviceApi = createMockDeviceApi({
  latencyMs: readNumber(import.meta.env.VITE_MOCK_LATENCY_MS, 600, 0),
  failureRate: readNumber(import.meta.env.VITE_MOCK_FAILURE_RATE, 0, 0, 1),
  intervalMs: readNumber(import.meta.env.VITE_LIVE_INTERVAL_MS, 5000, 500),
});
