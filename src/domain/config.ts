import type { Parameter } from '@/domain/types';

export interface Threshold {
  /** Readings in any other unit are not compared, to avoid false alerts. */
  unit: string;
  min?: number;
  max?: number;
}

export interface MonitoringConfig {
  staleAfterMs: number;
  offlineAfterMs: number;
  thresholds: Partial<Record<Parameter, Threshold>>;
}

export const PARAMETER_LABELS: Record<Parameter, string> = {
  temperature: 'Temperature',
  ph: 'pH',
  dissolvedOxygen: 'Dissolved oxygen',
  turbidity: 'Turbidity',
  flowRate: 'Flow rate',
  batteryLevel: 'Battery level',
};

export const DEFAULT_CONFIG: MonitoringConfig = {
  staleAfterMs: 2 * 60_000,
  offlineAfterMs: 10 * 60_000,
  thresholds: {
    temperature: { unit: '°C', min: 5, max: 35 },
    ph: { unit: 'pH', min: 6.5, max: 8.5 },
    dissolvedOxygen: { unit: 'mg/L', min: 5 },
    turbidity: { unit: 'NTU', max: 5 },
    flowRate: { unit: 'L/min', min: 10 },
    batteryLevel: { unit: '%', min: 20 },
  },
};
