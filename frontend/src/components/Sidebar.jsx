import React, { memo, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CreditCard,
  HeartPulse,
  Home,
  LogOut,
  Menu,
  Repeat,
  Settings,
  Target,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const MENU_ITEMS = [
  { text: 'Dashboard', path: '/', icon: Home },
  { text: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
  { text: 'Budgets', path: '/budgets', icon: Wallet },
  { text: 'Analytics', path: '/analytics', icon: BarChart3 },
  { text: 'Recurring Payments', path: '/recurring-payments', icon: Repeat, dividerBefore: true },
  { text: 'Savings Goals', path: '/savings-goals', icon: Target },
  { text: 'Accounts', path: '/accounts', icon: CreditCard, dividerBefore: true },
  { text: 'Settings', path: '/settings', icon: Settings },
];

const Sidebar = memo(({ isCollapsed, setCollapsed, user, onLogout, financialHealthRate }) => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFooterMenu, setOpenFooterMenu] = useState(null);
  const profileImage = user?.profileImage || user?.avatar || user?.image;
  const profileOpen = openFooterMenu?.menu === 'profile' && openFooterMenu.locationKey === location.key;
  const helpOpen = openFooterMenu?.menu === 'help' && openFooterMenu.locationKey === location.key;

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileOpen]);

  const name = user?.name || 'Your profile';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
  const hasHealthData = Number.isFinite(financialHealthRate);
  const healthProgress = hasHealthData ? Math.min(Math.max(financialHealthRate, 0), 100) : 0;
  const healthLabel = !hasHealthData
    ? 'Financial health'
    : financialHealthRate < 0
      ? 'Expenses exceed income'
      : financialHealthRate >= 20
        ? 'Healthy savings'
        : 'Building savings';
  const healthDetail = hasHealthData
    ? `${financialHealthRate.toFixed(1)}% savings rate`
    : 'Add income to track your savings rate';

  const renderMenuItem = ({ text, path, icon: Icon, dividerBefore }) => (
    <li key={path} className={dividerBefore ? 'mt-3 border-t border-gray-100 pt-3' : ''}>
      <NavLink
        to={path}
        end={path === '/'}
        onClick={() => {
          setMobileOpen(false);
          setOpenFooterMenu(null);
        }}
        title={isCollapsed ? text : undefined}
        aria-label={text}
        className={({ isActive }) => `group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
          isCollapsed ? 'lg:justify-center lg:px-0' : ''
        } ${isActive
          ? 'bg-teal-50 text-teal-800'
          : 'text-gray-600 hover:bg-teal-50/70 hover:text-teal-800'
        }`}
      >
        {({ isActive }) => (
          <>
            <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} className={`shrink-0 ${isActive ? 'text-teal-700' : 'text-gray-500 group-hover:text-teal-700'}`} />
            <span className={isCollapsed ? 'lg:hidden' : ''}>{text}</span>
            {isCollapsed && (
              <span className="pointer-events-none absolute left-full top-1/2 z-[70] ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 lg:block hidden">
                {text}
              </span>
            )}
          </>
        )}
      </NavLink>
    </li>
  );

  const footerLinkClass = `group relative flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
    isCollapsed ? 'lg:justify-center lg:px-0' : ''
  }`;

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-gray-900/35 lg:hidden"
        />
      )}

      <aside
        id="primary-sidebar"
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-gray-100 bg-white shadow-xl transition-[transform,width] duration-200 ease-out lg:top-16 lg:z-30 lg:max-w-none lg:translate-x-0 lg:shadow-sm ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        <div className={`flex min-h-14 items-center justify-between border-b border-gray-100 px-4 lg:justify-end ${isCollapsed ? 'lg:px-2' : 'lg:px-3'}`}>
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 lg:hidden">Navigation</span>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
          >
            <X size={19} />
          </button>
          <button
            type="button"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={isCollapsed}
            aria-controls="primary-sidebar"
            onClick={() => setCollapsed((collapsed) => !collapsed)}
            className="hidden rounded-lg p-2 text-gray-500 transition-colors hover:bg-teal-50 hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 lg:inline-flex"
          >
            {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Primary">
          <ul className="space-y-1">
            {MENU_ITEMS.map(renderMenuItem)}
          </ul>
        </nav>

        <div className="relative space-y-2 border-t border-gray-100 p-3">
          <div
            title={isCollapsed ? `${healthLabel}: ${healthDetail}` : undefined}
            className={`rounded-xl border border-teal-100 bg-teal-50/80 p-3 ${isCollapsed ? 'lg:flex lg:justify-center lg:p-2' : ''}`}
          >
            <div className={`flex items-center gap-2 ${isCollapsed ? 'lg:justify-center' : ''}`}>
              <HeartPulse size={18} className="shrink-0 text-teal-700" />
              <div className={isCollapsed ? 'lg:hidden' : ''}>
                <p className="text-xs font-semibold text-gray-800">{healthLabel}</p>
                <p className="mt-0.5 text-[11px] text-gray-500">{healthDetail}</p>
              </div>
            </div>
            <div className={`mt-2 h-1.5 overflow-hidden rounded-full bg-teal-100 ${isCollapsed ? 'lg:mt-1 lg:w-10' : ''}`}>
              <div className="h-full rounded-full bg-teal-600 transition-[width] duration-300" style={{ width: `${healthProgress}%` }} />
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={helpOpen}
              aria-label="Help and support"
              title={isCollapsed ? 'Help & Support' : undefined}
              onClick={() => {
                setOpenFooterMenu(helpOpen ? null : { menu: 'help', locationKey: location.key });
              }}
              className={footerLinkClass}
            >
              <CircleHelp size={18} className="shrink-0 text-gray-500" />
              <span className={isCollapsed ? 'lg:hidden' : ''}>Help &amp; Support</span>
              {isCollapsed && <span className="pointer-events-none absolute left-full top-1/2 z-[70] ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg group-hover:opacity-100 lg:block">{'Help & Support'}</span>}
            </button>
            {helpOpen && (
              <div className="absolute bottom-full left-0 z-[70] mb-2 w-64 rounded-xl border border-gray-100 bg-white p-4 shadow-xl">
                <h2 className="text-sm font-semibold text-gray-800">Need a hand?</h2>
                <p className="mt-1 text-xs leading-5 text-gray-500">Review recent activity or visit your account settings for help managing Gullak.</p>
                <div className="mt-3 flex flex-col gap-1">
                  <Link to="/transactions" onClick={() => setOpenFooterMenu(null)} className="rounded-lg px-2 py-1.5 text-sm text-teal-700 hover:bg-teal-50">View transactions</Link>
                  <Link to="/settings" onClick={() => setOpenFooterMenu(null)} className="rounded-lg px-2 py-1.5 text-sm text-teal-700 hover:bg-teal-50">Account settings</Link>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={profileOpen}
              aria-label={`Profile menu for ${name}`}
              title={isCollapsed ? name : undefined}
              onClick={() => {
                setOpenFooterMenu(profileOpen ? null : { menu: 'profile', locationKey: location.key });
              }}
              className={`${footerLinkClass} ${isCollapsed ? 'lg:min-h-12' : 'min-h-14'}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {profileImage
                  ? <img src={profileImage} alt={`${name} profile`} className="h-full w-full rounded-full object-cover" />
                  : initials}
              </span>
              <span className={`min-w-0 flex-1 text-left ${isCollapsed ? 'lg:hidden' : ''}`}>
                <span className="block truncate text-sm font-semibold text-gray-800">{name}</span>
                <span className="block truncate text-xs font-normal text-gray-500">{user?.email || 'Personal account'}</span>
              </span>
              <ChevronDown size={16} className={`shrink-0 text-gray-400 transition-transform ${profileOpen ? 'rotate-180' : ''} ${isCollapsed ? 'lg:hidden' : ''}`} />
            </button>
            {profileOpen && (
              <div className="absolute bottom-full left-0 z-[70] mb-2 w-full min-w-52 rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl">
                <Link to="/accounts" onClick={() => setOpenFooterMenu(null)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-800">
                  <UserRound size={16} /> Account profile
                </Link>
                <Link to="/settings" onClick={() => setOpenFooterMenu(null)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-800">
                  <Settings size={16} /> Settings
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onLogout}
            title={isCollapsed ? 'Log out' : undefined}
            className={`${footerLinkClass} text-gray-600 hover:bg-red-50 hover:text-red-700`}
          >
            <LogOut size={18} className="shrink-0" />
            <span className={isCollapsed ? 'lg:hidden' : ''}>Log out</span>
            {isCollapsed && <span className="pointer-events-none absolute left-full top-1/2 z-[70] ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg group-hover:opacity-100 lg:block">Log out</span>}
          </button>
        </div>
      </aside>

      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={mobileOpen}
        aria-controls="primary-sidebar"
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-5 left-4 z-30 flex h-12 w-12 items-center justify-center rounded-xl border border-teal-100 bg-white text-teal-700 shadow-lg transition-colors hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 lg:hidden"
      >
        <Menu size={21} />
      </button>
    </>
  );
});

Sidebar.displayName = 'Sidebar';

export default Sidebar;
