import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, type LiveUpdate } from '@/data/api';
import { readNumber } from '@/data/env';
import { createMockDeviceApi } from '@/data/mockApi';
import { parseDevices, parseReadings } from '@/data/schemas';
import { deriveAlerts } from '@/domain/alerts';
import { DEFAULT_CONFIG } from '@/domain/config';
import { groupSeries } from '@/domain/series';

const NOW = Date.parse('2026-01-01T12:00:00.000Z');
const options = { latencyMs: 0, failureRate: 0, intervalMs: 1000 };

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Mock responses wait on a timer, so the fake clock has to be moved on. */
async function settle<T>(promise: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(0);
  return promise;
}

describe('schemas', () => {
  const reading = {
    deviceId: 'd1',
    parameter: 'ph',
    value: 7,
    unit: 'pH',
    recordedAt: '2026-01-01T13:00:00+01:00',
  };

  it('normalises timestamps to UTC and drops only the bad records', () => {
    const result = parseReadings([
      reading,
      { ...reading, value: '7' },
      { ...reading, value: NaN },
      { ...reading, recordedAt: 'yesterday' },
      { ...reading, parameter: 'radiation' },
      null,
    ]);
    expect(result).toEqual([{ ...reading, recordedAt: '2026-01-01T12:00:00.000Z' }]);
  });

  it('keeps a device with a bad status or time, marked offline', () => {
    const [device] = parseDevices([
      { id: 'd1', name: 'Probe', site: 'Epe', status: '??', lastSeenAt: 'never' },
    ]);
    expect(device).toMatchObject({ status: 'offline', lastSeenAt: null });
  });

  it('rejects a response that is not a list', () => {
    expect(() => parseDevices({ error: 'nope' })).toThrow(TypeError);
  });
});

describe('mock API', () => {
  it('seeds ten devices that produce both kinds of alert', async () => {
    const api = createMockDeviceApi(options);
    const devices = await settle(api.getDevices());
    const readings = await settle(api.getReadings());

    expect(devices).toHaveLength(10);
    const alerts = deriveAlerts(devices, groupSeries(readings), NOW, DEFAULT_CONFIG);
    expect(new Set(alerts.map((a) => a.kind))).toEqual(new Set(['threshold', 'offline']));
  });

  it('streams only from reporting devices, and stops on unsubscribe', async () => {
    const updates: LiveUpdate[] = [];
    const unsubscribe = createMockDeviceApi(options).subscribe((u) => updates.push(u));

    await vi.advanceTimersByTimeAsync(2000);
    unsubscribe();
    await vi.advanceTimersByTimeAsync(2000);

    // One on connect, then one per interval.
    expect(updates).toHaveLength(3);
    const ids = updates[0].seen.map((s) => s.deviceId);
    expect(ids).toContain('POD-001');
    expect(ids).not.toContain('POD-007');
  });

  it('seeds history oldest first, so trimming drops the oldest readings', async () => {
    const readings = await settle(createMockDeviceApi(options).getReadings());
    const times = readings.map((r) => r.recordedAt);
    expect(times).toEqual(times.toSorted());
  });

  it('can be made to fail', async () => {
    const api = createMockDeviceApi({ ...options, failureRate: 1 });
    const request = expect(api.getDevices()).rejects.toThrow(ApiError);
    await vi.advanceTimersByTimeAsync(0);
    await request;
  });

  it('can cancel a request', async () => {
    const controller = new AbortController();
    const api = createMockDeviceApi({ ...options, latencyMs: 1000 });
    const request = expect(api.getDevices(controller.signal)).rejects.toThrow('aborted');
    controller.abort();
    await request;
  });
});

describe('readNumber', () => {
  it('falls back on missing or invalid values', () => {
    for (const value of [undefined, '', 'fast', '-1', '2']) {
      expect(readNumber(value, 0.5, 0, 1)).toBe(0.5);
    }
    expect(readNumber('0', 0.5, 0, 1)).toBe(0);
  });
});
