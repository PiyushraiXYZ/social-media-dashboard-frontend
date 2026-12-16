
import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import {
  UserRound,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';

import {
  logout,
  selectUser,
} from '../../../features/auth/authSlice.js';

import { ProfileAvatar } from '../../ui/Avatar/ProfileAvatar.jsx';
import { PATHS } from '../../../routes/routePaths.js';

import { BrandSwitcher } from '../../../features/brands/components/BrandSwitcher.jsx';
import { OverviewNotificationBell } from '../../../features/notifications/components/OverviewNotificationBell.jsx';


export function Topbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const user = useSelector(selectUser);
  const isSuperAdmin = String(user?.role || '').toLowerCase().replace(/[\s_-]/g, '') === 'superadmin';

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const normalizedRole = String(user?.role || 'user')
    .toLowerCase()
    .replaceAll('_', ' ');

  const roleLabel =
    normalizedRole === 'superadmin' || normalizedRole === 'super admin'
      ? 'Super Admin'
      : normalizedRole.replace(/\b\w/g, (letter) => letter.toUpperCase());


  // Close menu when clicking outside
  useEffect(() => {
    const handler = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.addEventListener('mousedown', handler);
    }

    return () => {
      document.removeEventListener('mousedown', handler);
    };
  }, [menuOpen]);


  // Close menu using Escape
  useEffect(() => {
    const handler = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.addEventListener('keydown', handler);
    }

    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [menuOpen]);


  // Logout
  const handleLogout = () => {
    setMenuOpen(false);

    localStorage.removeItem('socialdesk_active_brand');

    dispatch(logout());

    navigate(PATHS.login, { replace: true });
  };


  // Navigate to profile
  const handleNavigate = (path) => {
    setMenuOpen(false);
    navigate(path);
  };


  return (
    <header className="
      relative z-50 flex min-w-0 items-center
      justify-between border-b border-slate-200/80
      bg-white px-4 py-2.5
      transition-colors duration-200
      sm:px-6
    ">

      {/* LEFT: BRAND SWITCHER */}

      <div className="flex min-w-0 items-center gap-4">
        {!isSuperAdmin && location.pathname !== PATHS.overview && (
          <BrandSwitcher />
        )}
      </div>


      {/* RIGHT: NOTIFICATIONS + ACCOUNT */}

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {!isSuperAdmin && <OverviewNotificationBell />}


        {/* ACCOUNT MENU */}

        <div className="relative" ref={menuRef}>

          {/* Account Trigger */}

          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className={`
              group relative flex items-center gap-2
              rounded-xl border p-1.5
              transition-all duration-300 ease-out
              focus:outline-none
              focus-visible:ring-4 focus-visible:ring-indigo-100
              active:scale-[0.97]
              sm:gap-2.5 sm:pl-2
              ${
                menuOpen
                  ? 'border-indigo-200 bg-indigo-50/70 shadow-sm'
                  : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50'
              }
            `}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls="topbar-account-menu"
            aria-label={`Account menu for ${user?.name || user?.email || 'User'}`}
          >

            {/* Avatar */}

            <span className="
              relative grid h-9 w-9 shrink-0 overflow-hidden
              place-items-center rounded-xl
              bg-gradient-to-br from-indigo-500
              via-indigo-600 to-violet-600
              text-xs font-bold text-white
              shadow-sm shadow-indigo-200
              ring-2 ring-white
              transition-all duration-300
              group-hover:scale-105
              group-hover:shadow-md
              group-hover:shadow-indigo-200
            ">
              <ProfileAvatar
                user={user}
                className="absolute inset-0 overflow-hidden rounded-xl"
                fallbackClassName="bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-xs font-bold text-white"
              />

              <span className="
                absolute -bottom-0.5 -right-0.5
                h-2.5 w-2.5 rounded-full
                border-2 border-white bg-emerald-500
              " />
            </span>


            {/* Chevron */}

            <ChevronDown
              size={16}
              strokeWidth={2}
              className={`
                hidden text-slate-400
                transition-transform duration-300
                sm:block
                ${menuOpen ? 'rotate-180 text-indigo-600' : 'group-hover:text-slate-600'}
              `}
            />

          </button>


          {/* DROPDOWN */}

          {menuOpen && (
            <div
              id="topbar-account-menu"
              role="menu"
              aria-label="Account options"
              className="
                absolute right-0 top-full z-50
                mt-3 w-[min(21rem,calc(100vw-1.5rem))]
                overflow-hidden rounded-2xl
                border border-slate-200/80
                bg-white
                shadow-2xl shadow-slate-900/10
                ring-1 ring-black/[0.03]
                animate-[account-dropdown-in_180ms_ease-out]
              "
            >

              {/* USER INFORMATION */}

              <div className="
                relative overflow-hidden
                border-b border-slate-100
                bg-gradient-to-br
                from-indigo-50/80 via-white to-violet-50/60
                px-5 py-5
              ">

                {/* Background Decoration */}

                <div className="
                  pointer-events-none absolute
                  -right-10 -top-14 h-36 w-36
                  rounded-full bg-indigo-200/20 blur-3xl
                " />


                <div className="relative flex items-center gap-3">

                  {/* Large Avatar */}

                  <div className="
                    relative grid h-14 w-14 shrink-0 overflow-hidden
                    place-items-center rounded-2xl
                    bg-gradient-to-br from-indigo-500
                    via-indigo-600 to-violet-600
                    text-base font-bold text-white
                    shadow-lg shadow-indigo-200/60
                    ring-4 ring-white
                    transition-transform duration-300
                    hover:rotate-3 hover:scale-105
                  ">
                    <ProfileAvatar
                      user={user}
                      className="absolute inset-0 overflow-hidden rounded-2xl"
                      fallbackClassName="bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-base font-bold text-white"
                    />

                    <span className="
                      absolute -bottom-1 -right-1
                      h-3.5 w-3.5 rounded-full
                      border-[3px] border-white
                      bg-emerald-500
                    " />
                  </div>


                  {/* User Details */}

                  <div className="min-w-0 flex-1">

                    <h3 className="
                      truncate text-[15px]
                      font-bold tracking-tight
                      text-slate-900
                    ">
                      {user?.name || 'User'}
                    </h3>

                    <p className="
                      mt-1 truncate text-xs
                      font-medium text-slate-500
                    ">
                      {user?.email || 'Email unavailable'}
                    </p>

                    <div className="
                      mt-2 flex items-center gap-1.5
                      text-[10px] font-semibold
                      text-emerald-600
                    ">
                      <span className="
                        h-1.5 w-1.5 rounded-full
                        bg-emerald-500
                      " />
                      Active account
                    </div>

                  </div>

                </div>


                {/* Role Badge */}

                <div className="relative mt-4">
                  <span className="
                    inline-flex items-center gap-1.5
                    rounded-full border border-indigo-100
                    bg-white/90 px-3 py-1.5
                    text-[10px] font-bold
                    uppercase tracking-wider
                    text-indigo-700
                    shadow-sm shadow-indigo-100/40
                  ">
                    <ShieldCheck size={12} />
                    {roleLabel} Account
                  </span>
                </div>

              </div>


              {/* MENU OPTIONS */}

              <div className="space-y-1.5 p-2.5">

                <p className="
                  px-3 pb-1 pt-1
                  text-[9px] font-bold
                  uppercase tracking-[0.15em]
                  text-slate-400
                ">
                  Account settings
                </p>


                {/* PROFILE */}
                <button
                  type="button"
                  onClick={() => handleNavigate(PATHS.profile)}
                  className="
                    group flex w-full items-center
                    gap-3 rounded-xl border border-transparent
                    px-3 py-3 text-left
                    transition-all duration-200
                    hover:border-indigo-100
                    hover:bg-indigo-50/70
                    active:scale-[0.99]
                    focus:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-indigo-300
                  "
                  role="menuitem"
                >

                  <span className="
                    grid h-10 w-10 shrink-0
                    place-items-center rounded-xl
                    bg-slate-50 text-slate-500
                    ring-1 ring-slate-100
                    transition-all duration-200
                    group-hover:scale-105
                    group-hover:bg-indigo-100
                    group-hover:text-indigo-700
                    group-hover:ring-indigo-100
                  ">
                    <UserRound size={19} strokeWidth={1.9} />
                  </span>


                  <span className="min-w-0 flex-1">

                    <span className="
                      block text-[13px] font-bold
                      text-slate-800
                      transition-colors
                      group-hover:text-indigo-800
                    ">
                      Profile
                    </span>

                    <span className="
                      mt-0.5 block text-[11px]
                      font-medium text-slate-400
                      transition-colors
                      group-hover:text-indigo-500
                    ">
                      Manage your account details
                    </span>

                  </span>


                  <ArrowUpRight
                    size={16}
                    className="
                      shrink-0 text-slate-300
                      opacity-0 transition-all duration-200
                      group-hover:translate-x-0.5
                      group-hover:-translate-y-0.5
                      group-hover:text-indigo-500
                      group-hover:opacity-100
                    "
                  />

                </button>

              </div>


              {/* SIGN OUT */}

              <div className="
                border-t border-slate-100
                bg-slate-50/70 p-2.5
              ">

                <button
                  type="button"
                  onClick={handleLogout}
                  className="
                    group flex w-full items-center
                    gap-3 rounded-xl border border-transparent
                    px-3 py-3 text-left
                    transition-all duration-200
                    hover:border-rose-100
                    hover:bg-rose-50
                    active:scale-[0.99]
                    focus:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-rose-300
                  "
                  role="menuitem"
                >

                  <span className="
                    grid h-10 w-10 shrink-0
                    place-items-center rounded-xl
                    bg-white text-rose-500
                    shadow-sm ring-1 ring-slate-100
                    transition-all duration-200
                    group-hover:scale-105
                    group-hover:bg-rose-100
                    group-hover:text-rose-600
                    group-hover:ring-rose-100
                  ">
                    <LogOut size={18} strokeWidth={2} />
                  </span>


                  <span className="flex-1">

                    <span className="
                      block text-[13px] font-bold
                      text-rose-600
                      transition-colors
                      group-hover:text-rose-700
                    ">
                      Sign out
                    </span>

                    <span className="
                      mt-0.5 block text-[11px]
                      font-medium text-slate-400
                      group-hover:text-rose-400
                    ">
                      Securely end your session
                    </span>

                  </span>

                  <ChevronDown
                    size={15}
                    className="
                      -rotate-90 text-slate-300
                      transition-all duration-200
                      group-hover:translate-x-0.5
                      group-hover:text-rose-500
                    "
                  />

                </button>

              </div>

            </div>
          )}

        </div>

      </div>

    </header>
  );
}
