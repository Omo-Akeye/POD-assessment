import { useEffect, useRef, useState } from 'react';

import {
  FlaskConical,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  RadioTower,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router';

import { RefreshWarning } from '@/components/RefreshWarning';
import { DEFAULT_CONFIG } from '@/domain/config';
import { useLiveFeed } from '@/state/live';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/devices', label: 'Devices', icon: RadioTower },
];

const COLLAPSED_KEY = 'sidebar-collapsed';

function Brand({ className, iconOnly = false }: { className: string; iconOnly?: boolean }) {
  return (
    <p className={`items-center gap-3 font-semibold ${className}`}>
      <img src="/pod-mark.png" alt="" width={36} height={36} className="size-9" />
      <span className={iconOnly ? 'sr-only' : ''}>POD Operations</span>
    </p>
  );
}

/** A sidebar on desktop, which can collapse to icons. On phones it is a bottom tab bar. */
function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === 'true');
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  function toggle() {
    localStorage.setItem(COLLAPSED_KEY, String(!collapsed));
    setCollapsed(!collapsed);
  }

  return (
    <aside
      className={`fixed inset-x-0 bottom-0 z-20 bg-sidebar pb-[env(safe-area-inset-bottom)] text-white motion-reduce:transition-none md:sticky md:inset-auto md:top-0 md:flex md:h-screen md:shrink-0 md:flex-col md:pb-0 md:transition-[width] ${collapsed ? 'md:w-20' : 'md:w-60'}`}
    >
      <Brand
        iconOnly={collapsed}
        className="hidden h-20 shrink-0 overflow-hidden border-b border-dashed border-sidebar-active px-5.5 whitespace-nowrap md:flex"
      />
      <nav aria-label="Main" className="p-2 md:p-4">
        <ul className="flex gap-1 md:flex-col">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                title={collapsed ? label : undefined}
                className="flex flex-col items-center gap-1 rounded-xl px-4 py-2 text-xs font-medium text-sidebar-text outline-white transition hover:text-white aria-[current=page]:bg-sidebar-active aria-[current=page]:text-white md:flex-row md:gap-3 md:py-2.5 md:text-sm"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className={collapsed ? 'md:sr-only' : ''}>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="m-4 mt-auto hidden items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-sidebar-text outline-white transition hover:bg-sidebar-active hover:text-white md:flex"
      >
        <ToggleIcon aria-hidden="true" className="size-5 shrink-0" />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );
}

/** Reports when data really arrived, so a dead stream cannot look healthy. */
function describeFeed(lastDataAt: number | null, now: number, paused: boolean) {
  if (lastDataAt === null) return { label: paused ? 'Paused' : 'Waiting for data', live: false };
  const time = new Date(lastDataAt).toLocaleTimeString('en-GB');
  if (paused) return { label: `Paused, last data ${time}`, live: false };
  if (now - lastDataAt >= DEFAULT_CONFIG.staleAfterMs) {
    return { label: `No new data since ${time}`, live: false };
  }
  return { label: `Last data ${time}`, live: true };
}

function Topbar() {
  const { paused, togglePaused, now, lastDataAt } = useLiveFeed();
  const feed = describeFeed(lastDataAt, now, paused);
  const action = paused ? 'Resume live feed' : 'Pause live feed';
  const Icon = paused ? Play : Pause;

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:h-20 md:px-8 md:py-0">
        <Brand className="flex md:hidden" />
        <p className="order-last flex w-full items-center gap-2 text-sm text-muted md:order-none md:w-auto">
          <span aria-hidden="true" className="relative flex size-2.5">
            {feed.live && (
              <span className="absolute inset-0 rounded-full bg-online opacity-60 motion-safe:animate-ping" />
            )}
            <span
              className={`relative size-2.5 rounded-full ${feed.live ? 'bg-online' : 'bg-stale'}`}
            />
          </span>
          <span className="tabular-nums">{feed.label}</span>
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
        <RefreshWarning />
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
