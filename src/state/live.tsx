import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { applyLastSeen } from '@/domain/devices';
import { mergeReadings } from '@/domain/series';
import type { Device, Reading } from '@/domain/types';
import { queryKeys } from '@/hooks/queries';
import { useApi } from '@/state/api';

const MAX_READINGS = 20_000;
/** Ages devices even when the stream goes quiet. */
const CLOCK_MS = 5000;

interface LiveFeed {
  /** The time the screen is showing. It stops while the feed is paused. */
  now: number;
  /** When data last arrived. Unlike `now`, it stands still if the stream goes quiet. */
  lastDataAt: number | null;
  paused: boolean;
  togglePaused: () => void;
  /** The last refresh failed, so data from while the feed was paused may be missing. */
  refreshFailed: boolean;
  refresh: () => void;
}

const LiveContext = createContext<LiveFeed | null>(null);

export function LiveFeedProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [lastDataAt, setLastDataAt] = useState<number | null>(null);

  const [refreshFailed, setRefreshFailed] = useState(false);
  const latestRefresh = useRef(0);

  // Kept here and not read from the queries, because the next live update clears their error.
  const refresh = useCallback(() => {
    const id = ++latestRefresh.current;
    setRefreshFailed(false);
    queryClient.refetchQueries({}, { throwOnError: true }).catch(() => {
      if (id === latestRefresh.current) setRefreshFailed(true);
    });
  }, [queryClient]);

  const togglePaused = useCallback(() => {
    // The stream only sends new data, so fetch what was missed.
    if (paused) refresh();
    setPaused(!paused);
  }, [paused, refresh]);

  useEffect(() => {
    if (paused) return;

    const unsubscribe = api.subscribe(({ readings, seen }) => {
      queryClient.setQueryData<Reading[]>(
        queryKeys.readings,
        (current) => current && mergeReadings(current, readings, MAX_READINGS)
      );
      queryClient.setQueryData<Device[]>(
        queryKeys.devices,
        (current) => current && applyLastSeen(current, seen)
      );
      const receivedAt = Date.now();
      setNow(receivedAt);
      if (readings.length > 0) setLastDataAt(receivedAt);
    });
    const clock = setInterval(() => setNow(Date.now()), CLOCK_MS);

    return () => {
      unsubscribe();
      clearInterval(clock);
    };
  }, [api, queryClient, paused]);

  const value = useMemo(
    () => ({ now, lastDataAt, paused, togglePaused, refreshFailed, refresh }),
    [now, lastDataAt, paused, togglePaused, refreshFailed, refresh]
  );

  return <LiveContext value={value}>{children}</LiveContext>;
}

export function useLiveFeed(): LiveFeed {
  const feed = useContext(LiveContext);
  if (!feed) throw new Error('LiveFeedProvider is missing');
  return feed;
}
