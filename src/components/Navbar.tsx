import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import type { PageRoute } from '../types/foodloop';

const PRIMARY_NAV: Array<{ label: string; route: PageRoute }> = [
  { label: 'Home', route: 'home' },
  { label: 'Explore Food', route: 'explore' },
  { label: 'Live Map', route: 'map' },
  { label: 'Fridges', route: 'fridges' },
  { label: 'Dashboards', route: 'dashboards' },
];

const WORKSPACE_TABS: Array<{ label: string; route: PageRoute }> = [
  { label: 'Donate Food', route: 'donate' },
  { label: 'Rescue Tracker', route: 'tracker' },
  { label: 'Community Fridges', route: 'fridges' },
  { label: 'Event Rescue', route: 'events' },
  { label: 'Animal Shelters', route: 'animals' },
  { label: 'Passport & Rewards', route: 'passport' },
  { label: 'WhatsApp Bot', route: 'whatsapp' },
];

export function Navbar() {
  const {
    route,
    setRoute,
    firebaseUser,
    profile,
    setAuthModalOpen,
    logout,
    notifications,
  } = useFoodLoop();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navigate = (r: PageRoute) => {
    setRoute(r);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="no-print sticky top-0 z-50 bg-[#FFF9EF]/95 backdrop-blur-md border-b border-[#202A25]/10">
      {/* Three-Zone Top Bar Contract */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-display text-xl font-extrabold tracking-tight text-[#176B45] whitespace-nowrap shrink-0 cursor-pointer"
        >
          FoodLoop
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#202A25]/75">
          {PRIMARY_NAV.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#176B45] text-[#176B45] font-semibold'
                    : 'border-transparent hover:text-[#176B45]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {firebaseUser ? (
            <div className="hidden sm:flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('dashboards')}
                className="text-xs font-medium text-[#202A25]/80 hover:text-[#176B45] whitespace-nowrap shrink-0 truncate max-w-[160px]"
              >
                {profile?.displayName || firebaseUser.email}
                {unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2 rounded-lg border border-[#202A25]/15 text-xs font-semibold text-[#202A25] hover:bg-[#E8F5EC] transition-colors whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg border border-[#202A25]/12 text-[#202A25]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Secondary Module Strip (visible on desktop for direct access to all specialized FoodLoop modules) */}
      <div className="hidden md:block border-t border-[#202A25]/6 bg-white/70">
        <div className="max-w-7xl mx-auto px-6 h-10 flex items-center gap-6 overflow-x-auto text-xs font-medium text-[#202A25]/70">
          {WORKSPACE_TABS.map((tab) => (
            <button
              key={tab.route}
              type="button"
              onClick={() => navigate(tab.route)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                route === tab.route ? 'text-[#176B45] font-semibold' : 'hover:text-[#176B45]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#202A25]/10 px-4 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {[...PRIMARY_NAV, ...WORKSPACE_TABS]
              .filter((v, i, arr) => arr.findIndex((x) => x.route === v.route) === i)
              .map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                    route === item.route
                      ? 'bg-[#E8F5EC] text-[#176B45] font-semibold'
                      : 'text-[#202A25]/80 hover:bg-[#FFF9EF]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
          </div>
          <div className="pt-2 border-t border-[#202A25]/10">
            {firebaseUser ? (
              <button
                type="button"
                onClick={logout}
                className="w-full py-2.5 rounded-lg border border-[#202A25]/15 text-sm font-semibold text-[#202A25]"
              >
                Sign Out ({profile?.displayName || 'Account'})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full py-2.5 rounded-lg bg-[#176B45] text-white text-sm font-semibold"
              >
                Sign In / Get Started
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
