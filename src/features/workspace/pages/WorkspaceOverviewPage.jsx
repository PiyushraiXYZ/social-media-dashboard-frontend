import { useDispatch } from 'react-redux';
import { useEffect } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { StatsCards } from '../components/StatsCards.jsx';
import { UpcomingSchedule } from '../components/UpcomingSchedule.jsx';
import { RecentActivity } from '../components/RecentActivity.jsx';
import { RecentPostsTable } from '../components/RecentPostsTable.jsx';
import { OverviewNotificationBell } from '../../notifications/components/OverviewNotificationBell.jsx';
import { useGetAnalyticsQuery } from '../api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import {
  setStats,
  setPlatforms,
  setSuccessRate,
} from '../workspaceSlice.js';

export function WorkspaceOverviewPage() {
  const dispatch = useDispatch();
  const { data: analytics, isLoading, isError, error } = useGetAnalyticsQuery();

  // Sync analytics → Redux
  useEffect(() => {
    if (analytics) {
      dispatch(setStats(analytics.summary || {}));
      dispatch(setPlatforms(analytics.platforms || {}));
      dispatch(setSuccessRate(analytics.success_rate ?? null));
    }
  }, [analytics, dispatch]);

  return (
    <>
      <PageHeader
        eyebrow="01 / Workspace Overview"
        title="A clear view of your publishing."
        subtitle="Here's what needs your attention."
        actions={<OverviewNotificationBell />}
      />
      {isLoading ? <Skeleton rows={2} /> : isError ? <Alert tone="danger" title="Could not load analytics">{error?.data?.detail || error?.error || 'Network error'}</Alert> : <StatsCards stats={analytics?.summary} />}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <UpcomingSchedule />
        <RecentActivity />
      </div>
      <div className="mt-6">
        <RecentPostsTable />
      </div>
    </>
  );
}
