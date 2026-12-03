import { Outlet } from 'react-router-dom';
import { Sidebar } from '../Sidebar/Sidebar.jsx';
import { Topbar } from '../Topbar/Topbar.jsx';
import { AIChatWidget } from '../../../features/ai/components/AIChatWidget.jsx';

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="min-w-0 flex-1 overflow-y-auto px-6 py-6">
          <Outlet />
        </main>
      </div>

      {/* ⭐ Global AI Assistant */}
      <AIChatWidget />
    </div>
  );
}
