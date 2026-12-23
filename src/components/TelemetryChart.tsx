import {
  CartesianGrid,
  type DotItemDotProps,
  Line,
  LineChart,
  ReferenceArea,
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
      <circle key={key} cx={cx} cy={cy} r={3} fill="var(--color-brand)" />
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
  const bottom = Math.floor(low - padding);
  const top = Math.ceil(high + padding);
  const axis = {
    fontSize: 12,
    tickLine: false,
    axisLine: false,
    tick: { fill: 'var(--color-muted)' },
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--color-line)" vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={[from, to]}
          allowDataOverflow
          tickFormatter={formatTime}
          minTickGap={40}
          {...axis}
        />
        <YAxis domain={[bottom, top]} width={44} {...axis} />
        <Tooltip
          labelFormatter={(time) => formatTime(Number(time))}
          contentStyle={{
            borderRadius: 12,
            border: '1px solid var(--color-line)',
            boxShadow: '0 8px 24px rgb(23 18 31 / 0.08)',
            fontSize: 13,
          }}
          itemStyle={{ color: 'var(--color-ink)', fontWeight: 600 }}
          formatter={(value) => [`${String(value)} ${unit}`, 'Reading']}
        />
        {/* The tinted bands are outside the limits. */}
        {limits.map(({ label, value }) => (
          <ReferenceArea
            key={`${label} band`}
            y1={label === 'Minimum' ? bottom : value}
            y2={label === 'Minimum' ? value : top}
            fill="var(--color-offline)"
            fillOpacity={0.06}
          />
        ))}
        {limits.map((limit) => (
          <ReferenceLine
            key={limit.label}
            y={limit.value}
            stroke="var(--color-offline)"
            strokeDasharray="6 4"
            label={{
              value: `${limit.label} ${limit.value}`,
              fontSize: 12,
              fill: 'var(--color-offline-text)',
              position: 'insideTopLeft',
            }}
          />
        ))}
        <Line
          dataKey="value"
          stroke="var(--color-brand)"
          strokeWidth={2}
          dot={isolatedDot(points)}
          connectNulls={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
