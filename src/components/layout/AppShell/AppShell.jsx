import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Sidebar } from '../Sidebar/Sidebar.jsx';
import { Topbar } from '../Topbar/Topbar.jsx';
import { AIChatWidget } from '../../../features/ai/components/AIChatWidget.jsx';
import { selectUser } from '../../../features/auth/authSlice.js';

function RoleUrlSync() {
  const user = useSelector(selectUser);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const role = String(user.role || 'user').toLowerCase().replaceAll(' ', '_');
    const params = new URLSearchParams(location.search);
    if (params.get('role') === role) return;
    params.set('role', role);
    const search = params.toString();
    navigate({
      pathname: location.pathname,
      search: search ? `?${search}` : '',
      hash: location.hash,
    }, { replace: true, state: location.state });
  }, [user, location.pathname, location.search, location.hash, location.state, navigate]);

  return null;
}

export function AppShell() {
  return (
    <div className="flex h-dvh min-h-0 w-full overflow-hidden bg-slate-50">
      <RoleUrlSync />
      <Sidebar />
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col transition-[flex-basis,width] duration-300 ease-in-out motion-reduce:transition-none">
        <Topbar />
        <main className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          <Outlet />
        </main>
      </div>

      {/* ⭐ Global AI Assistant */}
      <AIChatWidget />
    </div>
  );
}
