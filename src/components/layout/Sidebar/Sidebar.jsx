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
  Crown,
  Settings,
} from 'lucide-react';
import { PATHS } from '../../../routes/routePaths.js';

export function Sidebar() {
  const user = useSelector((s) => s.auth.user);

  const isAdmin = user?.role === 'admin';
  const isSuperAdmin = user?.role === 'superadmin';

  const items = [
    { to: PATHS.overview, label: 'Overview', icon: Home },
    { to: PATHS.brands, label: 'Brands', icon: Building2 },      // ⭐ NEW
    { to: PATHS.accounts, label: 'Social Accounts', icon: Users },
    { to: PATHS.posts, label: 'Posts', icon: FileText },
    { to: PATHS.calendar, label: 'Calendar', icon: Calendar },
    { to: PATHS.brandSettings, label: 'Brand Settings', icon: Settings },
    ...(isAdmin
      ? [{ to: PATHS.approval, label: 'Approval Center', icon: CheckSquare }]
      : []),

    // ⭐ Admin ONLY
    ...(isAdmin
      ? [{ to: PATHS.admin, label: 'Admin Panel', icon: Shield }]
      : []),

    // ⭐ SuperAdmin ONLY
    ...(isSuperAdmin
      ? [{ to: PATHS.superadmin, label: 'SuperAdmin', icon: Crown }]
      : []),
  ];

  return (
    <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white md:flex">
      <div className="px-5 py-3 text-lg font-semibold tracking-tight text-slate-900">SocialDesk</div>

      <nav className="mt-1 flex-1 space-y-0.5 px-2">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                isActive
                  ? 'bg-brand-50 font-medium text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            <Icon size={17} />
            <span className="flex-1">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        ILLUSTRATIVE WORKSPACE
      </div>
    </aside>
  );
}
