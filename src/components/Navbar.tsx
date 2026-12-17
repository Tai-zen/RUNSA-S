import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';

interface NavbarProps {
  isAdmin: boolean;
  onAdminTab?: (tab: string) => void;
  activeAdminTab?: string;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/executives', label: 'Leadership' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/memos', label: 'Bulletin' },
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/map', label: 'Campus map' },
  { to: '/complaints', label: 'Complaints' },
  { to: '/about', label: 'About' },
];

export function Navbar({ isAdmin, onAdminTab, activeAdminTab }: NavbarProps) {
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
    { id: 'complaints', label: 'Complaints' },
    { id: 'directory', label: 'Directory' },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 h-20 flex items-center justify-between px-6 md:px-10 bg-[#05070c]/85 shadow-lg shadow-black/25">
        {isAdminRoute && isAdmin ? (
          <button
            type="button"
            onClick={() => onAdminTab?.('overview')}
            className="font-serif-editorial text-[20px] md:text-[22px] tracking-[0.22em] font-medium text-white hover:text-[#3b82f6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            RUNSA
          </button>
        ) : (
          <Link
            to="/"
            className="font-serif-editorial text-[20px] md:text-[22px] tracking-[0.22em] font-medium text-white hover:text-[#3b82f6] transition-colors whitespace-nowrap shrink-0"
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
                    active ? 'text-[#3b82f6]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[10.5px] tracking-[0.18em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-[#3b82f6] font-medium' : 'text-white/75 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-5 shrink-0">
          {isAdminRoute && isAdmin && (
            <Link
              to="/"
              className="hidden sm:inline-block text-[10px] tracking-[0.18em] uppercase text-white/80 hover:text-[#3b82f6] transition-colors whitespace-nowrap"
            >
              Student Hub ↗
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation sidebar"
            className="group p-2.5 -mr-2.5 grid grid-cols-3 gap-[4px] focus:outline-none cursor-pointer"
          >
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className="w-[3.5px] h-[3.5px] bg-white group-hover:bg-[#3b82f6] transition-colors"
              />
            ))}
          </button>
        </div>
      </header>

      {/* Blurred backdrop over the rest of the screen */}
      <div
        onClick={() => setSidebarOpen(false)}
        className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-md transition-opacity duration-300 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!sidebarOpen}
      />

      {/* Content-fitted navigation sidebar */}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-50 w-fit max-w-[90vw] rounded-l-2xl bg-[#07090f] flex flex-col justify-between p-6 sm:p-10 shadow-2xl transition-transform duration-300 ease-out ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Navigation Sidebar"
        aria-hidden={!sidebarOpen}
      >
        <div className="flex items-center justify-between gap-10">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="font-serif-editorial text-[18px] tracking-[0.22em] text-white whitespace-nowrap"
          >
            RUNSA
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation sidebar"
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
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
                  isActive ? 'text-[#3b82f6]' : 'text-white hover:text-[#3b82f6]'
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
                isActive ? 'text-[#e3b83e]' : 'text-[#e3b83e]/85 hover:text-[#e3b83e]'
              }`
            }
          >
            {isAdmin ? 'Admin Console' : 'Admin'}
          </NavLink>
        </nav>

        <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 whitespace-nowrap">
          Redeemer&apos;s University · Ede
        </div>
      </aside>
    </>
  );
}
