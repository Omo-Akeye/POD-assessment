import { type SeriesPoint, toChartPoints } from '@/domain/series';
import type { Reading } from '@/domain/types';

export interface ChartSeries {
  points: SeriesPoint[];
  /** Readings inside the window that are drawn, oldest first. */
  readings: Reading[];
  unit: string;
  /** Readings left out because their unit differs from the newest one. */
  excluded: number;
}

/** Prepares a cleaned series for one chart. Units are never mixed on the same axis. */
export function buildChartSeries(
  series: readonly Reading[],
  now: number,
  windowMs: number,
  maxGapMs: number
): ChartSeries {
  const recent = series.filter((r) => Date.parse(r.recordedAt) >= now - windowMs);
  const unit = recent.at(-1)?.unit ?? '';
  const readings = recent.filter((r) => r.unit === unit);

  return {
    points: toChartPoints(readings, maxGapMs),
    readings,
    unit,
    excluded: recent.length - readings.length,
  };
}
