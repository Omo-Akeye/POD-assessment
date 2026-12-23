import { ApiError, type DeviceApi, type LiveUpdate } from '@/data/api';
import { buildHistory, DEVICE_SEEDS, sampleValue } from '@/data/fixtures';
import { parseDevices, parseReadings } from '@/data/schemas';

export interface MockOptions {
  latencyMs: number;
  /** 0 to 1: the chance that a request fails. */
  failureRate: number;
  intervalMs: number;
}

/** Oldest readings are dropped beyond this, so a long session does not grow forever. */
const MAX_STORED = 20_000;

/** Sent with the history to show that bad records are rejected at the boundary. */
const MALFORMED = [
  { deviceId: 'POD-001', parameter: 'ph', value: 'n/a', unit: 'pH', recordedAt: 'yesterday' },
  null,
];

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function createMockDeviceApi({
  latencyMs,
  failureRate,
  intervalMs,
}: MockOptions): DeviceApi {
  const startedAt = Date.now();
  let history = buildHistory(DEVICE_SEEDS, startedAt);
  const lastSeen = new Map<string, string | null>(
    DEVICE_SEEDS.map(({ id, silentForMs }) => [
      id,
      silentForMs === null ? null : new Date(startedAt - silentForMs).toISOString(),
    ])
  );

  const listeners = new Set<(update: LiveUpdate) => void>();
  let timer: ReturnType<typeof setInterval> | undefined;
  let firstTick: ReturnType<typeof setTimeout> | undefined;

  async function respond(signal?: AbortSignal) {
    await delay(latencyMs, signal);
    if (Math.random() < failureRate) throw new ApiError('The device service did not respond');
  }

  function tick() {
    const now = Date.now();
    const recordedAt = new Date(now).toISOString();
    // Only devices that were reporting at start-up keep reporting.
    const active = DEVICE_SEEDS.map((device, index) => ({ device, index })).filter(
      ({ device }) => device.silentForMs === 0
    );

    const readings = parseReadings(
      active.flatMap(({ device, index }) =>
        device.signals.map((signal) => ({
          deviceId: device.id,
          parameter: signal.parameter,
          unit: signal.unit,
          value: sampleValue(signal, now, index),
          recordedAt,
        }))
      )
    );
    const seen = active.map(({ device }) => ({ deviceId: device.id, lastSeenAt: recordedAt }));

    history = [...history, ...readings].slice(-MAX_STORED);
    for (const { deviceId, lastSeenAt } of seen) lastSeen.set(deviceId, lastSeenAt);
    for (const listener of listeners) listener({ readings, seen });
  }

  return {
    async getDevices(signal) {
      await respond(signal);
      return parseDevices(
        DEVICE_SEEDS.map(({ id, name, site, status, firmwareVersion }) => ({
          id,
          name,
          site,
          status,
          firmwareVersion,
          lastSeenAt: lastSeen.get(id) ?? null,
        }))
      );
    },

    async getReadings(signal) {
      await respond(signal);
      return parseReadings([...history, ...MALFORMED]);
    },

    subscribe(listener) {
      listeners.add(listener);
      if (timer === undefined) {
        // Like a real stream, send current values as soon as someone connects.
        firstTick = setTimeout(tick, 0);
        timer = setInterval(tick, intervalMs);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          clearTimeout(firstTick);
          clearInterval(timer);
          timer = undefined;
        }
      };
    },
  };
}
