import {
  CartesianGrid,
  type DotItemDotProps,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { Threshold } from '@/domain/config';
import type { SeriesPoint } from '@/domain/series';

interface Props {
  points: SeriesPoint[];
  unit: string;
  threshold?: Threshold;
  from: number;
  to: number;
}

const formatTime = (time: number) =>
  new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** A reading with gaps on both sides has no line, so it needs a dot to be seen. */
function isolatedDot(points: SeriesPoint[]) {
  return ({ cx, cy, index, key }: DotItemDotProps) =>
    points[index - 1]?.value == null && points[index + 1]?.value == null ? (
      <circle key={key} cx={cx} cy={cy} r={3} fill="#1d4ed8" />
    ) : (
      <g key={key} />
    );
}

export default function TelemetryChart({ points, unit, threshold, from, to }: Props) {
  // Limits in a different unit would be drawn in the wrong place, so they are left off.
  const limits =
    threshold?.unit === unit
      ? [
          { label: 'Minimum', value: threshold.min },
          { label: 'Maximum', value: threshold.max },
        ].filter((l): l is { label: string; value: number } => l.value !== undefined)
      : [];
  const values = [
    ...points.flatMap((p) => (p.value === null ? [] : [p.value])),
    ...limits.map((l) => l.value),
  ];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const padding = (high - low) * 0.1 || 1;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="#e2e8f0" />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={[from, to]}
          allowDataOverflow
          tickFormatter={formatTime}
          minTickGap={32}
          fontSize={12}
        />
        <YAxis
          domain={[Math.floor(low - padding), Math.ceil(high + padding)]}
          width={44}
          fontSize={12}
        />
        <Tooltip
          labelFormatter={(time) => formatTime(Number(time))}
          formatter={(value) => [`${String(value)} ${unit}`, 'Reading']}
        />
        {limits.map((limit) => (
          <ReferenceLine
            key={limit.label}
            y={limit.value}
            stroke="#b91c1c"
            strokeDasharray="6 4"
            label={{
              value: `${limit.label} ${limit.value}`,
              fontSize: 11,
              position: 'insideTopLeft',
            }}
          />
        ))}
        <Line
          dataKey="value"
          stroke="#1d4ed8"
          strokeWidth={2}
          dot={isolatedDot(points)}
          connectNulls={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
