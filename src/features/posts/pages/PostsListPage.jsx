import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Pause, Play, Share2, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Tabs } from '../../../components/ui/Tabs/Tabs.jsx';
import { useDeletePostMutation, useGetPostQuery, useListPostsQuery, usePauseTemplateMutation, useResumeTemplateMutation } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal, parseServerDate } from '../../../utils/date.js';
import { format } from 'date-fns';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { getPostDisplayTitle } from '../generationUtils.js';

const FILTERS = [
  { value: '', label: 'All posts' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'awaiting_hr_approval', label: 'Needs your review' },
  { value: 'awaiting_admin_approval', label: 'Needs admin review' },
  { value: 'approval', label: 'Awaiting approval' },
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
  approval: new Set([
    'awaiting_hr_approval',
    'pending_hr_approval',
    'hr_approval_pending',
    'awaiting_hr',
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
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : format(date, pattern);
}

function getRejectionReasons(post) {
  const reasons = [];
  const sources = [post, post.approval, post.approvals, post.hr_review, post.admin_review]
    .filter((value) => value && typeof value === 'object' && !Array.isArray(value));
  const firstReason = (keys) => sources
    .flatMap((source) => keys.map((key) => source[key]))
    .find((value) => typeof value === 'string' && value.trim());
  const hrReason = firstReason(['hr_rejection_reason', 'hr_reject_reason', 'user_rejection_reason', 'hr_reason', 'user_reason']);
  const adminReason = firstReason(['admin_rejection_reason', 'admin_reject_reason', 'admin_rejection_message', 'admin_reason']);

  if (typeof hrReason === 'string' && hrReason.trim()) {
    reasons.push({ label: 'Your review', text: hrReason.trim() });
  }
  if (typeof adminReason === 'string' && adminReason.trim()) {
    reasons.push({ label: 'Admin review', text: adminReason.trim() });
  }

  const generalReason = firstReason(['rejection_reason', 'rejected_reason', 'decision_reason']);
  if (typeof generalReason === 'string' && generalReason.trim()
    && !reasons.some(({ text }) => text === generalReason.trim())) {
    const stage = `${post.status || ''} ${post.hr_status || ''} ${post.admin_status || ''}`.toLowerCase();
    const label = stage.includes('admin') ? 'Admin review' : stage.includes('hr') ? 'Your review' : 'Review reason';
    reasons.push({ label, text: generalReason.trim() });
  }

  return reasons;
}

function PostRejectionNote({ post }) {
  const status = normalizeStatus(post.status);
  const isRejected = status.includes('reject') || status === 'cancelled' || status === 'canceled';
  const { data, isFetching } = useGetPostQuery(post.id, { skip: !isRejected || post.id == null });
  const details = data?.post || data?.data || data;
  const reasons = getRejectionReasons({ ...post, ...(details && typeof details === 'object' ? details : {}) });

  if (!isRejected) return null;
  if (isFetching && reasons.length === 0) {
    return <p className="mt-2 text-xs text-slate-500">Loading review feedback...</p>;
  }
  if (reasons.length === 0) {
    return <p className="mt-2 text-xs text-slate-500">No review reason is available for this post.</p>;
  }

  return (
    <div className="mt-2 space-y-1.5">
      {reasons.map(({ label, text }) => (
        <div key={`${label}-${text}`} className="rounded-md bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800">
          <span className="font-semibold">{label}: </span>
          <span className="whitespace-normal break-words">{text}</span>
        </div>
      ))}
    </div>
  );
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
  const [selectedPostId, setSelectedPostId] = useState(null);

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
      title: 'Post',
      width: '25%',
      minWidth: '160px',
      render: (r) => {
        const postTitle = getPostDisplayTitle(r);
        return (
          <button
            type="button"
            onClick={() => setSelectedPostId(r.id)}
            className="block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <div className="truncate font-medium text-slate-800" title={postTitle}>
              {postTitle}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {r.platforms?.flat(Infinity).map((platform) => {
                const name = String(platform || '');
                return name.toLowerCase() === 'linkedin' ? 'LinkedIn' : name.charAt(0).toUpperCase() + name.slice(1);
              }).filter(Boolean).join(', ') || 'No platform'}
            </div>
            <PostRejectionNote post={r} />
          </button>
        );
      },
    },
    {
      key: 'status',
      title: 'Status',
      width: '11%',
      minWidth: '78px',
      render: (r) => <StatusBadge status={r.status} label={formatStatusLabel(r.status)} />,
    },
    {
      key: 'created_at',
      title: 'Created',
      width: '12%',
      minWidth: '90px',
      render: (r) => (
        r.created_at ? (
          <time dateTime={r.created_at} className="block text-xs leading-5 text-slate-600" title={fmtLocal(r.created_at, 'dd MMM yyyy, h:mm a')}>
            <span className="block font-medium text-slate-700">{formatPostTime(r.created_at, 'dd MMM')}</span>
            <span className="block">{formatPostTime(r.created_at, 'h:mm a')}</span>
          </time>
        ) : <span className="text-xs text-slate-500">Unavailable</span>
      ),
    },
    {
      key: 'scheduled_at',
      title: 'Scheduled',
      width: '12%',
      minWidth: '90px',
      render: (r) => (
        r.scheduled_at ? (
          <time dateTime={r.scheduled_at} className="block text-xs leading-5 text-slate-600" title={fmtLocal(r.scheduled_at, 'dd MMM yyyy, h:mm a')}>
            <span className="block font-medium text-slate-700">{formatPostTime(r.scheduled_at, 'dd MMM')}</span>
            <span className="block">{formatPostTime(r.scheduled_at, 'h:mm a')}</span>
          </time>
        ) : (
          <span className="text-xs text-slate-500">
            {String(r.status || '').toLowerCase() === 'draft'
              ? 'Not scheduled'
              : '—'}
          </span>
        )
      ),
    },
    {
      key: 'expires_at',
      title: 'Expires',
      width: '10%',
      minWidth: '75px',
      render: (r) => {
        const expiresAt = getExpirationTime(r);
        const isExpired = normalizeStatus(r.status) === 'expired';

        return expiresAt ? (
          <time dateTime={expiresAt} className="block text-xs leading-5 text-slate-600" title={`${isExpired ? 'Expired' : 'Expires'} ${fmtLocal(expiresAt, 'dd MMM yyyy, h:mm a')}`}>
            <span className="block font-medium text-slate-700">{formatPostTime(expiresAt, 'dd MMM')}</span>
            <span className="block">{formatPostTime(expiresAt, 'h:mm a')}</span>
          </time>
        ) : <span className="text-xs text-slate-500">No expiry</span>;
      },
    },
    {
      key: 'action',
      title: 'Actions',
      width: '30%',
      minWidth: '185px',
      render: (r) => (
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between"
            onClick={() => navigate(PATHS.postEditor(r.id))}
          >
            View post <ArrowRight size={14} aria-hidden="true" />
          </Button>
          {getTemplateId(r) && normalizeStatus(r.recurrence_type) !== 'one_time' && (
            <span className="px-1 text-xs text-slate-500">
              Automation {isTemplatePaused(r) ? 'paused' : 'active'}
            </span>
          )}
          <div className="flex w-full items-center gap-1.5">
            {getTemplateId(r) && normalizeStatus(r.recurrence_type) !== 'one_time' && (
              <Button
                variant="subtle"
                size="sm"
                className="min-w-0 flex-1 justify-center"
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
                {isPausing || isResuming
                  ? 'Updating…'
                  : <>{isTemplatePaused(r) ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}{isTemplatePaused(r) ? 'Resume' : 'Pause'}</>}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="min-w-0 flex-1 justify-center text-red-600 hover:bg-red-50 hover:text-red-700"
              disabled={isDeleting}
              onClick={async () => {
                if (!window.confirm('Delete this post? This action cannot be undone.')) return;
                try {
                  await deletePost(r.id).unwrap();
                } catch (deleteError) {
                  window.alert(deleteError?.data?.detail || deleteError?.error || 'Could not delete post.');
                }
              }}
            >
              <Trash2 size={13} aria-hidden="true" />
              {isDeleting ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="POSTS"
        title="Manage your posts"
        subtitle="Review content, track publishing, and manage scheduled posts."
        actions={
          <Button onClick={() => navigate(PATHS.createPost)}>
            Create post
          </Button>
        }
      />

      <Card
        title="Posts"
        className="-mt-2 [&>div:last-child]:p-4"
        actions={
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            Refresh
          </Button>
        }
      >
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Tabs
            active={platformFilter}
            onChange={setPlatformFilter}
            tabs={PLATFORMS.map((item) => ({
              ...item,
              count: platformCounts[item.value],
              icon: item.value === 'all'
                ? <Share2 size={16} className="text-indigo-600" />
                : <PlatformIcon
                    platform={item.value}
                    size={16}
                    className={item.value === 'facebook' ? 'text-blue-600' : item.value === 'instagram' ? 'text-fuchsia-600' : 'text-sky-700'}
                  />,
            }))}
          />
        </div>
        <div className="mb-3">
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
            selectedRowId={selectedPostId}
            tableClassName="w-full min-w-full table-fixed"
            empty={filter || platformFilter !== 'all'
              ? `No ${platformFilter !== 'all' ? `${activePlatform?.label} ` : ''}${filter ? activeFilter?.label.toLowerCase() : ''} posts yet.`
              : 'No posts yet. Create your first draft.'}
          />
        )}
      </Card>
    </>
  );
}
