import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { format } from 'date-fns';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useListPostsQuery, useUpcomingPostsQuery } from '../../posts/api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { CalendarDays } from 'lucide-react';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';
import { getPostDisplayTitle } from '../../posts/generationUtils.js';
import { isUpcomingApprovedPost } from '../scheduleUtils.js';
import { isPostOwnedByUser } from '../../posts/postOwnership.js';

function formatScheduledTime(value) {
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : format(date, 'EEE, dd MMM · h:mm a');
}

export function UpcomingSchedule() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role || '').toLowerCase();
  const postsQuery = useListPostsQuery(undefined, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const upcomingQuery = useUpcomingPostsQuery(undefined, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const listPostsRaw = Array.isArray(postsQuery.data?.posts)
    ? postsQuery.data.posts
    : Array.isArray(postsQuery.data) ? postsQuery.data : [];
  const upcomingPostsRaw = Array.isArray(upcomingQuery.data?.upcoming) ? upcomingQuery.data.upcoming : [];
  const listPosts = role === 'user'
    ? listPostsRaw.filter((post) => isPostOwnedByUser(post, user))
    : listPostsRaw;
  const upcomingPosts = role === 'user'
    ? upcomingPostsRaw.filter((post) => isPostOwnedByUser(post, user))
    : upcomingPostsRaw;
  const allPostsById = new Map();
  [...upcomingPosts, ...listPosts].forEach((post) => {
    const key = post.id ?? post.post_id ?? post.scheduled_at;
    allPostsById.set(key, { ...allPostsById.get(key), ...post });
  });
  const allPosts = [...allPostsById.values()];
  const isLoading = postsQuery.isLoading || upcomingQuery.isLoading;
  const isError = postsQuery.isError && upcomingQuery.isError;
  const error = postsQuery.error || upcomingQuery.error;
  const scheduledPosts = allPosts.filter((post) => isUpcomingApprovedPost(post))
    .sort((a, b) => parseServerDate(a.scheduled_at) - parseServerDate(b.scheduled_at));
  const visiblePosts = scheduledPosts.slice(0, 5);

  return (
    <Card
      title="Upcoming schedule"
      subtitle="Your next posts, shown in local time."
      className="border-sky-100 bg-sky-50/30 [&>header]:bg-sky-100/50"
      actions={
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 whitespace-nowrap"
          onClick={() => navigate(PATHS.calendar)}
        >
          Open calendar
        </Button>
      }
    >
      {isLoading && <div className="flex items-center gap-2 py-2 text-sm text-slate-500"><Spinner size={14} />Loading schedule…</div>}

      {isError && <Alert tone="danger" title="Could not load schedule">{error?.data?.detail || error?.error || 'Network error'}</Alert>}

      {!isLoading && !isError && scheduledPosts.length === 0 && (
        <Alert tone="info">
          <div className="flex items-center justify-between gap-3">
            <span>No upcoming posts. Schedule a post to see it here.</span>
            <button
              type="button"
              onClick={() => navigate(PATHS.createPost)}
              className="whitespace-nowrap text-sm font-medium text-brand-600 hover:underline"
            >
              Create Post →
            </button>
          </div>
        </Alert>
      )}

      {visiblePosts.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {visiblePosts.map((post) => (
            <li key={post.id ?? post.post_id ?? post.scheduled_at} className="flex min-w-0 items-center gap-4 py-5 first:pt-1 last:pb-1">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                <CalendarDays size={19} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-semibold text-slate-900" title={getPostDisplayTitle(post)}>
                  {getPostDisplayTitle(post)}
                </div>
                <time dateTime={post.scheduled_at} className="mt-1.5 block text-sm font-medium text-slate-500">
                  {formatScheduledTime(post.scheduled_at)}
                </time>
              </div>
            <Badge className="shrink-0" tone="info">
              Approved
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {scheduledPosts.length > visiblePosts.length && (
        <div className="mt-3 text-xs text-slate-500">+{scheduledPosts.length - visiblePosts.length} more scheduled</div>
      )}
    </Card>
  );
}
