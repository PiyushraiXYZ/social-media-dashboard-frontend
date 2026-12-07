import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useGetUpcomingPostsQuery } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { CalendarDays } from 'lucide-react';

function formatScheduledTime(value) {
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : format(date, 'EEE, dd MMM · h:mm a');
}

function hasApprovalStatus(status) {
  const value = String(status || '').toLowerCase();
  return value.includes('approval') || value.includes('pending') || value.includes('awaiting');
}

export function UpcomingSchedule() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useGetUpcomingPostsQuery();
  const upcomingPosts = data?.upcoming || [];

  const scheduledPosts = upcomingPosts.filter((post) =>
    post?.scheduled_at && String(post.status || '').toLowerCase() !== 'draft'
  ).sort((a, b) => parseServerDate(a.scheduled_at) - parseServerDate(b.scheduled_at));
  const visiblePosts = scheduledPosts.slice(0, 5);

  const statusLabel = (status) => {
    const value = String(status || 'scheduled').toLowerCase().replaceAll('_', ' ');
    if (value.includes('awaiting') || value.includes('pending') || value.includes('approval')) return `Pending ${value.replace('awaiting ', '').replace('pending ', '')}`;
    return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  return (
    <Card
      title="Upcoming schedule"
      subtitle="Your next posts, shown in local time."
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
      {isLoading && <div className="text-sm text-slate-500">Loading…</div>}

      {isError && <Alert tone="danger" title="Could not load schedule">{error?.data?.detail || error?.error || 'Network error'}</Alert>}

      {!isLoading && !isError && scheduledPosts.length === 0 && (
        <Alert tone="info">
          <div className="flex items-center justify-between gap-3">
            <span>No scheduled posts yet.</span>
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
            <li key={post.id ?? post.post_id ?? post.scheduled_at} className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                <CalendarDays size={19} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900">
                  {post.content_text || post.content || post.title || post.caption || post.text || post.post?.content_text || `Post #${post.post_id ?? post.id ?? 'scheduled'}`}
                </div>
                <time dateTime={post.scheduled_at} className="mt-1 block text-xs font-medium text-slate-500">
                  {formatScheduledTime(post.scheduled_at)}
                </time>
              </div>
              <Badge className="shrink-0" tone={hasApprovalStatus(post.status) ? 'warning' : 'info'}>
                {statusLabel(post.status)}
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
