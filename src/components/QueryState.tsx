import { CloudOff } from 'lucide-react';

const BLOCK = 'rounded-2xl bg-line/70 motion-safe:animate-pulse';

export function LoadingState() {
  return (
    <output className="block space-y-4">
      <span className="sr-only">Loading devices</span>
      <span className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <span key={card} className={`h-32 ${BLOCK}`} />
        ))}
      </span>
      <span className={`block h-80 ${BLOCK}`} />
    </output>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-12 text-center"
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-offline-soft text-offline-text">
        <CloudOff aria-hidden="true" className="size-6" />
      </span>
      <p className="mt-3 font-semibold">Could not load device data</p>
      <p className="mt-1 text-sm text-muted">Check your connection, then try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong"
      >
        Try again
      </button>
    </div>
  );
}
