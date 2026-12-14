
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

import {
  ShieldCheck,
  Building2,
  Users,
  FileText,
  Plus,
  ChevronRight,
  Sparkles,
  Globe2,
  ArrowUpRight,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Tabs } from '../../../components/ui/Tabs/Tabs.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';

import { OrganizationsTable } from '../components/OrganizationsTable.jsx';
import { AllUsersTable } from '../components/AllUsersTable.jsx';
import { AllPostsTable } from '../components/AllPostsTable.jsx';
import { CreateAdminModal } from '../components/CreateAdminModal.jsx';
import {
  useListOrganizationsQuery,
  useListAllUsersQuery,
  useListAllPostsQuery,
} from '../api.js';

import { PATHS } from '../../../routes/routePaths.js';

const tabConfig = [
  {
    value: 'organizations',
    label: 'Organizations',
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

function getRecordsAndTotal(data, key) {
  const records = Array.isArray(data)
    ? data
    : Array.isArray(data?.[key])
      ? data[key]
      : Array.isArray(data?.data?.[key])
        ? data.data[key]
        : [];
  const total = data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? records.length;
  return { records, total };
}

export function SuperAdminDashboardPage() {
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const [tab, setTab] = useState('organizations');
  const [createOpen, setCreateOpen] = useState(false);
  const organizationsQuery = useListOrganizationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });
  const countsQueryOptions = {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  };
  const adminsQuery = useListAllUsersQuery({ page: 1, limit: 1, role: 'ADMIN' }, countsQueryOptions);
  const usersQuery = useListAllUsersQuery({ page: 1, limit: 1, role: 'USER' }, countsQueryOptions);
  const postsQuery = useListAllPostsQuery(undefined, countsQueryOptions);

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
  const organizations = getRecordsAndTotal(organizationsQuery.data, 'organizations');
  const admins = getRecordsAndTotal(adminsQuery.data, 'users');
  const users = getRecordsAndTotal(usersQuery.data, 'users');
  const posts = getRecordsAndTotal(postsQuery.data, 'posts');
  const overviewStats = [
    { label: 'Organizations managed', value: organizations.total, icon: Building2, query: organizationsQuery },
    { label: 'Organization admins', value: admins.total, icon: ShieldCheck, query: adminsQuery },
    { label: 'Users across organizations', value: users.total, icon: Users, query: usersQuery },
    { label: 'Posts across organizations', value: posts.total, icon: FileText, query: postsQuery },
  ];

  return (
    <div className="superadmin-page space-y-6 pb-8">

      {/* Page Heading */}
      <div className="sa-animate sa-delay-1">
        <PageHeader
          eyebrow="PLATFORM CONTROL CENTER"
          title="Super Admin"
          subtitle="Manage your platform, organizations, users and content from one central workspace."
          actions={
            tab === 'organizations' ? (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus size={17} className="mr-2" />
                Create Admin
              </Button>
            ) : null
          }
        />
      </div>

      {/* Live platform overview */}
      <section aria-label="Platform overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overviewStats.map(({ label, value, icon: Icon, query }) => (
          <Card key={label} className="!p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                  {query.isLoading || query.isError ? '—' : Number(value).toLocaleString()}
                </p>
                {query.isError && <p className="mt-1 text-xs text-red-600">Could not load this total</p>}
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon size={19} aria-hidden="true" />
              </span>
            </div>
          </Card>
        ))}
      </section>

      {/* Premium Admin Banner */}
      <div className="sa-banner sa-animate sa-delay-2 group relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/80 to-violet-50/70 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/60 sm:p-6">

        <div className="sa-glow pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-indigo-300/20 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-violet-300/20 blur-3xl transition-transform duration-700 group-hover:scale-150" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div className="flex items-start gap-4">

            <div className="sa-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-sm transition-all duration-300 group-hover:rotate-[-6deg] group-hover:scale-110 group-hover:border-indigo-200 group-hover:shadow-md">
              <ShieldCheck size={25} />
            </div>

            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-slate-900 transition-colors group-hover:text-indigo-700">
                  Platform Administration
                </h2>

                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Super Admin
                </span>
              </div>

              <p className="max-w-xl text-sm leading-relaxed text-slate-500">
                You have access to the complete platform management
                workspace. Control organizations, oversee users and
                monitor content operations.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-white bg-white/80 px-3 py-2 shadow-sm transition-all duration-300 hover:border-emerald-200 hover:bg-emerald-50/70 sm:self-center">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold text-slate-600">
              Super Admin workspace
            </span>
          </div>

        </div>
      </div>

      {/* Main Workspace */}
      <div className="sa-animate sa-delay-3">
        <Card>
          <div className="space-y-5">

            {/* Workspace Header */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    Management Workspace
                  </h2>
                  <Sparkles size={15} className="sa-sparkle text-indigo-500" />
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  Access and manage different areas of your platform.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-600">
                <Globe2 size={15} />
                Global platform
                <ArrowUpRight size={13} />
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="overflow-x-auto border-b border-slate-100">
              <Tabs
                active={tab}
                onChange={setTab}
                tabs={tabConfig.map(({ value, label }) => ({
                  value,
                  label,
                }))}
              />
            </div>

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
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="group/add inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition-all duration-200 hover:gap-2.5 hover:text-indigo-800"
                >
                  Add organization admin
                  <ChevronRight
                    size={15}
                    className="transition-transform duration-200 group-hover/add:translate-x-1"
                  />
                </button>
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

      {/* Create Admin Modal */}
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
