import { type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface Props {
  label: string;
  value: number;
  caption: string;
  icon: LucideIcon;
  /** Background class of the icon tile. */
  tile: string;
  to: string;
}

export function StatCard({ label, value, caption, icon: Icon, tile, to }: Props) {
  const className =
    'flex h-full flex-col rounded-2xl border border-line bg-white p-4 transition hover:border-brand/40 hover:shadow-lg hover:shadow-brand/5 md:p-5';
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-muted">{label} </span>
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-[inset_0_6px_8px_#ffffff40] ${tile}`}
        >
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </span>
      <span className="mt-2 text-4xl font-bold tracking-tight">{value} </span>
      <span className="mt-1 text-xs text-muted">{caption}</span>
    </>
  );

  // A jump within the page needs a plain anchor: the router does not scroll.
  return to.startsWith('#') ? (
    <a href={to} className={className}>
      {body}
    </a>
  ) : (
    <Link to={to} className={className}>
      {body}
    </Link>
  );
}
