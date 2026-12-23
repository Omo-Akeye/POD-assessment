import { CircleCheck, Clock, type LucideIcon, WifiOff } from 'lucide-react';

import type { ConnectivityStatus } from '@/domain/types';

/** Each status has its own word and icon, so colour is never the only signal. */
const STYLES: Record<ConnectivityStatus, { label: string; icon: LucideIcon; className: string }> = {
  online: { label: 'Online', icon: CircleCheck, className: 'bg-online-soft text-online-text' },
  stale: { label: 'Stale', icon: Clock, className: 'bg-stale-soft text-stale-text' },
  offline: { label: 'Offline', icon: WifiOff, className: 'bg-offline-soft text-offline-text' },
};

export function StatusBadge({ status }: { status: ConnectivityStatus }) {
  const { label, icon: Icon, className } = STYLES[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  );
}
