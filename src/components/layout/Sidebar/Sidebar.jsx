import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Home,
  Building2,
  FileText,
  CheckSquare,
  Calendar,
  Users,
  Shield,
  Settings,
  History,
} from 'lucide-react';
import { PATHS } from '../../../routes/routePaths.js';

export function Sidebar() {
  const user = useSelector((s) => s.auth.user);
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  const normalizedRole = String(user?.role || '').toLowerCase().replace(/[\s_-]/g, '');
  const isAdmin = normalizedRole === 'admin';
  const isSuperAdmin = normalizedRole === 'superadmin';

  const groups = isSuperAdmin
    ? [{ label: 'Platform', items: [
        { to: PATHS.overview, label: 'Overview', icon: Home },
        { to: PATHS.superadminManagement, label: 'Management Workspace', icon: Building2 },
        { to: PATHS.superadminActivity, label: 'Activity Log', icon: History },
      ] }]
    : [
        { label: 'Workspace', items: [
          { to: PATHS.overview, label: 'Overview', icon: Home },
          { to: PATHS.brands, label: 'Brands', icon: Building2 },
          { to: PATHS.accounts, label: 'Social Accounts', icon: Users },
        ] },
        { label: 'Publishing', items: [
          { to: PATHS.posts, label: 'Posts', icon: FileText },
          { to: PATHS.calendar, label: 'Calendar', icon: Calendar },
          ...(isAdmin ? [{ to: PATHS.approval, label: 'Approval Center', icon: CheckSquare }] : []),
        ] },
        { label: isAdmin ? 'Administration' : 'Settings', items: [
          { to: PATHS.brandSettings, label: 'Brand Settings', icon: Settings },
          ...(isAdmin ? [{ to: PATHS.admin, label: 'Admin Panel', icon: Shield }] : []),
        ] },
      ];

  return (
    <aside className={`relative z-40 flex h-full shrink-0 flex-col border-r border-slate-200/80 bg-white transition-[width] duration-300 ease-in-out motion-reduce:transition-none ${collapsed ? 'w-20' : 'w-56 sm:w-64'}`}>
      <div className={`flex h-20 shrink-0 items-center border-b border-slate-100 bg-gradient-to-b from-white to-slate-50/70 ${collapsed ? 'justify-between gap-0 px-1' : 'justify-between gap-2 px-3 sm:px-4'}`}>
        <a href={PATHS.overview} aria-label="SocialDesk overview" className="shrink-0 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300">
          {collapsed ? (
          <div className="grid h-10 w-10 shrink-0 place-items-center">
            <img src="/socialdesk-favicon.svg" alt="SocialDesk mark" className="h-10 w-10 object-contain" />
          </div>
        ) : (
          <img src="/socialdesk-full-logo.png" alt="SocialDesk" className="h-auto w-40 max-w-full shrink-0 object-contain" />
        )}
        </a>
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className={`grid shrink-0 place-items-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${collapsed ? 'h-8 w-8' : 'h-9 w-9'}`}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span
            aria-hidden="true"
            className={`flex h-[14px] w-[16px] flex-col justify-center gap-[3px] transition-transform duration-300 ${collapsed ? 'rotate-90' : 'rotate-0'}`}
          >
            <span className="h-[2px] w-full rounded-full bg-current" />
            <span className="h-[2px] w-full rounded-full bg-current" />
            <span className="h-[2px] w-full rounded-full bg-current" />
          </span>
        </button>
      </div>

      <nav className={`flex-1 overflow-y-auto py-4 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="Main navigation">
        {groups.map(({ label: groupLabel, items }, groupIndex) => (
          <section key={groupLabel} className={groupIndex ? 'mt-5' : ''} aria-label={groupLabel}>
            {!collapsed && <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{groupLabel}</h2>}
            <div className="space-y-1">
              {items.map(({ to, label, icon: Icon }) => {
                const tooltipId = `sidebar-tooltip-${to.replace(/[^a-zA-Z0-9]/g, '-')}`;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    aria-label={label}
                    aria-describedby={collapsed ? tooltipId : undefined}
                    className={({ isActive }) =>
                      `group relative flex h-10 items-center rounded-xl text-sm transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${
                        isActive
                          ? 'bg-brand-50 font-semibold text-brand-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`
                    }
                  >
                    {({ isActive }) => <>
                      {isActive && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-500" aria-hidden="true" />}
                      <Icon size={18} strokeWidth={isActive ? 2.2 : 1.9} className="shrink-0 transition-colors group-hover:text-brand-600" aria-hidden="true" />
                      {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
                      {collapsed && <span id={tooltipId} role="tooltip" className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{label}</span>}
                    </>}
                  </NavLink>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

    </aside>
  );
}





