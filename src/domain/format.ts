import type { Reading } from '@/domain/types';

export function formatRelativeTime(iso: string | null, now: number): string {
  const time = iso === null ? NaN : Date.parse(iso);
  if (Number.isNaN(time)) return 'Unknown';

  const seconds = Math.max(0, Math.floor((now - time) / 1000));
  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds} s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} h ago`;
  return `${Math.floor(seconds / 86_400)} d ago`;
}

export function formatReading(reading: Reading | null): string {
  if (!reading || !Number.isFinite(reading.value)) return 'No data';
  const value = reading.value.toLocaleString('en-GB', { maximumFractionDigits: 2 });
  return reading.unit === 'pH' ? `pH ${value}` : `${value} ${reading.unit}`;
}
