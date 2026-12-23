export function LoadingState() {
  return (
    <output className="block space-y-3">
      <span className="sr-only">Loading devices</span>
      {[1, 2, 3, 4].map((row) => (
        <div key={row} className="h-16 rounded-lg bg-slate-200 motion-safe:animate-pulse" />
      ))}
    </output>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-6 text-center">
      <p className="font-semibold text-red-900">Could not load device data</p>
      <p className="mt-1 text-sm text-red-800">Check your connection, then try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-md bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-900"
      >
        Try again
      </button>
    </div>
  );
}
