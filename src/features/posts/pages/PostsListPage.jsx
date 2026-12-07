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
import { useDeletePostMutation, useListPostsQuery, usePauseTemplateMutation, useResumeTemplateMutation } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal, parseServerDate } from '../../../utils/date.js';

const FILTERS = [
  { value: '', label: 'All posts' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'awaiting_hr_approval', label: 'User Approval' },
  { value: 'awaiting_admin_approval', label: 'Admin' },
  { value: 'posted', label: 'Published' },
  { value: 'failed', label: 'Failed' },
  { value: 'expired', label: 'Expired' },
  { value: 'draft', label: 'Drafts' },
];

const PLATFORMS = [
  { value: 'all', label: 'All platforms' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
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

function getTemplateId(post) {
  return post.template_id || post.template?.id;
}

function isTemplatePaused(post) {
  return post.is_paused ?? post.paused ?? post.template?.is_paused ?? post.template?.paused
    ?? normalizeStatus(post.template_status || post.template?.status) === 'paused';
}

function formatStatusLabel(status) {
  const normalized = normalizeStatus(status);
  if (FILTER_STATUSES.awaiting_hr_approval.has(normalized)) return 'User review';
  if (FILTER_STATUSES.awaiting_admin_approval.has(normalized)) return 'Admin review';
  if (FILTER_STATUSES.posted.has(normalized)) return 'Published';
  if (FILTER_STATUSES.failed.has(normalized)) return 'Failed';
  if (FILTER_STATUSES.expired.has(normalized)) return 'Expired';
  if (FILTER_STATUSES.scheduled.has(normalized)) return 'Scheduled';
  if (normalized === 'draft') return 'Draft';
  return String(status || 'Unknown').replace(/[_-]+/g, ' ');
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

function formatPostTime(value, pattern = 'dd MMM, h:mm a') {
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : fmtLocal(date, pattern);
}

export function PostsListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [filter, setFilter] = useState(location.state?.filter || '');
  const [platformFilter, setPlatformFilter] = useState('all');
  const { data, isLoading, isError, error, refetch } = useListPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [deletePost, { isLoading: isDeleting }] = useDeletePostMutation();
  const [pauseTemplate, { isLoading: isPausing }] = usePauseTemplateMutation();
  const [resumeTemplate, { isLoading: isResuming }] = useResumeTemplateMutation();
  const [automationMessage, setAutomationMessage] = useState('');
  const [automationError, setAutomationError] = useState('');

  const allPosts = [...(data?.posts || [])].sort((a, b) => {
    const createdA = parseServerDate(a.created_at || '').getTime();
    const createdB = parseServerDate(b.created_at || '').getTime();
    const hasCreatedA = Number.isFinite(createdA);
    const hasCreatedB = Number.isFinite(createdB);

    if (hasCreatedA && hasCreatedB) return createdB - createdA;
    if (hasCreatedA) return -1;
    if (hasCreatedB) return 1;
    return 0;
  });
  const platformPosts = (post) => {
    const raw = Array.isArray(post.platforms) ? post.platforms.flat(Infinity) : [post.platforms];
    return raw.map((platform) => String(platform || '').trim().toLowerCase());
  };
  const platformCounts = Object.fromEntries(PLATFORMS.map(({ value }) => [
    value,
    value === 'all' ? allPosts.length : allPosts.filter((post) => platformPosts(post).includes(value)).length,
  ]));
  const acceptedStatuses = FILTER_STATUSES[filter];
  const statusPosts = acceptedStatuses
    ? allPosts.filter((post) => {
        const status = normalizeStatus(post.status);
        if (filter === 'scheduled' && status === 'approved') {
          return Boolean(post.scheduled_at);
        }
        return acceptedStatuses.has(status);
      })
    : allPosts;
  const posts = platformFilter === 'all'
    ? statusPosts
    : statusPosts.filter((post) => platformPosts(post).includes(platformFilter));
  const activeFilter = FILTERS.find((item) => item.value === filter);
  const activePlatform = PLATFORMS.find((item) => item.value === platformFilter);

  const columns = [
    {
      key: 'title',
      title: 'Post / Content',
      width: '28%',
      minWidth: '260px',
      render: (r) => (
        <div>
          <div className="truncate font-medium text-slate-800" title={r.content_text || 'Untitled'}>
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
      width: '12%',
      minWidth: '100px',
      render: (r) => <StatusBadge status={r.status} label={formatStatusLabel(r.status)} />,
    },
    {
      key: 'created_at',
      title: 'Created',
      width: '15%',
      minWidth: '150px',
      render: (r) => (
        <span className="whitespace-nowrap text-xs text-slate-500" title={r.created_at ? formatPostTime(r.created_at, 'dd MMM yyyy, h:mm:ss a') : undefined}>
          {r.created_at
            ? formatPostTime(r.created_at)
            : 'Creation time unavailable'}
        </span>
      ),
    },
    {
      key: 'scheduled_at',
      title: 'Scheduled',
      width: '14%',
      minWidth: '145px',
      render: (r) => (
        <span className="whitespace-nowrap text-xs text-slate-500" title={r.scheduled_at ? formatPostTime(r.scheduled_at) : undefined}>
          {r.scheduled_at
            ? formatPostTime(r.scheduled_at)
            : String(r.status || '').toLowerCase() === 'draft'
              ? 'Not scheduled'
              : '—'}
        </span>
      ),
    },
    {
      key: 'expires_at',
      title: 'Expires',
      width: '11%',
      minWidth: '125px',
      render: (r) => {
        const expiresAt = getExpirationTime(r);
        const isExpired = normalizeStatus(r.status) === 'expired';

        return (
          <span className="block max-w-full truncate text-xs text-slate-500" title={expiresAt ? `${isExpired ? 'Expired at' : 'Expires at'} ${fmtLocal(expiresAt, 'dd MMM yyyy, h:mm:ss a')}` : undefined}>
            {expiresAt
              ? formatPostTime(expiresAt)
              : 'No expiry'}
          </span>
        );
      },
    },
    {
      key: 'action',
      title: 'Action',
      width: '20%',
      minWidth: '190px',
      render: (r) => (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0"
            onClick={() => navigate(PATHS.postEditor(r.id))}
          >
            View →
          </Button>
          {getTemplateId(r) && normalizeStatus(r.recurrence_type) !== 'one_time' && (
            <>
              <span className="text-xs text-slate-500" aria-label="Automation state">
                {isTemplatePaused(r) ? 'Automation paused' : 'Automation active'}
              </span>
              <Button
                variant="subtle"
                size="sm"
                className="shrink-0"
                disabled={isPausing || isResuming}
                onClick={async () => {
                  const templateId = getTemplateId(r);
                  const isPaused = isTemplatePaused(r);
                  setAutomationError('');
                  setAutomationMessage('');
                  try {
                    if (isPaused) await resumeTemplate(templateId).unwrap();
                    else await pauseTemplate(templateId).unwrap();
                    await refetch();
                    setAutomationMessage(`Automation ${isPaused ? 'resumed' : 'paused'} successfully.`);
                  } catch (actionError) {
                    setAutomationError(actionError?.data?.detail || actionError?.error || 'Could not update automation.');
                  }
                }}
              >
                {isPausing || isResuming ? 'Updating…' : (isTemplatePaused(r) ? 'Resume' : 'Pause')}
              </Button>
            </>
          )}
          <Button
            variant="danger"
            size="sm"
            className="shrink-0"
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
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Tabs
            active={platformFilter}
            onChange={setPlatformFilter}
            tabs={PLATFORMS.map((item) => ({ ...item, label: `${item.label} (${platformCounts[item.value]})` }))}
          />
        </div>
        <div className="mb-4">
          <Tabs active={filter} onChange={setFilter} tabs={FILTERS} />
        </div>

        {isLoading && <Skeleton rows={5} />}

        {isError && (
          <Alert tone="danger" title="Could not load posts">
            {error?.data?.detail || error?.error || 'Network error'}
          </Alert>
        )}

        {automationError && <Alert tone="danger" title="Could not update automation">{automationError}</Alert>}
        {automationMessage && <div className="mb-3"><Alert tone="success">{automationMessage}</Alert></div>}

        {!isLoading && !isError && (
          <Table
            columns={columns}
            rows={posts}
            tableClassName="w-full min-w-[1040px] table-fixed"
            empty={filter || platformFilter !== 'all'
              ? `No ${platformFilter !== 'all' ? `${activePlatform?.label} ` : ''}${filter ? activeFilter?.label.toLowerCase() : ''} posts yet.`
              : 'No posts yet. Create your first draft.'}
          />
        )}
      </Card>
    </>
  );
}
