import type { Device, Reading } from '@/domain/types';

export interface LiveUpdate {
  readings: Reading[];
  /** Devices heard from in this update. */
  seen: { deviceId: string; lastSeenAt: string }[];
}

/**
 * The only way the UI reaches data. A real backend replaces the mock by implementing this.
 * Alerts are not fetched: they are derived in the browser from devices and readings.
 */
export interface DeviceApi {
  getDevices(signal?: AbortSignal): Promise<Device[]>;
  /** Recent history for every device. */
  getReadings(signal?: AbortSignal): Promise<Reading[]>;
  /** Streams new data until the returned function is called. */
  subscribe(listener: (update: LiveUpdate) => void): () => void;
}

export class ApiError extends Error {
  override name = 'ApiError';
}
