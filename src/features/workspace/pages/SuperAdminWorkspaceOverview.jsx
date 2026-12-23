
import {
  Building2,
  ClipboardCheck,
  FileText,
  Users,
  Globe2,
  UserRound,
  ArrowUpRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import {
  useListAllPostsQuery,
  useListAllUsersQuery,
  useListOrganizationsQuery,
  useListSocialAccountsQuery,
  useListPendingAdminPostsQuery,
} from '../../superadmin/api.js';

function getOrganizations(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.organizations)) return data.organizations;
  if (Array.isArray(data?.data?.organizations)) return data.data.organizations;
  return [];
}

function getPosts(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.posts)) return data.posts;
  if (Array.isArray(data?.data?.posts)) return data.data.posts;
  return [];
}

function getTotal(data, key) {
  return Number(
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    data?.[key]?.length ??
    data?.data?.[key]?.length ??
    0
  );
}

function normalizeStatus(status) {
  return String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

const POST_STATUS_COLORS = {
  Published: '#10B981',
  Scheduled: '#6366F1',
  Failed: '#F43F5E',
  Expired: '#F59E0B',
  'Pending Approval': '#8B5CF6',
  Cancelled: '#94A3B8',
  Skipped: '#CBD5E1',
  Other: '#CBD5E1',
};

// Compact and reusable statistic card
function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  accent,
  query,
  onClick,
}) {
  const loading = query?.isLoading;
  const failed = query?.isError;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${loading || failed ? 'unavailable' : value.toLocaleString()}`}
      className="group relative flex min-h-[155px] w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
    >
      <div className={`absolute inset-x-0 top-0 h-1 ${accent}`} />

      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-600 ring-1 ring-slate-100 transition-colors group-hover:bg-indigo-50 group-hover:text-indigo-600">
          <Icon size={21} strokeWidth={1.8} />
        </div>

        <ArrowUpRight
          size={17}
          className="text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500"
        />
      </div>

      <div className="mt-auto pt-4">
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {loading || failed ? '—' : value.toLocaleString()}
        </p>

        <p className="mt-1 text-[11px] text-slate-400">
          {failed ? 'Unable to load data' : helper}
        </p>
      </div>
    </button>
  );
}

// Compact quick action card
function ActionCard({
  title,
  description,
  icon: Icon,
  count,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-[85px] w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
        <Icon size={21} strokeWidth={1.8} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          {count != null && (
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-indigo-700" aria-label={`${count} pending posts`}>
              {count} pending
            </span>
          )}
        </div>

        <p className="mt-0.5 text-xs leading-4 text-slate-500">
          {description}
        </p>
      </div>

      <ArrowUpRight
        size={17}
        className="shrink-0 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600"
      />
    </button>
  );
}

export function SuperAdminWorkspaceOverview() {
  const navigate = useNavigate();

  const { data, isLoading, isError, error } =
    useListOrganizationsQuery(undefined, {
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
      pollingInterval: 30000,
    });

  const postsQuery = useListAllPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30000,
  });

  const countsQueryOptions = {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30000,
  };

  const usersQuery = useListAllUsersQuery(
    { page: 1, limit: 1, role: 'USER' },
    countsQueryOptions
  );

  const socialAccountsQuery = useListSocialAccountsQuery(
    { page: 1, limit: 1, status: 'connected' },
    countsQueryOptions
  );
  const pendingAdminPostsQuery = useListPendingAdminPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30000,
  });

  const organizations = getOrganizations(data);

  const organizationCount = Number(
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    organizations.length
  );

  const allPosts = getPosts(postsQuery.data);
  const pendingAdminPosts = pendingAdminPostsQuery.data?.pending
    || pendingAdminPostsQuery.data?.data?.pending
    || [];
  const pendingAdminPostCount = Number(
    pendingAdminPostsQuery.data?.count
    ?? pendingAdminPostsQuery.data?.data?.count
    ?? pendingAdminPosts.length
  );

  const countStatus = (statuses) =>
    allPosts.filter((post) =>
      statuses.includes(normalizeStatus(post.status))
    ).length;

  const published = countStatus([
    'posted',
    'published',
    'publication_success',
  ]);

  const scheduled = countStatus(['scheduled']);

  const failed = countStatus([
    'failed',
    'failure',
    'publication_failed',
  ]);

  const expired = countStatus(['expired']);

  const awaitingHrApproval = countStatus([
    'awaiting_hr_approval',
    'pending_hr_approval',
    'hr_approval_pending',
    'awaiting_hr',
    'awaiting_approval',
    'pending_approval',
    'pending',
  ]);

  const awaitingAdminApproval = countStatus([
    'awaiting_admin_approval',
    'pending_admin_approval',
    'admin_approval_pending',
    'awaiting_admin',
  ]);

  const cancelled = countStatus(['cancelled', 'canceled']);
  const skipped = countStatus(['skipped']);

  const totalPosts = Number(
    postsQuery.data?.total ??
    postsQuery.data?.count ??
    postsQuery.data?.data?.total ??
    postsQuery.data?.data?.count ??
    allPosts.length
  );

  const knownStatusTotal =
    published +
    scheduled +
    failed +
    expired +
    awaitingHrApproval +
    awaitingAdminApproval +
    cancelled +
    skipped;

  const chartData = [
    { name: 'Published', posts: published },
    { name: 'Scheduled', posts: scheduled },
    { name: 'Failed', posts: failed },
    { name: 'Expired', posts: expired },
    {
      name: 'Pending Approval',
      posts: awaitingHrApproval + awaitingAdminApproval,
    },
    { name: 'Cancelled', posts: cancelled },
    { name: 'Skipped', posts: skipped },
    {
      name: 'Other',
      posts: Math.max(0, totalPosts - knownStatusTotal),
    },
  ].filter((item) => item.posts > 0);

  const analyticsData = chartData.map((item) => ({
    name: item.name,
    value: item.posts,
    color: POST_STATUS_COLORS[item.name],
  }));

  const successRate = published + failed
    ? Math.round((published / (published + failed)) * 100)
    : 0;

  const stats = [
    {
      label: 'Total Admins',
      value: organizationCount,
      helper: 'Registered workspaces',
      query: { isLoading, isError },
      icon: Building2,
      accent: 'bg-indigo-500',
      href: PATHS.superadminManagement,
    },
    {
      label: 'Total Users',
      value: getTotal(usersQuery.data, 'users'),
      helper: 'Across all organizations',
      query: usersQuery,
      icon: Users,
      accent: 'bg-blue-500',
      href: `${PATHS.superadminManagement}?tab=users`,
    },
    {
      label: 'Total Posts',
      value: totalPosts,
      helper: 'Created across the platform',
      query: postsQuery,
      icon: FileText,
      accent: 'bg-emerald-500',
      href: `${PATHS.superadminManagement}?tab=posts`,
    },
    {
      label: 'Connected Accounts',
      value: getTotal(socialAccountsQuery.data, 'social_accounts'),
      helper: 'Across all organizations',
      query: socialAccountsQuery,
      icon: Globe2,
      accent: 'bg-amber-500',
      href: PATHS.superadminSocialAccounts,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-4 pb-4">

      {/* Statistics */}
      <section className="space-y-2">
        <div className="px-1">
          <h2 className="text-sm font-bold text-slate-800">
            Platform Overview
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard
              key={stat.label}
              {...stat}
              onClick={() => navigate(stat.href)}
            />
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="space-y-2">
        <div className="px-1">
          <h2 className="text-sm font-bold text-slate-800">
            Quick Actions
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <ActionCard
            title="Admin Post Approvals"
            description="Review and manage admin-created posts awaiting approval."
            icon={ClipboardCheck}
            count={pendingAdminPostsQuery.isLoading || pendingAdminPostsQuery.isError ? null : pendingAdminPostCount}
            onClick={() => navigate(PATHS.superadminApprovals)}
          />

          <ActionCard
            title="Temporary Assignments"
            description="Review and complete pending user assignments."
            icon={UserRound}
            onClick={() =>
              navigate(PATHS.superadminTemporaryAssignments)
            }
          />
        </div>
      </section>

      {/* Error */}
      {isError && (
        <Alert
          tone="danger"
          title="Could not load organization overview"
        >
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      )}

      {/* Analytics */}
      {isLoading ? (
        <Skeleton rows={4} />
      ) : !isError && (
        <section className="space-y-2">
          <div className="px-1">
            <h2 className="text-sm font-bold text-slate-800">
              Platform Analytics
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              
            </p>
          </div>

          {postsQuery.isLoading ? (
            <Skeleton rows={3} />
          ) : postsQuery.isError ? (
            <Alert
              tone="danger"
              title="Could not load platform post analytics"
            >
              {postsQuery.error?.data?.detail ||
                postsQuery.error?.error ||
                'Network error'}
            </Alert>
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

              {/* Bar Chart */}
              <Card
                className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                title="Posts by Status"
                subtitle="Publishing activity across all organizations"
              >
                <div className="h-[240px] w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{
                        top: 8,
                        right: 8,
                        left: -20,
                        bottom: 8,
                      }}
                    >
                      <CartesianGrid
                        stroke="#F1F5F9"
                        strokeDasharray="4 4"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        tick={{
                          fill: '#94A3B8',
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                        height={48}
                      />

                      <YAxis
                        allowDecimals={false}
                        tick={{
                          fill: '#94A3B8',
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip
                        cursor={{ fill: '#F8FAFC' }}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
                          fontSize: '12px',
                        }}
                      />

                      <Bar
                        dataKey="posts"
                        name="Posts"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={36}
                      >
                        {chartData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={POST_STATUS_COLORS[entry.name]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Pie Chart */}
              <Card
                className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                title="Post Distribution"
                subtitle={`${successRate}% publishing success rate`}
              >
                <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 pt-1 sm:flex-row sm:gap-3">

                  <div className="relative h-[210px] w-full max-w-[230px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analyticsData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={86}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {analyticsData.map((item) => (
                            <Cell
                              key={item.name}
                              fill={item.color}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #E2E8F0',
                            boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold tracking-tight text-slate-800">
                        {totalPosts.toLocaleString()}
                      </span>
                      <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        Total Posts
                      </span>
                    </div>
                  </div>

                  <div className="grid w-full grid-cols-1 gap-1 px-2 sm:flex-1">
                    {analyticsData.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors hover:bg-slate-50"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: item.color,
                            }}
                          />

                          <span className="truncate text-xs font-medium text-slate-500">
                            {item.name}
                          </span>
                        </div>

                        <span className="text-xs font-bold tabular-nums text-slate-800">
                          {item.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
