import { Building2, FileText, ShieldCheck, Users } from 'lucide-react';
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
  const adminsQuery = useListAllUsersQuery({ page: 1, limit: 1, role: 'ADMIN' }, countsQueryOptions);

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
    { label: 'Organizations', value: organizationCount, query: { isLoading, isError }, icon: Building2, color: 'text-indigo-600', background: 'bg-indigo-50' },
    { label: 'Organization admins', value: getTotal(adminsQuery.data, 'users'), query: adminsQuery, icon: ShieldCheck, color: 'text-violet-600', background: 'bg-violet-50' },
    { label: 'Users across organizations', value: getTotal(usersQuery.data, 'users'), query: usersQuery, icon: Users, color: 'text-blue-600', background: 'bg-blue-50' },
    { label: 'Posts across organizations', value: totalPosts, query: postsQuery, icon: FileText, color: 'text-emerald-600', background: 'bg-emerald-50' },
  ];

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <section className="rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm sm:px-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">Super Admin</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Organization Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Live totals for the organizations and admins managed from your superadmin account.
        </p>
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
          <section className="space-y-3">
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
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <Card title="Posts by status" subtitle="All posts created across managed organizations">
                  <div className="h-[260px] w-full">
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
                <Card title="Post distribution" subtitle={`${analytics.success_rate}% publishing success rate`}>
                  <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
                    <div className="relative h-[240px] w-full max-w-[260px] shrink-0">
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
                        <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex min-w-0 items-center gap-2 text-slate-500"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
                          <span className="font-semibold tabular-nums text-slate-700">{item.value.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </section>

          <section aria-label="Organization totals" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, query, icon: Icon, color, background }) => (
              <Card key={label}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{query.isLoading || query.isError ? '—' : value.toLocaleString()}</p>
                    {query.isError && <p className="mt-1 text-xs text-red-600">Could not load this total</p>}
                  </div>
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${background} ${color}`}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                </div>
              </Card>
            ))}
          </section>

          <Card title="Organizations you manage" subtitle="User and post totals for each organization">
            {organizations.length === 0 ? (
              <p className="text-sm text-slate-500">No organizations have been created yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="px-3 pb-3 font-semibold">Organization</th>
                      <th className="px-3 pb-3 font-semibold">Admin</th>
                      <th className="px-3 pb-3 text-right font-semibold">Users</th>
                      <th className="px-3 pb-3 text-right font-semibold">Posts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {organizations.map((organization, index) => (
                      <tr key={organization.id ?? organization.admin_id ?? organization.email ?? index} className="border-b border-slate-50 last:border-0">
                        <td className="px-3 py-3 font-semibold text-slate-800">{organization.org_name || 'Unnamed organization'}</td>
                        <td className="px-3 py-3 text-slate-600">{organization.email || '—'}</td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-700">{organization.user_count == null ? '—' : Number(organization.user_count).toLocaleString()}</td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-700">{organization.post_count == null ? '—' : Number(organization.post_count).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

        </>
      )}
    </main>
  );
}
