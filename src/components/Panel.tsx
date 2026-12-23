import type { ReactNode } from 'react';

interface Props {
  title: string;
  id?: string;
  /** Right of the title. */
  action?: ReactNode;
  /** Lets lists and tables run to the edges. */
  flush?: boolean;
  children: ReactNode;
}

/** The white, titled card that every dashboard section sits in. */
export function Panel({ title, id, action, flush = false, children }: Props) {
  return (
    <section
      id={id}
      aria-label={title}
      className="min-w-0 scroll-mt-24 overflow-hidden rounded-2xl border border-line bg-white"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </header>
      <div className={flush ? 'border-t border-line' : 'px-5 pb-5'}>{children}</div>
    </section>
  );
}
