export type Parameter =
  'temperature' | 'ph' | 'dissolvedOxygen' | 'turbidity' | 'flowRate' | 'batteryLevel';

/** What the platform reports. The UI shows the derived ConnectivityStatus instead. */
export type ReportedStatus = 'online' | 'offline';

export type ConnectivityStatus = 'online' | 'stale' | 'offline';

export interface Device {
  id: string;
  name: string;
  site: string;
  status: ReportedStatus;
  /** ISO 8601. null when the device has never reported. */
  lastSeenAt: string | null;
  firmwareVersion: string;
}

export interface Reading {
  deviceId: string;
  parameter: Parameter;
  value: number;
  unit: string;
  /** ISO 8601 */
  recordedAt: string;
}

export type Severity = 'warning' | 'critical';

export type AlertKind = 'stale' | 'offline' | 'threshold';

export interface Alert {
  id: string;
  deviceId: string;
  /** Addition to the suggested contract, so the UI can group and label alerts. */
  kind: AlertKind;
  severity: Severity;
  message: string;
  /** ISO 8601: when the condition started. null if it cannot be known. */
  createdAt: string | null;
  acknowledged: boolean;
}
