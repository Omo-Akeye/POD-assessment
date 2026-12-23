import type { StatusFilter } from '@/domain/devices';

const TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'online', label: 'Online' },
  { value: 'stale', label: 'Stale' },
  { value: 'offline', label: 'Offline' },
];

export function parseStatus(value: string | null): StatusFilter {
  return TABS.find((tab) => tab.value === value)?.value ?? 'all';
}

interface Props {
  value: StatusFilter;
  counts: Record<StatusFilter, number> | null;
  onChange: (value: StatusFilter) => void;
}

/** A pill filter where each option shows how many devices it holds. */
export function StatusTabs({ value, counts, onChange }: Props) {
  return (
    <fieldset className="flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-xl bg-canvas p-1">
      <legend className="sr-only">Filter by status</legend>
      {TABS.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-pressed={tab.value === value}
          onClick={() => onChange(tab.value)}
          className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted outline-offset-0 transition hover:text-ink aria-pressed:bg-brand aria-pressed:text-white"
        >
          {tab.label} {counts && <span className="text-xs tabular-nums">{counts[tab.value]}</span>}
        </button>
      ))}
    </fieldset>
  );
}
