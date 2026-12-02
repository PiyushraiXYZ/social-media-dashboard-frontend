import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Tabs } from '../../../components/ui/Tabs/Tabs.jsx';
import { useDeletePostMutation, useListPostsQuery } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';

const FILTERS = [
  { value: '', label: 'All posts' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'awaiting_hr_approval', label: 'HR Approval' },
  { value: 'awaiting_admin_approval', label: 'Admin' },
  { value: 'posted', label: 'Published' },
  { value: 'failed', label: 'Failed' },
  { value: 'expired', label: 'Expired' },
  { value: 'draft', label: 'Drafts' },
];

const FILTER_STATUSES = {
  scheduled: new Set(['scheduled', 'approved']),
  awaiting_hr_approval: new Set([
    'awaiting_hr_approval',
    'pending_hr_approval',
    'hr_approval_pending',
    'awaiting_hr',
  ]),
  awaiting_admin_approval: new Set([
    'awaiting_admin_approval',
    'pending_admin_approval',
    'admin_approval_pending',
    'awaiting_admin',
  ]),
  posted: new Set(['posted', 'published', 'publication_success']),
  failed: new Set(['failed', 'failure', 'publication_failed']),
  expired: new Set(['expired']),
  draft: new Set(['draft']),
};

function normalizeStatus(status) {
  return String(status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function getExpirationTime(post) {
  return post.expires_at
    || post.expired_at
    || post.expiration_at
    || post.expiration_time
    || post.expiration_date
    || post.expires_on
    || post.expired_on
    || (normalizeStatus(post.status) === 'expired' ? post.scheduled_at : null);
}

export function PostsListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [filter, setFilter] = useState(location.state?.filter || '');
  const { data, isLoading, isError, error, refetch } = useListPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [deletePost, { isLoading: isDeleting }] = useDeletePostMutation();

  const allPosts = data?.posts || [];
  const acceptedStatuses = FILTER_STATUSES[filter];
  const posts = acceptedStatuses
    ? allPosts.filter((post) => {
        const status = normalizeStatus(post.status);
        if (filter === 'scheduled' && status === 'approved') {
          return Boolean(post.scheduled_at);
        }
        return acceptedStatuses.has(status);
      })
    : allPosts;
  const activeFilter = FILTERS.find((item) => item.value === filter);

  const columns = [
    {
      key: 'title',
      title: 'Post / Content',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-800 line-clamp-1">
            {r.content_text || 'Untitled'}
          </div>
          <div className="text-xs text-slate-500">
            Post #{r.id} · {r.platforms?.flat(Infinity).join(', ') || 'No platform'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'scheduled_at',
      title: 'Scheduled',
      render: (r) => (
        <span className="text-xs text-slate-500">
          {r.scheduled_at
            ? fmtLocal(r.scheduled_at)
            : String(r.status || '').toLowerCase() === 'draft'
              ? 'Not scheduled'
              : '—'}
        </span>
      ),
    },
    {
      key: 'expires_at',
      title: 'Expires',
      render: (r) => {
        const expiresAt = getExpirationTime(r);
        const isExpired = normalizeStatus(r.status) === 'expired';

        return (
          <span className="text-xs text-slate-500" title={expiresAt ? `${isExpired ? 'Expired at' : 'Expires at'} ${fmtLocal(expiresAt, 'dd MMM yyyy · h:mm:ss a')}` : undefined}>
            {expiresAt
              ? `${isExpired ? 'Expired · ' : ''}${fmtLocal(expiresAt, isExpired ? 'dd MMM yyyy · h:mm:ss a' : undefined)}`
              : 'No expiry'}
          </span>
        );
      },
    },
    {
      key: 'action',
      title: 'Action',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(PATHS.postEditor(r.id))}
          >
            View →
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={isDeleting}
            onClick={async () => {
              if (!window.confirm(`Delete post #${r.id}? This action cannot be undone.`)) return;
              try {
                await deletePost(r.id).unwrap();
              } catch (deleteError) {
                window.alert(deleteError?.data?.detail || deleteError?.error || 'Could not delete post.');
              }
            }}
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="04 / Review & Approval"
        title="Every post, from idea to outcome."
        subtitle="Review drafts, confirm approvals, and follow independent destination results."
        actions={
          <Button onClick={() => navigate(PATHS.createPost)}>
            Create post
          </Button>
        }
      />

      <Card
        title="Posts"
        actions={
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            Refresh
          </Button>
        }
      >
        <div className="mb-4">
          <Tabs active={filter} onChange={setFilter} tabs={FILTERS} />
        </div>

        {isLoading && <Skeleton rows={5} />}

        {isError && (
          <Alert tone="danger" title="Could not load posts">
            {error?.data?.detail || error?.error || 'Network error'}
          </Alert>
        )}

        {!isLoading && !isError && (
          <Table
            columns={columns}
            rows={posts}
            empty={filter
              ? `No ${activeFilter?.label.toLowerCase() || 'matching'} posts yet.`
              : 'No posts yet. Create your first draft.'}
          />
        )}
      </Card>
    </>
  );
}
