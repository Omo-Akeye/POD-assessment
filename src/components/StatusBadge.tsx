import type { ConnectivityStatus } from '@/domain/types';

/** Each status has its own word and symbol, so colour is never the only signal. */
const STYLES: Record<ConnectivityStatus, { label: string; symbol: string; className: string }> = {
  online: { label: 'Online', symbol: '●', className: 'bg-green-100 text-green-900' },
  stale: { label: 'Stale', symbol: '◐', className: 'bg-amber-100 text-amber-900' },
  offline: { label: 'Offline', symbol: '○', className: 'bg-red-100 text-red-900' },
};

export function StatusBadge({ status }: { status: ConnectivityStatus }) {
  const { label, symbol, className } = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      <span aria-hidden="true">{symbol}</span>
      {label}
    </span>
  );
}
