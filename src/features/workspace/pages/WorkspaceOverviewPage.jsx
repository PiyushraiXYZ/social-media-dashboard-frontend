import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { StatsCards } from '../components/StatsCards.jsx';
import { UpcomingSchedule } from '../components/UpcomingSchedule.jsx';
import { RecentActivity } from '../components/RecentActivity.jsx';
import { OverviewNotificationBell } from '../../notifications/components/OverviewNotificationBell.jsx';
import { useGetAnalyticsQuery } from '../api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import {
  setStats,
  setPlatforms,
  setSuccessRate,
} from '../workspaceSlice.js';
import { HrApprovalQueue } from '../../approval/components/HrApprovalQueue.jsx';
import { useListPostsQuery, useUpcomingPostsQuery } from '../../posts/api.js';
import { BrandSwitcher } from '../../brands/components/BrandSwitcher.jsx';
import { isUpcomingApprovedPost } from '../scheduleUtils.js';

export function WorkspaceOverviewPage() {
  const dispatch = useDispatch();
  const role = String(useSelector((state) => state.auth.user?.role) || '').toLowerCase();
  const showHrQueue = role === 'user' || role === 'hr';
  const { data: analytics, isLoading, isError, error } = useGetAnalyticsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const { data: postsData } = useListPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const { data: upcomingData } = useUpcomingPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const listedPosts = Array.isArray(postsData?.posts)
    ? postsData.posts
    : Array.isArray(postsData) ? postsData : [];
  const upcomingPosts = Array.isArray(upcomingData?.upcoming) ? upcomingData.upcoming : [];
  const postsById = new Map();
  [...upcomingPosts, ...listedPosts].forEach((post) => {
    const key = post.id ?? post.post_id ?? post.scheduled_at;
    postsById.set(key, { ...postsById.get(key), ...post });
  });
  const hasPostData = postsData != null || upcomingData != null;
  const posts = hasPostData ? [...postsById.values()] : null;
  const scheduledCount = posts?.filter((post) => isUpcomingApprovedPost(post)).length;

  // Sync analytics → Redux
  useEffect(() => {
    if (analytics) {
      dispatch(setStats(analytics.summary || {}));
      dispatch(setPlatforms(analytics.platforms || {}));
      dispatch(setSuccessRate(analytics.success_rate ?? null));
    }
  }, [analytics, dispatch]);

  return (
    <div className="-mt-3 space-y-5">
      <section className="relative z-20 isolate flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 px-6 py-6 text-white shadow-sm sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute right-8 top-[-5rem] h-64 w-64 rounded-full border-[36px] border-white/5" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-200">Workspace overview</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">A clear view of your publishing.</h1>
          <p className="mt-2 max-w-xl text-sm text-indigo-100 sm:text-base">See what is scheduled, what is live, and what needs attention.</p>
        </div>
        <div className="relative z-10 rounded-full bg-white/10 p-1 ring-1 ring-white/15">
          <OverviewNotificationBell />
        </div>
      </section>
      <div className="relative z-30 flex items-center gap-3 px-1 sm:px-2">
        <span className="text-sm font-medium text-slate-600">Current brand</span>
        <BrandSwitcher />
      </div>
      {isLoading ? <Skeleton rows={2} /> : isError ? <Alert tone="danger" title="Could not load analytics">{error?.data?.detail || error?.error || 'Network error'}</Alert> : <StatsCards stats={{ ...analytics?.summary, ...(scheduledCount != null ? { scheduled: scheduledCount } : {}) }} />}
      {showHrQueue && <HrApprovalQueue />}
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <UpcomingSchedule />
        <RecentActivity />
      </div>
    </div>
  );
}
