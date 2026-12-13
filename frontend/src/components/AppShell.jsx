import { Menu } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { useApp } from '../context/AppContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { Sidebar } from './Sidebar.jsx';

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('edubot:sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const mainRef = useRef(null);
  const location = useLocation();
  const { isGuest } = useAuth();
  const isTutorRoute = location.pathname === '/';

  const sidebarWidthClass = sidebarCollapsed ? 'w-[76px]' : 'w-[248px]';
  const contentOffsetClass = sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]';

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem('edubot:sidebar-collapsed', String(next));
      return next;
    });
  }

  useEffect(() => {
    mainRef.current?.focus();
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[var(--surface)] focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-[var(--text)]">
        Skip to main content
      </a>

      <aside className={`fixed inset-y-0 left-0 z-40 hidden border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 lg:block ${sidebarWidthClass}`}>
        <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button type="button" className="absolute inset-0 bg-black/45" onClick={() => setDrawerOpen(false)} aria-label="Close navigation overlay" />
          <aside className="relative h-full w-[min(86vw,320px)] border-r border-[var(--border)] bg-[var(--surface)] shadow-2xl">
            <Sidebar onClose={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className={`transition-[padding-left] duration-200 ${contentOffsetClass}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 backdrop-blur-sm sm:px-6 lg:hidden">
          <button type="button" onClick={() => setDrawerOpen(true)} className="grid size-11 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]" aria-label="Open navigation">
            <Menu size={21} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            {isTutorRoute ? <><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--primary-600)]">AI tutor</p><p className="truncate text-base font-bold tracking-[-0.025em] text-[var(--text)]">Let&apos;s work through it</p></> : <span className="text-sm font-bold tracking-[-0.02em] text-[var(--text)]">EduBot</span>}
          </div>
          <ThemeToggle />
        </header>

        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/95 px-8 backdrop-blur-sm lg:flex">
          <div>{isTutorRoute ? <><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--primary-600)]">AI tutor</p><p className="mt-0.5 text-xl font-bold tracking-[-0.035em] text-[var(--text)]">Let&apos;s work through it</p></> : <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-tertiary)]">Your study space</p>}</div>
          <div className="flex items-center gap-3">
            {isGuest && <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]">Guest session</span>}
            <ThemeToggle />
          </div>
        </header>

        <main id="main-content" ref={mainRef} tabIndex="-1" className="min-h-[calc(100dvh-4rem)] outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
