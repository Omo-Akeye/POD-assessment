import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

interface Acknowledged {
  ids: ReadonlySet<string>;
  acknowledge: (id: string) => void;
}

const AcknowledgedContext = createContext<Acknowledged | null>(null);

/** Kept in memory only: a reload clears it. */
export function AcknowledgedProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set<string>());
  const value = useMemo(
    () => ({
      ids,
      acknowledge: (id: string) => setIds((current) => new Set(current).add(id)),
    }),
    [ids]
  );
  return <AcknowledgedContext value={value}>{children}</AcknowledgedContext>;
}

export function useAcknowledged(): Acknowledged {
  const context = useContext(AcknowledgedContext);
  if (!context) throw new Error('AcknowledgedProvider is missing');
  return context;
}
