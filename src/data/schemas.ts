import { z } from 'zod';

import type { Device, Reading } from '@/domain/types';

/** Accepts any ISO 8601 offset and normalises to UTC, so timestamps compare safely. */
const timestamp = z.iso.datetime({ offset: true }).transform((v) => new Date(v).toISOString());

const deviceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  site: z.string().min(1),
  // A bad status or time should not hide the device from the operations team.
  status: z.enum(['online', 'offline']).catch('offline'),
  lastSeenAt: timestamp.nullable().catch(null),
  firmwareVersion: z.string().catch('Unknown'),
});

const readingSchema = z.object({
  deviceId: z.string().min(1),
  parameter: z.enum([
    'temperature',
    'ph',
    'dissolvedOxygen',
    'turbidity',
    'flowRate',
    'batteryLevel',
  ]),
  value: z.number(),
  unit: z.string().min(1),
  recordedAt: timestamp,
});

/** Validates record by record, so one bad record does not lose the whole response. */
function parseList<T>(schema: z.ZodType<T>, payload: unknown, label: string): T[] {
  if (!Array.isArray(payload)) throw new TypeError(`Expected a list of ${label}`);

  const items: T[] = [];
  for (const record of payload) {
    const result = schema.safeParse(record);
    if (result.success) items.push(result.data);
  }

  const rejected = payload.length - items.length;
  if (rejected > 0) console.warn(`Ignored ${rejected} malformed ${label}`);
  return items;
}

export function parseDevices(payload: unknown): Device[] {
  const devices = parseList(deviceSchema, payload, 'devices');
  return [...new Map(devices.map((device) => [device.id, device])).values()];
}

export function parseReadings(payload: unknown): Reading[] {
  return parseList(readingSchema, payload, 'readings');
}
