import { describe, expect, it } from 'vitest';

import { deriveAlerts } from '@/domain/alerts';
import { buildChartSeries } from '@/domain/chart';
import { DEFAULT_CONFIG } from '@/domain/config';
import { applyLastSeen, countByStatus, filterDevices, summariseSites } from '@/domain/devices';
import { formatReading, formatRelativeTime } from '@/domain/format';
import { cleanSeries, groupSeries, toChartPoints } from '@/domain/series';
import { deriveStatus } from '@/domain/status';
import type { Device, Reading } from '@/domain/types';

const NOW = Date.parse('2026-01-01T12:00:00.000Z');
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const device = (overrides: Partial<Device> = {}): Device => ({
  id: 'd1',
  name: 'Pond sensor',
  site: 'Lagos',
  status: 'online',
  lastSeenAt: ago(0),
  firmwareVersion: '1.0.0',
  ...overrides,
});

const reading = (minutes: number, value: number, unit = '°C'): Reading => ({
  deviceId: 'd1',
  parameter: 'temperature',
  value,
  unit,
  recordedAt: ago(minutes),
});

const alertsFor = (devices: Device[], readings: Reading[] = []) =>
  deriveAlerts(devices, groupSeries(readings), NOW, DEFAULT_CONFIG);

describe('deriveStatus', () => {
  it.each([
    [1, 'online'],
    [2, 'stale'],
    [10, 'offline'],
  ])('%i minutes of silence is %s', (minutes, expected) => {
    expect(deriveStatus(device({ lastSeenAt: ago(minutes) }), NOW, DEFAULT_CONFIG)).toBe(expected);
  });

  it('treats a missing or malformed last-seen time as offline', () => {
    for (const lastSeenAt of [null, 'yesterday']) {
      expect(deriveStatus(device({ lastSeenAt }), NOW, DEFAULT_CONFIG)).toBe('offline');
    }
  });
});

describe('series', () => {
  it('sorts, keeps the last duplicate and drops bad values', () => {
    const series = cleanSeries([reading(1, 22), reading(3, 20), reading(1, 23), reading(2, NaN)]);
    expect(series.map((r) => r.value)).toEqual([20, 23]);
  });

  it('inserts a gap where data is missing', () => {
    const points = toChartPoints([reading(30, 20), reading(1, 21)], 5 * 60_000);
    expect(points.map((p) => p.value)).toEqual([20, null, 21]);
  });
});

describe('buildChartSeries', () => {
  it('keeps one unit and drops readings older than the window', () => {
    const chart = buildChartSeries(
      [reading(200, 20), reading(3, 70, '°F'), reading(2, 21), reading(1, 22)],
      NOW,
      120 * 60_000,
      5 * 60_000
    );
    expect(chart.readings.map((r) => r.value)).toEqual([21, 22]);
    expect(chart).toMatchObject({ unit: '°C', excluded: 1 });
  });
});

describe('deriveAlerts', () => {
  it('dates a threshold alert from the start of the current breach', () => {
    const alerts = alertsFor(
      [device()],
      [reading(4, 40), reading(3, 30), reading(2, 36), reading(1, 37)]
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ kind: 'threshold', createdAt: ago(2) });
  });

  it('clears once the latest reading is back in range', () => {
    expect(alertsFor([device()], [reading(2, 40), reading(1, 25)])).toEqual([]);
  });

  it('does not compare a reading in an unexpected unit', () => {
    expect(alertsFor([device()], [reading(1, 90, '°F')])).toEqual([]);
  });

  it('dates an offline alert from when the time limit passed', () => {
    const [alert] = alertsFor([device({ lastSeenAt: ago(15) })]);
    expect(alert).toMatchObject({ kind: 'offline', severity: 'critical', createdAt: ago(5) });
  });

  it('handles a device reported offline that was seen recently', () => {
    const [alert] = alertsFor([device({ status: 'offline', lastSeenAt: ago(1) })]);
    expect(alert).toMatchObject({ message: 'Device is reported offline', createdAt: ago(1) });
  });

  it('keeps an alert acknowledged while the same condition lasts', () => {
    const devices = [device({ lastSeenAt: ago(15) })];
    const [first] = alertsFor(devices);
    const [again] = deriveAlerts(
      devices,
      new Map(),
      NOW + 60_000,
      DEFAULT_CONFIG,
      new Set([first.id])
    );
    expect(again.acknowledged).toBe(true);
  });
});

describe('devices', () => {
  const rows = [
    { id: 'd1', name: 'Pond sensor', site: 'Lagos', connectivity: 'online' as const },
    { id: 'd2', name: 'Pump meter', site: 'Ibadan', connectivity: 'offline' as const },
  ];

  it('combines search and status filter', () => {
    expect(filterDevices(rows, ' IBADAN ', 'all').map((d) => d.id)).toEqual(['d2']);
    expect(filterDevices(rows, 'ibadan', 'online')).toEqual([]);
  });

  it('puts the site with the most problems first', () => {
    expect(summariseSites(rows)).toEqual([
      { site: 'Ibadan', total: 1, counts: { online: 0, stale: 0, offline: 1 } },
      { site: 'Lagos', total: 1, counts: { online: 1, stale: 0, offline: 0 } },
    ]);
  });

  it('ignores a late event that is older than the current last-seen time', () => {
    const current = [device({ lastSeenAt: ago(1) })];
    const seen = (minutes: number) => ({ deviceId: 'd1', lastSeenAt: ago(minutes) });

    expect(applyLastSeen(current, [seen(5)])[0].lastSeenAt).toBe(ago(1));
    expect(applyLastSeen(current, [seen(0), seen(3)])[0].lastSeenAt).toBe(ago(0));
    expect(applyLastSeen([device({ lastSeenAt: null })], [seen(3)])[0].lastSeenAt).toBe(ago(3));
  });

  it('counts statuses', () => {
    expect(countByStatus(['online', 'stale', 'online'])).toEqual({
      online: 2,
      stale: 1,
      offline: 0,
    });
  });
});

describe('format', () => {
  it('formats times and readings, including missing ones', () => {
    expect(formatRelativeTime(ago(5), NOW)).toBe('5 min ago');
    expect(formatRelativeTime(null, NOW)).toBe('Unknown');
    expect(formatReading(reading(0, 21.456))).toBe('21.46 °C');
    expect(formatReading(null)).toBe('No data');
  });
});
