import type { Parameter, Reading } from '@/domain/types';

export interface SeriesPoint {
  time: number;
  /** null marks a gap, so a chart does not draw a line across missing data. */
  value: number | null;
}

/**
 * Drops unusable readings, removes duplicates (the last arrival wins) and sorts
 * oldest first. Expects readings for a single device and parameter.
 */
export function cleanSeries(readings: readonly Reading[]): Reading[] {
  const byTime = new Map<number, Reading>();
  for (const reading of readings) {
    const time = Date.parse(reading.recordedAt);
    if (Number.isNaN(time) || !Number.isFinite(reading.value)) continue;
    byTime.set(time, reading);
  }
  return [...byTime.entries()].toSorted(([a], [b]) => a - b).map(([, reading]) => reading);
}

/** Clean series, by device ID and then parameter. */
export type SeriesByDevice = ReadonlyMap<string, ReadonlyMap<Parameter, readonly Reading[]>>;

/** Groups by device and parameter, cleaning each series. */
export function groupSeries(readings: readonly Reading[]): SeriesByDevice {
  const groups = new Map<string, Map<Parameter, Reading[]>>();
  for (const reading of readings) {
    let device = groups.get(reading.deviceId);
    if (!device) groups.set(reading.deviceId, (device = new Map()));
    const series = device.get(reading.parameter);
    if (series) series.push(reading);
    else device.set(reading.parameter, [reading]);
  }
  for (const device of groups.values()) {
    for (const [parameter, series] of device) device.set(parameter, cleanSeries(series));
  }
  return groups;
}

/** Appends live readings, dropping the oldest beyond the limit. */
export function mergeReadings(
  current: readonly Reading[],
  incoming: readonly Reading[],
  limit: number
): Reading[] {
  return [...current, ...incoming].slice(-limit);
}

/** Converts a cleaned series to chart points, inserting a null where data is missing. */
export function toChartPoints(series: readonly Reading[], maxGapMs: number): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  for (const reading of series) {
    const time = Date.parse(reading.recordedAt);
    const previous = points.at(-1);
    if (previous && time - previous.time > maxGapMs) {
      points.push({ time: previous.time + (time - previous.time) / 2, value: null });
    }
    points.push({ time, value: reading.value });
  }
  return points;
}
