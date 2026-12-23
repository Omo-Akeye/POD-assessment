import { TriangleAlert } from 'lucide-react';

import { useDevices, useReadings } from '@/hooks/queries';
import { useLiveFeed } from '@/state/live';

/** Older data stays on screen when a refresh fails, so say that it may be incomplete. */
export function RefreshWarning() {
  const { refreshFailed, refresh } = useLiveFeed();
  const devices = useDevices();
  const readings = useReadings();

  // With nothing to show, the page has its own error message.
  if (!refreshFailed || !devices.data || !readings.data) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-stale-soft px-4 py-2.5 text-sm text-stale-text md:px-8"
    >
      <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
      <p>Could not refresh. Data from while the feed was paused may be missing.</p>
      <button type="button" onClick={refresh} className="font-semibold underline">
        Refresh again
      </button>
    </div>
  );
}
