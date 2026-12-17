import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  isAdmin: boolean;
  onAdminTab?: (tab: string) => void;
  activeAdminTab?: string;
}

const publicNavItems = [
  { to: '/', label: 'Home' },
  { to: '/executives', label: 'Leadership' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/memos', label: 'Bulletin' },
  { to: '/events', label: 'Events' },
  { to: '/map', label: 'Campus map' },
];

export function Navbar({ isAdmin, onAdminTab, activeAdminTab }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute && isAdmin) {
    const adminTabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'upload-memo', label: 'Upload memo or flyer' },
      { id: 'add-event', label: 'Add event' },
      { id: 'complaints', label: 'Complaints' },
      { id: 'directory', label: 'Directory' },
    ];

    return (
      <header className="sticky top-0 z-40 bg-[#071F4A] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] h-[70px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onAdminTab?.('overview')}
            className="flex items-center gap-[11px] shrink-0 text-left cursor-pointer"
          >
            <div className="w-[34px] h-[40px] rounded-[10px] bg-[#E8C44C] flex items-center justify-center font-bold text-[18px] text-[#071F4A] shadow-xs">
              R
            </div>
            <div className="leading-tight">
              <div className="font-bold text-[16px] text-white">RUNSA Admin</div>
              <div className="font-medium text-[10px] text-[#C8D7F0]">Content workspace</div>
            </div>
          </button>

          <nav className="hidden lg:flex items-center justify-center gap-[6px] flex-1">
            {adminTabs.map((t) => {
              const active = activeAdminTab === t.id || (t.id === 'upload-memo' && activeAdminTab === 'upload-flyer');
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onAdminTab?.(t.id)}
                  className={`px-3 py-[9px] rounded-[8px] text-[13px] transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#163F87] text-[#F7E8B5] font-semibold'
                      : 'text-[#DCE6F7] font-medium hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="px-[15px] py-[10px] rounded-[9px] bg-[#E8C44C] hover:bg-[#f0cf62] text-[#071F4A] font-semibold text-[13px] transition whitespace-nowrap"
            >
              ← Student hub
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 cursor-pointer"
              aria-label="Toggle admin menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#0A2658] px-5 py-3 space-y-1 animate-fade-in">
            {adminTabs.map((t) => {
              const active = activeAdminTab === t.id || (t.id === 'upload-memo' && activeAdminTab === 'upload-flyer');
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onAdminTab?.(t.id);
                    setMobileOpen(false);
                  }}
                  className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm cursor-pointer ${
                    active ? 'bg-[#163F87] text-[#F7E8B5] font-semibold' : 'text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE4F0]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] h-[70px] flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-[11px] shrink-0">
          <div className="w-[34px] h-[40px] rounded-[10px] bg-[#0B2D6B] border border-[#D4AF37]/40 flex items-center justify-center font-bold text-[18px] text-white">
            R
          </div>
          <div className="leading-tight">
            <div className="font-bold text-[16px] text-[#0B1B3A]">RUNSA</div>
            <div className="font-medium text-[10px] text-[#475B7A]">Student Association</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center justify-center gap-[6px] flex-1">
          {publicNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-3 py-[9px] rounded-[8px] text-[13px] transition whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E8EFFA] text-[#0B2D6B] font-semibold'
                    : 'text-[#314669] font-medium hover:bg-[#F3F6FC] hover:text-[#0B2D6B]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/complaints"
            className="px-[15px] py-[10px] rounded-[9px] bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] transition shadow-xs whitespace-nowrap"
          >
            Make a complaint
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-[#0B1B3A] hover:bg-[#E8EFFA] cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#DCE4F0] bg-white px-5 py-3 space-y-1 animate-fade-in">
          {publicNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm transition ${
                  isActive
                    ? 'bg-[#E8EFFA] text-[#0B2D6B] font-semibold'
                    : 'text-[#314669] font-medium hover:bg-[#F3F6FC]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#314669] hover:bg-[#F3F6FC]"
          >
            About RUNSA
          </Link>
        </div>
      )}
    </header>
  );
}
