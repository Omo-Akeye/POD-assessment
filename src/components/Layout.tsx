import { useEffect, useRef } from 'react';

import { NavLink, Outlet, useLocation } from 'react-router';

import { useLiveFeed } from '@/state/live';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`;

export function Layout() {
  const { paused, togglePaused, now } = useLiveFeed();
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
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-2">
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <p className="mr-2 font-bold">POD Operations</p>
          <nav aria-label="Main" className="flex gap-1">
            <NavLink to="/" end className={linkClass}>
              Overview
            </NavLink>
            <NavLink to="/devices" className={linkClass}>
              Devices
            </NavLink>
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-violet-100 px-2.5 py-0.5 font-medium text-violet-900">
              Simulated data
            </span>
            <span className="text-slate-600">
              {paused ? 'Paused at' : 'Updated'} {new Date(now).toLocaleTimeString('en-GB')}
            </span>
            <button
              type="button"
              onClick={togglePaused}
              className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
            >
              {paused ? 'Resume live feed' : 'Pause live feed'}
            </button>
          </div>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </>
  );
}
