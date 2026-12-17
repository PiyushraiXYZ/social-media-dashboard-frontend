import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { CalendarClock, Clock3 } from 'lucide-react';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useGetRecentPostsQuery } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';

function normalizeStatus(status) {
  return String(status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function formatStatus(status) {
  const normalized = normalizeStatus(status);
  const labels = {
    awaiting_hr_approval: 'Awaiting admin approval',
    pending_hr_approval: 'Awaiting admin approval',
    awaiting_admin_approval: 'Awaiting admin approval',
    pending_admin_approval: 'Awaiting admin approval',
    rejected: 'Rejected',
    posted: 'Published',
    publication_success: 'Published',
    failed: 'Failed',
    publication_failed: 'Failed',
    scheduled: 'Scheduled',
    draft: 'Draft',
  };
  return labels[normalized] || normalized.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Unknown';
}

function formatTime(value) {
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : format(date, 'dd MMM · h:mm a');
}

export function RecentPostsTable() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useGetRecentPostsQuery();
  const posts = data?.posts || [];

  const recent = [...posts]
    .sort((a, b) => {
      const dateA = Date.parse(a.updated_at || a.created_at || '') || 0;
      const dateB = Date.parse(b.updated_at || b.created_at || '') || 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  const columns = [
    {
      key: 'title',
      title: 'Post / Content',
      render: (r) => (
        <div className="min-w-0 max-w-md">
          <div className="truncate text-sm font-semibold text-slate-800" title={r.content_text || r.title || undefined}>
            {r.content_text || r.title || 'Untitled post'}
          </div>
          <div className="text-xs text-slate-500">
            Post #{r.id}
          </div>
        </div>
      ),
    },
    {
      key: 'dest',
      title: 'Destinations',
      render: (r) => {
        const platforms = (Array.isArray(r.platforms) ? r.platforms.flat(Infinity) : [r.platform]).filter(Boolean);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {platforms.map((platform) => (
              <span key={platform} title={platform} aria-label={platform} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-600">
                <PlatformIcon platform={platform} size={15} />
              </span>
            ))}
            {platforms.length === 0 && <span className="text-xs text-slate-400">No destination</span>}
          </div>
        );
      },
    },
    {
      key: 'status',
      title: 'Status',
      render: (r) => <StatusBadge status={r.status || 'unknown'} label={formatStatus(r.status)} />,
    },
    {
      key: 'when',
      title: 'Activity / Schedule',
      render: (r) => (
        r.scheduled_at ? (
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <CalendarClock size={15} className="mt-0.5 shrink-0 text-indigo-500" aria-hidden="true" />
            <div><div className="font-medium text-slate-700">Scheduled</div><time dateTime={r.scheduled_at}>{formatTime(r.scheduled_at)}</time></div>
          </div>
        ) : r.updated_at ? (
          <div className="flex items-start gap-2 text-xs text-slate-500">
            <Clock3 size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
            <div><div>Updated</div><time dateTime={r.updated_at}>{formatTime(r.updated_at)}</time></div>
          </div>
        ) : <span className="text-xs text-slate-400">Not scheduled</span>
      ),
    },
    {
      key: 'action',
      title: 'Action',
      render: (r) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(PATHS.postEditor(r.id))}
        >
          View →
        </Button>
      ),
    },
  ];

  return (
    <Card
      title="Recent posts"
      subtitle="A quick look at your latest content and publishing status."
      actions={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(PATHS.posts)}
        >
          View all
        </Button>
      }
    >
      {isLoading && (
        <div className="flex items-center gap-2 p-6 text-sm text-slate-500"><Spinner size={14} />Loading posts…</div>
      )}

      {isError && <Alert tone="danger" title="Could not load recent posts">{error?.data?.detail || error?.error || 'Network error'}</Alert>}

      {!isLoading && !isError && recent.length === 0 && (
        <div className="p-6 text-sm text-slate-500">
          No posts yet. Create your first draft.
        </div>
      )}

      {!isError && recent.length > 0 && (
        <Table columns={columns} rows={recent} tableClassName="w-full min-w-[820px] table-fixed" />
      )}
    </Card>
  );
}
