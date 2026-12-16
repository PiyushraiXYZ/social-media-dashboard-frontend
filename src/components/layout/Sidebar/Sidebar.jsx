import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Home,
  Building2,
  FileText,
  CheckSquare,
  Calendar,
  Users,
  Shield,
  Crown,
  Settings,
  Menu,
} from 'lucide-react';
import { PATHS } from '../../../routes/routePaths.js';

export function Sidebar() {
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  const normalizedRole = String(user?.role || '').toLowerCase().replace(/[\s_-]/g, '');
  const isAdmin = normalizedRole === 'admin';
  const isSuperAdmin = normalizedRole === 'superadmin';

  const workspaceItems = [
    { to: PATHS.overview, label: 'Overview', icon: Home },
    { to: PATHS.brands, label: 'Brands', icon: Building2 },
    { to: PATHS.accounts, label: 'Social Accounts', icon: Users },
    { to: PATHS.posts, label: 'Posts', icon: FileText },
    { to: PATHS.calendar, label: 'Calendar', icon: Calendar },
    { to: PATHS.brandSettings, label: 'Brand Settings', icon: Settings },
    ...(isAdmin ? [{ to: PATHS.approval, label: 'Approval Center', icon: CheckSquare }] : []),
    ...(isAdmin ? [{ to: PATHS.admin, label: 'Admin Panel', icon: Shield }] : []),
  ];
  const items = isSuperAdmin
    ? [
        { to: PATHS.overview, label: 'Overview', icon: Home },
        { to: PATHS.superadmin, label: 'Superadmin', icon: Crown },

      ]
    : workspaceItems;

  return (
    <aside className={`relative z-40 flex h-full shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-300 ease-in-out motion-reduce:transition-none ${collapsed ? 'w-20' : 'w-56 sm:w-64'}`}>
      <div className={`flex h-20 shrink-0 items-center border-b border-slate-100/80 bg-gradient-to-b from-white to-slate-50/60 ${collapsed ? 'justify-between gap-0 px-1' : 'justify-between gap-2 px-3 sm:px-4'}`}>
        {collapsed ? (
          <div className="h-10 w-10 shrink-0 overflow-hidden" aria-label="SocialDesk">
            <img
              src="/socialdesk-full-logo.png"
              alt="SocialDesk mark"
              className="h-20 w-20 max-w-none object-cover"
              style={{ transform: 'translate(-25%, -12.5%)' }}
            />
          </div>
        ) : (
          <img
            src="/socialdesk-full-logo.png"
            alt="SocialDesk"
            className="h-20 w-32 shrink-0 object-cover"
          />
        )}
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className={`grid shrink-0 place-items-center rounded-xl bg-white/80 text-slate-500 shadow-sm ring-1 ring-slate-200/80 transition duration-200 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${collapsed ? 'h-8 w-8' : 'h-9 w-9'}`}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <Menu size={20} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 px-2" aria-label="Main navigation">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={label}
            aria-describedby={`sidebar-tooltip-${to.replace(/[^a-zA-Z0-9]/g, '-')}`}
            className={({ isActive }) =>
              `group relative flex h-10 items-center rounded-xl text-sm transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${
                isActive
                  ? 'bg-brand-50 font-semibold text-brand-700 shadow-sm shadow-brand-900/5'
                  : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-sm hover:shadow-indigo-100/70'
              }`
            }
          >
            <Icon size={19} className="shrink-0 transition-transform duration-200 ease-out group-hover:scale-110" />
            {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
            <span
              id={`sidebar-tooltip-${to.replace(/[^a-zA-Z0-9]/g, '-')}`}
              role="tooltip"
              className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${collapsed ? 'left-full ml-2' : 'left-1/2 top-full mt-1 -translate-x-1/2'}`}
            >
              {label}
            </span>
          </NavLink>
        ))}
        {!collapsed && isSuperAdmin && (
          <div className="pt-2">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Management Workspace
            </p>
            <div className="space-y-1">
              {[
                { value: 'users', label: 'All Users' },
                { value: 'posts', label: 'All Posts' },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => navigate({ pathname: PATHS.superadmin, search: `?tab=${value}` })}
                  className="flex h-9 w-full items-center rounded-lg px-3 pl-6 text-left text-sm font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className={`overflow-hidden border-t border-slate-100 py-3 text-xs text-slate-500 transition-all duration-200 ${collapsed ? 'px-2 text-center' : 'px-5'}`}>
        {!collapsed && <span className="whitespace-nowrap">SOCIAL MEDIA WORKSPACE</span>}
      </div>
    </aside>
  );
}
