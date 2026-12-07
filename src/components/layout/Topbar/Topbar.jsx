import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  User,
  Settings,
  LogOut,
  ChevronDown,
  Building2,
} from 'lucide-react';
import { logout, selectUser } from '../../../features/auth/authSlice.js';
import { initials } from '../../../utils/format.js';
import { PATHS } from '../../../routes/routePaths.js';
import { BrandSwitcher } from '../../../features/brands/components/BrandSwitcher.jsx';

export function Topbar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close user menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  // Close user menu on ESC
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    // Clear active brand on logout
    localStorage.removeItem('socialdesk_active_brand');
    dispatch(logout());
    navigate(PATHS.login, { replace: true });
  };

  const handleNavigate = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  return (
    <header className="relative z-30 flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6">
      {/* ═══ LEFT: Brand Switcher ═══ */}
      <div className="flex items-center gap-4">
        <BrandSwitcher />
      </div>

      {/* ═══ RIGHT: User Menu ═══ */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 transition hover:border-slate-200 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:gap-3"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls="topbar-account-menu"
          aria-label={`Account menu for ${user?.name || user?.email || 'User'}`}
        >
          <div className="hidden text-right sm:block">
            <div className="text-sm font-medium text-slate-800">
              {user?.name || 'User'}
            </div>
            <div className="text-xs text-slate-500">
              {user?.email || 'Email unavailable'}
            </div>
          </div>

          <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-sm font-semibold text-indigo-700 ring-2 ring-white shadow-sm">
            {initials(user?.name || user?.email || 'U')}
          </div>

          <ChevronDown
            size={16}
            className={`text-slate-400 transition-transform duration-200 ${
              menuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {menuOpen && (
          <div
            id="topbar-account-menu"
            role="menu"
            className="absolute right-0 z-50 mt-2 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 ring-1 ring-black/5"
          >
            {/* User info */}
            <div className="border-b border-slate-100 bg-gradient-to-br from-indigo-50/80 via-white to-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-base font-semibold text-indigo-700 ring-4 ring-white shadow-sm">
                  {initials(user?.name || user?.email || 'U')}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {user?.name || 'User'}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-500">
                    {user?.email || 'Email unavailable'}
                  </div>
                </div>
              </div>
              {user?.role && user.role !== 'user' && (
                <div className="mt-3 inline-flex items-center rounded-full border border-indigo-100 bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                  {String(user.role).replaceAll('_', ' ')} account
                </div>
              )}
            </div>

            {/* Menu items */}
            <div className="space-y-1 px-2 py-2">
              <button
                type="button"
                onClick={() => handleNavigate(PATHS.profile)}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-indigo-50/70 hover:text-indigo-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                role="menuitem"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-500 transition group-hover:bg-white group-hover:text-indigo-600"><User size={17} /></span>
                <span><span className="block font-medium">Profile</span><span className="mt-0.5 block text-xs text-slate-400">Manage your account details</span></span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate(PATHS.brandSettings)}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-indigo-50/70 hover:text-indigo-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                role="menuitem"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-500 transition group-hover:bg-white group-hover:text-indigo-600"><Settings size={17} /></span>
                <span><span className="block font-medium">Brand settings</span><span className="mt-0.5 block text-xs text-slate-400">Customize your brand profile</span></span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate(PATHS.brands)}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-indigo-50/70 hover:text-indigo-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                role="menuitem"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-500 transition group-hover:bg-white group-hover:text-indigo-600"><Building2 size={17} /></span>
                <span><span className="block font-medium">Manage brands</span><span className="mt-0.5 block text-xs text-slate-400">Switch or add a workspace brand</span></span>
              </button>
            </div>

            {/* Logout */}
            <div className="border-t border-slate-100 bg-slate-50/60 px-2 py-2">
              <button
                type="button"
                onClick={handleLogout}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
                role="menuitem"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-red-500 shadow-sm transition group-hover:bg-red-100"><LogOut size={17} /></span>
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
