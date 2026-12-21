import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  isAdmin: boolean;
  isMainAdmin?: boolean;
  onAdminTab?: (tab: string) => void;
  activeAdminTab?: string;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/executives', label: 'Leadership' },
  { to: '/memos', label: 'Bulletin' },
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/map', label: 'Campus map' },
  { to: '/complaints', label: 'Complaints' },
  { to: '/about', label: 'About' },
];

export function Navbar({ isAdmin, isMainAdmin = false, onAdminTab, activeAdminTab }: NavbarProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const adminTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'upload-memo', label: 'Bulletin' },
    { id: 'add-event', label: 'Events' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'complaints', label: 'Complaints' },
    { id: 'directory', label: 'Directory' },
    ...(isMainAdmin ? [{ id: 'admins', label: 'Admins' }] : []),
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 h-20 flex items-center justify-between px-6 md:px-10 bg-[var(--surface-header)] border-b border-[var(--hairline)] shadow-[var(--shadow-header)] backdrop-blur-md transition-colors duration-300">
        {isAdminRoute && isAdmin ? (
          <button
            type="button"
            onClick={() => onAdminTab?.('overview')}
            className="font-serif-editorial text-[20px] md:text-[22px] tracking-[0.22em] font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            RUNSA
          </button>
        ) : (
          <Link
            to="/"
            className="font-serif-editorial text-[20px] md:text-[22px] tracking-[0.22em] font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
          >
            RUNSA
          </Link>
        )}

        {isAdminRoute && isAdmin ? (
          <nav className="hidden lg:flex items-center gap-7" aria-label="Admin sections">
            {adminTabs.map((t) => {
              const active =
                activeAdminTab === t.id ||
                (t.id === 'upload-memo' && activeAdminTab === 'upload-flyer');
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onAdminTab?.(t.id)}
                  className={`text-[10.5px] tracking-[0.18em] uppercase font-normal transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[var(--accent)] font-medium'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[10.5px] tracking-[0.18em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[var(--accent)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-4 sm:gap-5 shrink-0">
          {isAdminRoute && isAdmin && (
            <Link
              to="/"
              className="hidden sm:inline-block text-[10px] tracking-[0.18em] uppercase text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
            >
              Student Hub ↗
            </Link>
          )}
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation sidebar"
            className="group p-2.5 -mr-2.5 grid grid-cols-3 gap-[4px] focus:outline-none cursor-pointer"
          >
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className="w-[3.5px] h-[3.5px] bg-[var(--text-primary)] group-hover:bg-[var(--accent)] transition-colors"
              />
            ))}
          </button>
        </div>
      </header>

      {/* Blurred backdrop over the rest of the screen */}
      <div
        onClick={() => setSidebarOpen(false)}
        className={`fixed inset-0 z-50 bg-black/30 dark:bg-black/55 backdrop-blur-md transition-opacity duration-300 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!sidebarOpen}
      />

      {/* Content-fitted navigation sidebar */}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-50 w-fit max-w-[90vw] rounded-l-2xl bg-[var(--surface-drawer)] border-l border-[var(--hairline)] flex flex-col justify-between p-6 sm:p-10 shadow-2xl transition-transform duration-300 ease-out ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Navigation Sidebar"
        aria-hidden={!sidebarOpen}
      >
        <div className="flex items-center justify-between gap-10">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="font-serif-editorial text-[18px] tracking-[0.22em] text-[var(--text-primary)] whitespace-nowrap"
          >
            RUNSA
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation sidebar"
            className="p-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex flex-col gap-2.5 sm:gap-3 my-auto overflow-y-auto editorial-scroll py-4 pr-2">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `font-serif-editorial text-lg sm:text-xl whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-primary)] hover:text-[var(--accent)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `font-serif-editorial text-lg sm:text-xl pt-2 whitespace-nowrap transition-colors ${
                isActive ? 'text-[var(--gold)]' : 'text-[var(--gold)] opacity-85 hover:opacity-100'
              }`
            }
          >
            {isAdmin ? 'Admin Console' : 'Admin'}
          </NavLink>
        </nav>

        <div className="space-y-3 pt-4 border-t border-[var(--hairline)]">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Appearance
            </span>
            <ThemeToggle compact />
          </div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)] whitespace-nowrap">
            Redeemer&apos;s University · Ede
          </div>
        </div>
      </aside>
    </>
  );
}
