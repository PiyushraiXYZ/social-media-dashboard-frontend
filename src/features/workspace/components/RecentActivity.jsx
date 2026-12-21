import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useGetRecentPostsQuery } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { getPostDisplayTitle } from '../../posts/generationUtils.js';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';

function formatActivityTime(value) {
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : format(date, 'dd MMM · h:mm a');
}

// ⭐ Pretty label + tone for raw backend status
function prettifyStatus(rawStatus) {
  const map = {
    posted: { label: 'Published', tone: 'success' },
    scheduled: { label: 'Scheduled', tone: 'info' },
    failed: { label: 'Failed', tone: 'danger' },
    expired: { label: 'Expired', tone: 'warning' },
    cancelled: { label: 'Cancelled', tone: 'neutral' },
    skipped: { label: 'Skipped', tone: 'neutral' },
    draft: { label: 'Draft', tone: 'neutral' },
    awaiting_hr_approval: { label: 'Awaiting admin approval', tone: 'warning' },
    pending_hr_approval: { label: 'Awaiting admin approval', tone: 'warning' },
    hr_approval_pending: { label: 'Awaiting admin approval', tone: 'warning' },
    awaiting_admin_approval: { label: 'Awaiting admin approval', tone: 'warning' },
    pending_admin_approval: { label: 'Awaiting admin approval', tone: 'warning' },
    admin_approval_pending: { label: 'Awaiting admin approval', tone: 'warning' },
    rejected: { label: 'Rejected', tone: 'danger' },
    posting: { label: 'Publishing', tone: 'progress' },
  };
  return map[rawStatus] || { label: rawStatus || 'Draft', tone: 'neutral' };
}

export function RecentActivity() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useGetRecentPostsQuery();
  const posts = data?.posts || [];

  // The API does not guarantee ordering; sort by the latest activity first.
  const recent = [...posts]
    .sort((a, b) => {
      const dateA = Date.parse(a.updated_at || a.created_at || '') || 0;
      const dateB = Date.parse(b.updated_at || b.created_at || '') || 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  return (
    <Card
      title="Recent platform activity"
      subtitle="Recent updates from your connected channels."
      className="border-violet-100 bg-violet-50/25 [&>header]:bg-violet-100/40"
      actions={<Button variant="ghost" size="sm" className="shrink-0 whitespace-nowrap" onClick={() => navigate(PATHS.posts)}>View all posts</Button>}
    >
      {isLoading && <div className="flex items-center gap-2 py-2 text-sm text-slate-500"><Spinner size={14} />Loading activity…</div>}

      {isError && <Alert tone="danger" title="Could not load activity">{error?.data?.detail || error?.error || 'Network error'}</Alert>}

      {!isLoading && !isError && recent.length === 0 && (
        <div className="text-sm text-slate-500">No activity yet.</div>
      )}

      {!isError && recent.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {recent.map((post) => {
            const platform = post.platforms?.flat?.(Infinity)?.[0] || post.platform;
            const { label, tone } = prettifyStatus(post.status);

            return (
              <li key={post.id} className="-mx-2 rounded-lg py-3 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => navigate(PATHS.postView(post.id))}
                  aria-label={`View post: ${getPostDisplayTitle(post)}`}
                  className="group flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left transition-colors duration-150 hover:bg-violet-100/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {platform && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 transition-colors duration-150 group-hover:bg-white"><PlatformIcon platform={platform} /></span>}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800" title={getPostDisplayTitle(post)}>
                        {getPostDisplayTitle(post)}
                      </p>
                      {(post.updated_at || post.created_at) && <time dateTime={post.updated_at || post.created_at} className="mt-1 block text-xs text-slate-500">{formatActivityTime(post.updated_at || post.created_at)}</time>}
                    </div>
                  </div>
                  <Badge tone={tone}>{label}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
