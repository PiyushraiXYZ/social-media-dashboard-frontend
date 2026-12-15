
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  LayoutDashboard,
  Sparkles,
  TrendingUp,
  Activity,
  PieChart as PieChartIcon,
  BarChart3,
  Tags,
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

import { StatsCards } from '../components/StatsCards.jsx';
import { UpcomingSchedule } from '../components/UpcomingSchedule.jsx';
import { RecentActivity } from '../components/RecentActivity.jsx';
import { useGetAnalyticsQuery } from '../api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';

import {
  setStats,
  setPlatforms,
  setSuccessRate,
} from '../workspaceSlice.js';

import { useListHrPendingApprovalsQuery } from '../../approval/api.js';

import {
  useListPostsQuery,
  useUpcomingPostsQuery,
} from '../../posts/api.js';

import { BrandSwitcher } from '../../brands/components/BrandSwitcher.jsx';
import { isUpcomingApprovedPost } from '../scheduleUtils.js';
import { isPostOwnedByUser } from '../../posts/postOwnership.js';
import { SuperAdminWorkspaceOverview } from './SuperAdminWorkspaceOverview.jsx';
import { useListPendingCategoryRequestsQuery } from '../../admin/api.js';
import { PATHS } from '../../../routes/routePaths.js';

const OVERVIEW_STATUS = {
  published: new Set(['posted', 'published', 'publication_success']),
  failed: new Set(['failed', 'failure', 'publication_failed']),
  expired: new Set(['expired']),
  awaitingHrApproval: new Set([
    'awaiting_hr_approval', 'pending_hr_approval', 'hr_approval_pending', 'awaiting_hr',
    'awaiting_approval', 'pending_approval', 'pending',
  ]),
  awaitingAdminApproval: new Set([
    'awaiting_admin_approval', 'pending_admin_approval', 'admin_approval_pending', 'awaiting_admin',
  ]),
};

function hasPostStatus(post, statuses) {
  const status = String(post.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  return statuses.has(status);
}

const chartTooltipStyle = {
  borderRadius: '10px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 4px 15px rgba(15, 23, 42, 0.08)',
  fontSize: '12px',
};

// --------------------------------------------------
// Reusable Analytics Card
// --------------------------------------------------

function AnalyticsCard({ title, subtitle, icon: Icon, children }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-md sm:p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon size={18} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-800">
            {title}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {subtitle}
          </p>
        </div>
      </div>

      {children}
    </div>
  );
}

// --------------------------------------------------
// Post Analytics
// --------------------------------------------------

function PostAnalytics({ analytics, isLoading, isError, error }) {
  const summary = analytics?.summary || {};
  const numberOrZero = (value) => Number(value) || 0;
  const published = numberOrZero(summary.posted);
  const scheduled = numberOrZero(summary.scheduled);
  const failed = numberOrZero(summary.failed);
  const expired = numberOrZero(summary.expired);
  const awaitingApproval = numberOrZero(summary.awaiting_hr_approval)
    + numberOrZero(summary.awaiting_admin_approval);
  const cancelled = numberOrZero(summary.cancelled);
  const skipped = numberOrZero(summary.skipped);
  const totalPosts = numberOrZero(summary.total);
  const knownStatusTotal = published + scheduled + failed + expired + awaitingApproval + cancelled + skipped;
  const distribution = [
    { name: 'Published', value: published, color: '#10B981' },
    { name: 'Scheduled', value: scheduled, color: '#6366F1' },
    { name: 'Failed', value: failed, color: '#F43F5E' },
    { name: 'Expired', value: expired, color: '#F59E0B' },
    { name: 'Pending Approval', value: awaitingApproval, color: '#8B5CF6' },
    { name: 'Cancelled', value: cancelled, color: '#94A3B8' },
    { name: 'Skipped', value: skipped, color: '#CBD5E1' },
    { name: 'Other', value: Math.max(0, totalPosts - knownStatusTotal), color: '#CBD5E1' },
  ].filter((item) => item.value > 0);
  const statusData = distribution.map(({ name, value }) => ({ name, posts: value }));
  const platforms = Object.entries(analytics?.platforms || {}).map(([name, value]) => ({
    name: name.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    posts: numberOrZero(value),
  }));
  const successRate = numberOrZero(analytics?.success_rate);
  const successfulPublishes = published;
  const publishingResults = [
    { name: 'Successful', value: successfulPublishes, color: '#10B981' },
    { name: 'Failed', value: failed, color: '#F43F5E' },
  ];

  return (
    <section className="space-y-3">
      <div className="px-1">
        <h2 className="text-sm font-semibold text-slate-800">Post Analytics</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Live publishing activity from your workspace
        </p>
      </div>

      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <Alert tone="danger" title="Could not load post analytics">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <AnalyticsCard
            title="Posts by Status"
            subtitle="Current post totals by status"
            icon={TrendingUp}
          >
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#F1F5F9" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="posts" name="Posts" radius={[5, 5, 0, 0]} maxBarSize={36}>
                    {statusData.map((entry, index) => (
                      <Cell key={entry.name} fill={distribution[index]?.color || '#6366F1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Post Distribution"
            subtitle="Breakdown of posts by current status"
            icon={PieChartIcon}
          >
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
              <div className="relative h-[210px] w-full max-w-[230px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={65} outerRadius={88} paddingAngle={3} stroke="none">
                      {distribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={chartTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-slate-800">{totalPosts.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400">Total Posts</span>
                </div>
              </div>
              <div className="grid w-full grid-cols-1 gap-3 sm:flex-1">
                {distribution.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="truncate text-xs text-slate-500">{item.name}</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-slate-700">{item.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Platform Performance"
            subtitle="Post totals across connected platforms"
            icon={BarChart3}
          >
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platforms} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#F1F5F9" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="posts" name="Posts" fill="#6366F1" radius={[5, 5, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Publishing Success"
            subtitle="Successful and failed publishing totals"
            icon={Activity}
          >
            <div className="flex h-[250px] flex-col justify-center gap-7 px-2 sm:px-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-600">Success rate</span>
                  <span className="text-2xl font-bold tabular-nums text-emerald-600">{successRate.toLocaleString()}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, successRate))}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {publishingResults.map((item) => (
                  <div key={item.name} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                    <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </div>
                    <div className="text-2xl font-semibold tabular-nums text-slate-800">{item.value.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          </AnalyticsCard>
        </div>
      )}
    </section>
  );
}

// --------------------------------------------------
// Main Workspace Overview Page
// --------------------------------------------------

function WorkspaceOverviewContent() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role || '').toLowerCase();

  const showHrQueue = role === 'user' || role === 'hr';
  const {
    data: pendingCategoryData,
    isLoading: isPendingCategoryLoading,
    isError: isPendingCategoryError,
  } = useListPendingCategoryRequestsQuery(undefined, {
    skip: role !== 'admin',
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const pendingCategoryResponse = pendingCategoryData?.data ?? pendingCategoryData ?? {};
  const pendingCategoryRequests = Array.isArray(pendingCategoryResponse?.requests)
    ? pendingCategoryResponse.requests
    : Array.isArray(pendingCategoryResponse) ? pendingCategoryResponse : [];
  const pendingCategoryCount = Number.isFinite(pendingCategoryResponse?.count)
    ? pendingCategoryResponse.count
    : pendingCategoryRequests.length;

  const {
    data: hrPendingData,
    isLoading: hrPendingLoading,
    isError: hrPendingError,
  } = useListHrPendingApprovalsQuery(undefined, {
    skip: !showHrQueue,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  const hrPendingResponse = hrPendingData?.data ?? hrPendingData ?? {};
  const hrPendingPosts = Array.isArray(hrPendingResponse)
    ? hrPendingResponse
    : Array.isArray(hrPendingResponse.pending)
      ? hrPendingResponse.pending
      : [];
  const pendingReviewCount = hrPendingLoading || hrPendingError
    ? undefined
    : Number.isFinite(hrPendingResponse.count)
      ? hrPendingResponse.count
      : hrPendingPosts.length;

  const {
    data: analytics,
    isLoading: analyticsLoading,
    isError: analyticsError,
    error: analyticsErrorDetails,
  } = useGetAnalyticsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  const {
    data: postsData,
    isLoading: postsLoading,
    isError: postsError,
    error: postsErrorDetails,
  } = useListPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  const { data: upcomingData, isLoading: upcomingLoading } = useUpcomingPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  const listedPosts = Array.isArray(postsData?.posts)
    ? postsData.posts
    : Array.isArray(postsData)
      ? postsData
      : [];

  const visibleListedPosts = role === 'user'
    ? listedPosts.filter((post) => isPostOwnedByUser(post, user))
    : listedPosts;
  const upcomingPostsRaw = Array.isArray(upcomingData?.upcoming)
    ? upcomingData.upcoming
    : [];
  const upcomingPosts = role === 'user'
    ? upcomingPostsRaw.filter((post) => isPostOwnedByUser(post, user))
    : upcomingPostsRaw;

  const postsById = new Map();
  const postsWithoutId = [];

  [...upcomingPosts, ...visibleListedPosts].forEach((post) => {
    const key = post.id ?? post.post_id;
    if (key == null) {
      postsWithoutId.push(post);
      return;
    }

    postsById.set(key, { ...postsById.get(key), ...post });
  });

  const hasPostData = postsData != null || upcomingData != null;
  const posts = hasPostData ? [...postsById.values(), ...postsWithoutId] : null;

  const overviewStats = posts
    ? {
        scheduled: posts.filter((post) => isUpcomingApprovedPost(post)).length,
        posted: posts.filter((post) => hasPostStatus(post, OVERVIEW_STATUS.published)).length,
        failed: posts.filter((post) => hasPostStatus(post, OVERVIEW_STATUS.failed)).length,
        expired: posts.filter((post) => hasPostStatus(post, OVERVIEW_STATUS.expired)).length,
        awaiting_hr_approval: posts.filter((post) =>
          hasPostStatus(post, OVERVIEW_STATUS.awaitingHrApproval)
        ).length,
        awaiting_admin_approval: posts.filter((post) =>
          hasPostStatus(post, OVERVIEW_STATUS.awaitingAdminApproval)
        ).length,
      }
    : null;

  useEffect(() => {
    if (analytics) {
      dispatch(setStats(analytics.summary || {}));
      dispatch(setPlatforms(analytics.platforms || {}));
      dispatch(setSuccessRate(analytics.success_rate ?? null));
    }
  }, [analytics, dispatch]);

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-4 pb-5">

      {/* Overview Header */}
      <section className="relative z-30 overflow-visible rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm transition-colors duration-300 hover:border-indigo-200 sm:px-6">
        <div className="pointer-events-none absolute right-0 top-0 h-36 w-36 rounded-full bg-indigo-50/70 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-start gap-4">
          <div className="flex items-center gap-3.5">
            <div className="group/icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-all duration-300 hover:bg-indigo-600 hover:text-white hover:ring-indigo-600 hover:shadow-md hover:shadow-indigo-200">
              <LayoutDashboard
                size={21}
                strokeWidth={1.8}
                className="transition-transform duration-300 group-hover/icon:scale-110"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                  Workspace
                </span>
                <Sparkles size={12} className="text-amber-500" />
              </div>

              <h1 className="group/title relative inline-block cursor-default text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                <span className="transition-colors duration-300 group-hover/title:text-indigo-700">
                  Overview
                </span>
                <span className="absolute -bottom-1 left-0 h-[2px] w-0 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300 group-hover/title:w-full" />
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage your content, streamline publishing, and stay in control.
              </p>
            </div>
          </div>

        </div>
      </section>

      <div className="relative z-30 flex justify-start">
        <BrandSwitcher />
      </div>

      {/* Performance Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1 py-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <TrendingUp size={17} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Performance at a glance
              </h2>
              <p className="text-[11px] text-slate-400">
                Your publishing statistics
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Live overview
          </span>
        </div>

        {postsLoading || upcomingLoading ? (
          <Skeleton rows={2} />
        ) : postsError ? (
          <Alert tone="danger" title="Could not load post overview">
            {postsErrorDetails?.data?.detail || postsErrorDetails?.error || 'Network error'}
          </Alert>
        ) : (
          <StatsCards
            stats={overviewStats || {}}
            showPendingReview={showHrQueue}
            pendingReviewCount={showHrQueue ? pendingReviewCount : undefined}
            isAdmin={role === 'admin'}
          />
        )}
        {role === 'admin' && (
          <Card
            onClick={() => navigate(PATHS.admin, { state: { activeTab: 'categories' } })}
            ariaLabel="Open pending category requests"
            className="group mt-3 w-full max-w-[420px] cursor-pointer overflow-hidden rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                  <Tags size={19} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-800">Category Requests</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">Review custom categories requested by your users</span>
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-white px-3 py-1 text-sm font-bold tabular-nums text-indigo-700 shadow-sm ring-1 ring-indigo-100">
                {isPendingCategoryLoading ? '…' : isPendingCategoryError ? '—' : pendingCategoryCount}
              </span>
            </div>
          </Card>
        )}
      </section>

      {/* Post Analytics Charts */}
      <PostAnalytics
        analytics={analytics}
        isLoading={analyticsLoading}
        isError={analyticsError}
        error={analyticsErrorDetails}
      />

      {/* Schedule and Recent Activity */}
      <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <div className="min-w-0">
          <UpcomingSchedule />
        </div>

        <div className="min-w-0">
          <RecentActivity />
        </div>
      </section>
    </main>
  );
}

export function WorkspaceOverviewPage() {
  const role = String(useSelector((state) => state.auth.user?.role) || '').toLowerCase();

  if (role === 'superadmin') {
    return <SuperAdminWorkspaceOverview />;
  }

  return <WorkspaceOverviewContent />;
}
