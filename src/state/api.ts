import { createContext, useContext } from 'react';

import type { DeviceApi } from '@/data/api';

/** Lets tests supply their own API. */
export const ApiContext = createContext<DeviceApi | null>(null);

export function useApi(): DeviceApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('ApiContext is missing');
  return api;
}
