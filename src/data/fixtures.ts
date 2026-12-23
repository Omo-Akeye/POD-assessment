import type { Parameter, Reading, ReportedStatus } from '@/domain/types';

interface Signal {
  parameter: Parameter;
  unit: string;
  base: number;
  /** How far the value wanders either side of the base. */
  swing: number;
}

export interface DeviceSeed {
  id: string;
  name: string;
  site: string;
  firmwareVersion: string;
  status: ReportedStatus;
  /** How long ago it was last heard from at start-up. null = never. */
  silentForMs: number | null;
  signals: Signal[];
}

const temperature = (base: number): Signal => ({
  parameter: 'temperature',
  unit: '°C',
  base,
  swing: 1.5,
});
const ph = (base: number): Signal => ({ parameter: 'ph', unit: 'pH', base, swing: 0.2 });
const oxygen = (base: number): Signal => ({
  parameter: 'dissolvedOxygen',
  unit: 'mg/L',
  base,
  swing: 0.6,
});
const turbidity = (base: number): Signal => ({
  parameter: 'turbidity',
  unit: 'NTU',
  base,
  swing: 0.5,
});
const flow = (base: number): Signal => ({ parameter: 'flowRate', unit: 'L/min', base, swing: 3 });
const battery = (base: number): Signal => ({
  parameter: 'batteryLevel',
  unit: '%',
  base,
  swing: 1,
});

const seed = (
  number: number,
  name: string,
  site: string,
  signals: Signal[],
  overrides: Partial<DeviceSeed> = {}
): DeviceSeed => ({
  id: `POD-${String(number).padStart(3, '0')}`,
  name,
  site,
  signals,
  firmwareVersion: '2.4.1',
  status: 'online',
  silentForMs: 0,
  ...overrides,
});

export const DEVICE_SEEDS: DeviceSeed[] = [
  seed(1, 'Pond A probe', 'Epe Fish Farm', [temperature(27), ph(7.4), oxygen(6.5), battery(88)]),
  // Low dissolved oxygen.
  seed(2, 'Pond B probe', 'Epe Fish Farm', [temperature(28), oxygen(3.8), battery(74)]),
  // Too warm.
  seed(3, 'Hatchery sensor', 'Epe Fish Farm', [temperature(37.5), ph(7.1)]),
  seed(4, 'Intake flow meter', 'Ibadan Water Works', [flow(42), turbidity(2.1)]),
  // Cloudy water and a low battery.
  seed(5, 'Filter outlet', 'Ibadan Water Works', [turbidity(7.5), ph(7.8), battery(14)], {
    firmwareVersion: '2.3.0',
  }),
  seed(6, 'Reservoir probe', 'Ibadan Water Works', [temperature(25), ph(7.2), turbidity(1.4)]),
  // Online at first, then turns stale and later offline while you watch.
  seed(7, 'Borehole pump', 'Abeokuta Station', [flow(31), battery(63)], { silentForMs: 90_000 }),
  seed(8, 'Discharge monitor', 'Abeokuta Station', [ph(6.9), temperature(29)], {
    silentForMs: 45 * 60_000,
    status: 'offline',
    firmwareVersion: '2.1.7',
  }),
  seed(9, 'Cooling loop sensor', 'Lekki Plant', [temperature(22), flow(55)]),
  // Registered but never reported.
  seed(10, 'Spare probe', 'Lekki Plant', [ph(7)], { status: 'offline', silentForMs: null }),
];

/** Deterministic wobble, so the seeded history looks the same on every load. */
export function sampleValue(signal: Signal, time: number, offset: number): number {
  const wave = Math.sin(time / 600_000 + offset) * 0.7 + Math.sin(time / 97_000 + offset * 3) * 0.3;
  return Math.round((signal.base + wave * signal.swing) * 100) / 100;
}

const HISTORY_MS = 2 * 60 * 60_000;
const STEP_MS = 60_000;

export function buildHistory(seeds: readonly DeviceSeed[], now: number): Reading[] {
  const history = seeds.flatMap((device, index) => {
    if (device.silentForMs === null) return [];
    const last = now - device.silentForMs;
    const readings: Reading[] = [];

    for (let time = now - HISTORY_MS; time <= last; time += STEP_MS) {
      // Pond A missed 15 minutes of data, to show a gap in the chart.
      const age = now - time;
      if (device.id === 'POD-001' && age > 30 * 60_000 && age < 45 * 60_000) continue;

      for (const signal of device.signals) {
        readings.push({
          deviceId: device.id,
          parameter: signal.parameter,
          unit: signal.unit,
          value: sampleValue(signal, time, index),
          recordedAt: new Date(time).toISOString(),
        });
      }
    }
    return readings;
  });

  // Oldest first, so trimming the store drops the oldest data and not one device's history.
  return history.toSorted((a, b) => a.recordedAt.localeCompare(b.recordedAt));
}
