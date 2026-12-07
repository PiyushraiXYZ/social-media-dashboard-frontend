import { Card } from '../../../components/ui/Card/Card.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useGetRecentPostsQuery } from '../api.js';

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
    awaiting_hr_approval: { label: 'User Approval', tone: 'warning' },
    awaiting_admin_approval: { label: 'Admin Approval', tone: 'warning' },
    posting: { label: 'Publishing', tone: 'progress' },
  };
  return map[rawStatus] || { label: rawStatus || 'Draft', tone: 'neutral' };
}

export function RecentActivity() {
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
    <Card title="Recent platform activity">
      {isLoading && <div className="text-sm text-slate-500">Loading…</div>}

      {isError && <Alert tone="danger" title="Could not load activity">{error?.data?.detail || error?.error || 'Network error'}</Alert>}

      {!isLoading && !isError && recent.length === 0 && (
        <div className="text-sm text-slate-500">No activity yet.</div>
      )}

      {!isError && recent.length > 0 && (
        <ul className="space-y-3">
          {recent.map((post) => {
            const platform = post.platforms?.flat?.(Infinity)?.[0] || post.platform;
            const { label, tone } = prettifyStatus(post.status);

            return (
              <li key={post.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-slate-700">
                  {platform && <PlatformIcon platform={platform} />}
                  <span className="truncate">
                    {(post.content_text || 'Untitled').slice(0, 55)}
                    {(post.content_text || '').length > 55 ? '…' : ''}
                  </span>
                </div>
                <Badge tone={tone}>{label}</Badge>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
