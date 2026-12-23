import { useEffect, useRef } from 'react';

import { FlaskConical, LayoutDashboard, Pause, Play, RadioTower } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router';

import { useLiveFeed } from '@/state/live';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/devices', label: 'Devices', icon: RadioTower },
];

function Brand({ className }: { className: string }) {
  return (
    <p className={`items-center gap-3 font-semibold ${className}`}>
      <img src="/pod-mark.png" alt="" width={36} height={36} className="size-9" />
      POD Operations
    </p>
  );
}

/** A sidebar on desktop. The same links become a bottom tab bar on phones. */
function Sidebar() {
  return (
    <aside className="fixed inset-x-0 bottom-0 z-20 bg-sidebar pb-[env(safe-area-inset-bottom)] text-white md:sticky md:inset-auto md:top-0 md:h-screen md:w-60 md:shrink-0 md:pb-0">
      <Brand className="hidden h-20 border-b border-dashed border-sidebar-active px-6 md:flex" />
      <nav aria-label="Main" className="p-2 md:p-4">
        <ul className="flex gap-1 md:flex-col">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className="flex flex-col items-center gap-1 rounded-xl px-4 py-2 text-xs font-medium text-sidebar-text outline-white transition hover:text-white aria-[current=page]:bg-sidebar-active aria-[current=page]:text-white md:flex-row md:gap-3 md:py-2.5 md:text-sm"
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

function Topbar() {
  const { paused, togglePaused, now } = useLiveFeed();
  const action = paused ? 'Resume live feed' : 'Pause live feed';
  const Icon = paused ? Play : Pause;

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:h-20 md:px-8 md:py-0">
        <Brand className="flex md:hidden" />
        <p className="order-last flex w-full items-center gap-2 text-sm text-muted md:order-none md:w-auto">
          <span aria-hidden="true" className="relative flex size-2.5">
            {!paused && (
              <span className="absolute inset-0 rounded-full bg-online opacity-60 motion-safe:animate-ping" />
            )}
            <span
              className={`relative size-2.5 rounded-full ${paused ? 'bg-stale' : 'bg-online'}`}
            />
          </span>
          <span className="tabular-nums">
            {paused ? 'Paused at' : 'Updated'} {new Date(now).toLocaleTimeString('en-GB')}
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand md:ml-2">
            <FlaskConical aria-hidden="true" className="size-3.5" />
            Simulated data
          </span>
        </p>
        <button
          type="button"
          onClick={togglePaused}
          aria-label={action}
          className="ml-auto inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium transition hover:border-brand hover:text-brand"
        >
          <Icon aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{action}</span>
        </button>
      </div>
    </header>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  // Without a page load, focus stays on the old link. Move it to the new page.
  // Search and filter changes keep the same path, so typing is not interrupted.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="md:flex">
      <a
        href="#main"
        className="sr-only z-30 rounded-lg bg-white p-3 focus:not-sr-only focus:absolute"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Topbar />
        <main
          id="main"
          ref={main}
          tabIndex={-1}
          className="mx-auto max-w-7xl px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-12"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
