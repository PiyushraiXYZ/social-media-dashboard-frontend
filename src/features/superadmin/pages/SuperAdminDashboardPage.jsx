
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';

import {
  Building2,
  Users,
  FileText,
  Plus,
} from 'lucide-react';

import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';

import { OrganizationsTable } from '../components/OrganizationsTable.jsx';
import { AllUsersTable } from '../components/AllUsersTable.jsx';
import { AllPostsTable } from '../components/AllPostsTable.jsx';
import { CreateAdminModal } from '../components/CreateAdminModal.jsx';
import { PATHS } from '../../../routes/routePaths.js';

const tabConfig = [
  {
    value: 'organizations',
    label: 'Admin',
    icon: Building2,
    description: 'Manage platform organizations and administrators.',
  },
  {
    value: 'users',
    label: 'All Users',
    icon: Users,
    description: 'Monitor and manage registered platform users.',
  },
  {
    value: 'posts',
    label: 'All Posts',
    icon: FileText,
    description: 'Review content activity across organizations.',
  },
];

export function SuperAdminDashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useSelector((s) => s.auth.user);

  const requestedTab = searchParams.get('tab');
  const tab = tabConfig.some((item) => item.value === requestedTab) ? requestedTab : 'organizations';
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (user && String(user.role || '').toLowerCase().replace(/[\s_-]/g, '') !== 'superadmin') {
      navigate(PATHS.overview, { replace: true });
    }
  }, [user, navigate]);

  if (String(user?.role || '').toLowerCase().replace(/[\s_-]/g, '') !== 'superadmin') {
    return null;
  }

  const activeTab = tabConfig.find((item) => item.value === tab);
  const ActiveIcon = activeTab?.icon || Building2;
  return (
    <div className="superadmin-page space-y-6 pb-8">

      {/* Main Workspace */}
      <div className="sa-animate sa-delay-3">
        <Card>
          <div className="space-y-5">

            {/* Active Tab Details */}
            <div
              key={tab}
              className="sa-tab-content flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 transition-all duration-300 hover:rotate-6 hover:scale-110 hover:bg-indigo-100">
                  <ActiveIcon size={19} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    {activeTab?.label}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeTab?.description}
                  </p>
                </div>

              </div>

              {tab === 'organizations' && (
                <Button onClick={() => setCreateOpen(true)} className="self-start sm:self-center">
                  <Plus size={17} className="mr-2" />
                  Create Admin
                </Button>
              )}

            </div>

            {/* Table Content */}
            <div
              key={`table-${tab}`}
              className="sa-table-content min-w-0 overflow-hidden rounded-xl border border-slate-100 bg-white transition-all duration-300 hover:border-slate-200 hover:shadow-sm"
            >
              {tab === 'organizations' && <OrganizationsTable />}
              {tab === 'users' && <AllUsersTable />}
              {tab === 'posts' && <AllPostsTable />}
            </div>

          </div>
        </Card>
      </div>

      <CreateAdminModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      {/* Scoped Animations */}
      <style>{`
        .superadmin-page .sa-animate {
          animation: saFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .superadmin-page .sa-delay-1 { animation-delay: 0.04s; }
        .superadmin-page .sa-delay-2 { animation-delay: 0.12s; }
        .superadmin-page .sa-delay-3 { animation-delay: 0.20s; }

        .superadmin-page .sa-tab-content {
          animation: saTabEnter 0.3s ease both;
        }

        .superadmin-page .sa-table-content {
          animation: saTableEnter 0.35s ease both;
        }

        .superadmin-page .sa-glow {
          transition: opacity 0.4s ease, transform 0.7s ease;
        }

        .superadmin-page .sa-banner:hover .sa-glow {
          opacity: 1.5;
          transform: scale(1.15);
        }

        .superadmin-page .sa-sparkle {
          animation: saSparkle 3s ease-in-out infinite;
        }

        @keyframes saFadeUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes saTabEnter {
          from {
            opacity: 0;
            transform: translateY(7px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes saTableEnter {
          from {
            opacity: 0;
            transform: translateY(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes saSparkle {
          0%, 100% {
            transform: scale(1);
            opacity: 0.7;
          }
          50% {
            transform: scale(1.2);
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .superadmin-page *,
          .superadmin-page *::before,
          .superadmin-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

    </div>
  );
}
