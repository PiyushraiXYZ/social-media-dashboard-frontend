import { Building2, ClipboardCheck, FileText, Users } from 'lucide-react';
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
  return Number(data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? data?.[key]?.length ?? data?.data?.[key]?.length ?? 0);
}

function normalizeStatus(status) {
  return String(status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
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

export function SuperAdminWorkspaceOverview() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useListOrganizationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });
  const postsQuery = useListAllPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });
  const countsQueryOptions = {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  };
  const usersQuery = useListAllUsersQuery({ page: 1, limit: 1, role: 'USER' }, countsQueryOptions);

  const organizations = getOrganizations(data);
  const organizationCount = Number(
    data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? organizations.length,
  );
  const allPosts = getPosts(postsQuery.data);
  const countStatus = (statuses) => allPosts.filter((post) => statuses.includes(normalizeStatus(post.status))).length;
  const published = countStatus(['posted', 'published', 'publication_success']);
  const scheduled = countStatus(['scheduled']);
  const failed = countStatus(['failed', 'failure', 'publication_failed']);
  const expired = countStatus(['expired']);
  const awaitingHrApproval = countStatus([
    'awaiting_hr_approval', 'pending_hr_approval', 'hr_approval_pending', 'awaiting_hr',
    'awaiting_approval', 'pending_approval', 'pending',
  ]);
  const awaitingAdminApproval = countStatus([
    'awaiting_admin_approval', 'pending_admin_approval', 'admin_approval_pending', 'awaiting_admin',
  ]);
  const cancelled = countStatus(['cancelled', 'canceled']);
  const skipped = countStatus(['skipped']);
  const totalPosts = Number(
    postsQuery.data?.total ?? postsQuery.data?.count ?? postsQuery.data?.data?.total ?? postsQuery.data?.data?.count ?? allPosts.length,
  );
  const platformTotals = {};
  allPosts.forEach((post) => {
    const values = post.platforms || post.platform || [];
    (Array.isArray(values) ? values : String(values).split(',')).forEach((item) => {
      const platform = typeof item === 'string' ? item.trim() : item?.platform || item?.name;
      if (platform) platformTotals[platform.toLowerCase()] = (platformTotals[platform.toLowerCase()] || 0) + 1;
    });
  });
  const analytics = {
    summary: {
      posted: published,
      scheduled,
      failed,
      expired,
      awaiting_hr_approval: awaitingHrApproval,
      awaiting_admin_approval: awaitingAdminApproval,
      cancelled,
      skipped,
      total: totalPosts,
    },
    platforms: platformTotals,
    success_rate: published + failed ? Math.round((published / (published + failed)) * 100) : 0,
  };
  const knownStatusTotal = published + scheduled + failed + expired
    + awaitingHrApproval + awaitingAdminApproval + cancelled + skipped;
  const chartData = [
    { name: 'Published', posts: published },
    { name: 'Scheduled', posts: scheduled },
    { name: 'Failed', posts: failed },
    { name: 'Expired', posts: expired },
    { name: 'Pending Approval', posts: awaitingHrApproval + awaitingAdminApproval },
    { name: 'Cancelled', posts: cancelled },
    { name: 'Skipped', posts: skipped },
    { name: 'Other', posts: Math.max(0, totalPosts - knownStatusTotal) },
  ].filter((item) => item.posts > 0);
  const analyticsData = chartData.map((item) => ({ name: item.name, value: item.posts, color: POST_STATUS_COLORS[item.name] }));

  const stats = [
    { label: 'Admins Managed', value: organizationCount, query: { isLoading, isError }, icon: Building2, color: 'text-indigo-600', background: 'bg-indigo-50', accent: 'bg-indigo-500' },
    { label: 'Users Managed', value: getTotal(usersQuery.data, 'users'), query: usersQuery, icon: Users, color: 'text-blue-600', background: 'bg-blue-50', accent: 'bg-blue-500' },
    { label: 'Posts Managed', value: totalPosts, query: postsQuery, icon: FileText, color: 'text-emerald-600', background: 'bg-emerald-50', accent: 'bg-emerald-500' },
  ];

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-4 pb-6">
      <section className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-indigo-50/50 px-5 py-3.5 shadow-sm sm:px-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">Super Admin</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">Organization Overview</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Live totals for the organizations and admins managed from your superadmin account.
        </p>
      </section>

      <section aria-label="Organization totals" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, query, icon: Icon, color, background, accent }) => (
          <article key={label} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
            <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} aria-hidden="true" />
            <div className="flex items-center justify-between gap-3 pl-1">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-slate-900">{query.isLoading || query.isError ? '—' : value.toLocaleString()}</p>
                {query.isError && <p className="mt-1 text-[11px] text-red-600">Could not load this total</p>}
              </div>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${background} ${color}`}>
                <Icon size={19} aria-hidden="true" />
              </span>
            </div>
          </article>
        ))}
      </section>
      <section aria-label="Superadmin shortcuts" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate(`${PATHS.superadminManagement}?tab=approvals`)}
          className="flex min-h-[108px] items-center gap-4 rounded-2xl border border-indigo-200 bg-white px-5 py-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
        >
          <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-2xl bg-slate-50 text-slate-500">
            <ClipboardCheck size={27} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-lg font-semibold text-slate-800">Admin Post Approvals</span>
            <span className="mt-0.5 block text-sm text-slate-500">Review admin-created posts</span>
          </span>
        </button>
      </section>
      {isError && (
        <Alert tone="danger" title="Could not load organization overview">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      )}

      {isLoading ? (
        <Skeleton rows={4} />
      ) : !isError && (
        <>
          <section className="space-y-2.5">
            <div className="px-1">
              <h2 className="text-sm font-semibold text-slate-800">Platform post performance</h2>
            </div>
            {postsQuery.isLoading ? (
              <Skeleton rows={3} />
            ) : postsQuery.isError ? (
              <Alert tone="danger" title="Could not load platform post analytics">
                {postsQuery.error?.data?.detail || postsQuery.error?.error || 'Network error'}
              </Alert>
            ) : (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md" title="Posts by status" subtitle="All posts created across managed organizations">
                  <div className="h-[230px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                        <CartesianGrid stroke="#F1F5F9" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="posts" name="Posts" radius={[5, 5, 0, 0]} maxBarSize={36}>
                          {chartData.map((entry) => <Cell key={entry.name} fill={POST_STATUS_COLORS[entry.name]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
                <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md" title="Post distribution" subtitle={`${analytics.success_rate}% publishing success rate`}>
                  <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
                    <div className="relative h-[215px] w-full max-w-[240px] shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={analyticsData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={65} outerRadius={90} paddingAngle={3} stroke="none">
                            {analyticsData.map((item) => <Cell key={item.name} fill={item.color} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-slate-800">{totalPosts.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400">Total Posts</span>
                      </div>
                    </div>
                    <div className="grid w-full grid-cols-1 gap-2 sm:flex-1">
                      {analyticsData.map((item) => (
                        <div key={item.name} className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors duration-150 hover:bg-slate-50">
                          <span className="flex min-w-0 items-center gap-2 text-slate-500 transition-colors group-hover:text-slate-800"><span className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-150 group-hover:scale-125" style={{ backgroundColor: item.color }} />{item.name}</span>
                          <span className="font-semibold tabular-nums text-slate-700">{item.value.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </section>



        </>
      )}
    </main>
  );
}
