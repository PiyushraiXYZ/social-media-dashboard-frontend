
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { createPortal } from 'react-dom';
import {
  Eye,
  Share2,
  RefreshCw,
  FileText,
  Clock3,
  Filter,
  CheckCircle2,
  Pause,
  Play,
  Trash2,
  MoreVertical,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';

import {
  useGetPostQuery,
  useListPostsQuery,
  useDeletePostMutation,
  usePauseTemplateMutation,
  useResumeTemplateMutation,
} from '../api.js';

import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal, parseServerDate } from '../../../utils/date.js';
import { format } from 'date-fns';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { getPostDisplayTitle } from '../generationUtils.js';
import { isPostOwnedByUser } from '../postOwnership.js';
import { AllPostsTable } from '../../superadmin/components/AllPostsTable.jsx';

const FILTERS = [
  { value: '', label: 'All posts' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'awaiting_admin_approval', label: 'Awaiting admin approval' },
  { value: 'posted', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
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

  awaiting_admin_approval: new Set([
    'awaiting_hr_approval',
    'pending_hr_approval',
    'hr_approval_pending',
    'awaiting_hr',
    'awaiting_approval',
    'pending_approval',
    'pending',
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
    'awaiting_approval',
    'pending_approval',
    'pending',
  ]),

  posted: new Set(['posted', 'published', 'publication_success']),
  rejected: new Set(['rejected']),
  failed: new Set(['failed', 'failure', 'publication_failed']),
  expired: new Set(['expired']),
  draft: new Set(['draft']),
};

function normalizeStatus(status) {
  return String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function formatStatusLabel(status) {
  const normalized = normalizeStatus(status);

  if (FILTER_STATUSES.awaiting_admin_approval.has(normalized)) return 'Awaiting admin approval';
  if (FILTER_STATUSES.posted.has(normalized)) return 'Published';
  if (FILTER_STATUSES.failed.has(normalized)) return 'Failed';
  if (normalized === 'rejected') return 'Rejected';
  if (FILTER_STATUSES.expired.has(normalized)) return 'Expired';
  if (FILTER_STATUSES.scheduled.has(normalized)) return 'Scheduled';
  if (normalized === 'draft') return 'Draft';

  return String(status || 'Unknown').replace(/[_-]+/g, ' ');
}

function isAdminRejectedPost(post) {
  const status = normalizeStatus(post.status);
  const adminStatus = normalizeStatus(post.admin_status);

  return (
    status === 'rejected' ||
    adminStatus === 'rejected' ||
    Boolean(
      post.admin_rejection_reason ||
      post.admin_reject_reason ||
      post.admin_rejection_message ||
      post.rejection_reason ||
      post.rejected_reason
    )
  );
}

function getExpirationTime(post) {
  return (
    post.expires_at ||
    post.expired_at ||
    post.expiration_at ||
    post.expiration_time ||
    post.expiration_date ||
    post.expires_on ||
    post.expired_on ||
    (normalizeStatus(post.status) === 'expired' ? post.scheduled_at : null)
  );
}

function formatPostTime(value, pattern = 'dd MMM, h:mm a') {
  const date = parseServerDate(value);

  return Number.isNaN(date.getTime())
    ? 'Time unavailable'
    : format(date, pattern);
}

function getRejectionReasons(post) {
  const reasons = [];

  const sources = [
    post,
    post.approval,
    post.approvals,
    post.hr_review,
    post.admin_review,
  ].filter(
    value =>
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
  );

  const firstReason = keys =>
    sources
      .flatMap(source => keys.map(key => source[key]))
      .find(value => typeof value === 'string' && value.trim());

  const hrReason = firstReason([
    'hr_rejection_reason',
    'hr_reject_reason',
    'user_rejection_reason',
    'hr_reason',
    'user_reason',
  ]);

  const adminReason = firstReason([
    'admin_rejection_reason',
    'admin_reject_reason',
    'admin_rejection_message',
    'admin_reason',
  ]);

  if (hrReason) {
    reasons.push({
      label: 'Admin approval',
      text: hrReason.trim(),
    });
  }

  if (adminReason) {
    reasons.push({
      label: 'Admin review',
      text: adminReason.trim(),
    });
  }

  const generalReason = firstReason([
    'rejection_reason',
    'rejected_reason',
    'decision_reason',
  ]);

  if (
    generalReason &&
    !reasons.some(({ text }) => text === generalReason.trim())
  ) {
    const stage = `${post.status || ''} ${post.hr_status || ''} ${post.admin_status || ''}`.toLowerCase();
    const isRejection = /reject|cancel/.test(stage);

    reasons.push({
      label: isRejection
        ? 'Rejection reason'
        : stage.includes('admin')
        ? 'Admin approval'
        : stage.includes('hr')
          ? 'Admin approval'
          : 'Review reason',
      text: generalReason.trim(),
    });
  }

  return reasons;
}

function getTemplateId(post) {
  return (
    post.template_id ||
    post.template?.id ||
    post.recurring_template_id ||
    post.automation?.template_id ||
    null
  );
}

function PostAttribution({ post }) {
  const brands = Array.isArray(post.brands) ? post.brands : null;

  return (
    <div className="mt-1.5 space-y-1 text-left text-[10px] leading-4 text-slate-500">
      <p>
        <span className="font-semibold text-slate-600">Added by:</span>{' '}
        {post.creator ? (
          <>
            {String(post.creator.role || '').toLowerCase() === 'admin' && (
              <span className="font-medium text-slate-700">Admin · </span>
            )}
            <span>{post.creator.email || 'Workspace member'}</span>
          </>
        ) : 'Creator data unavailable'}
      </p>
      <div className="flex flex-wrap items-start gap-x-1 gap-y-0.5">
        <span className="shrink-0 font-semibold text-slate-600">Brand:</span>
        {brands ? (
          brands.length ? (
            <ul aria-label={`Brands for post ${post.id ?? ''}`} className="flex flex-wrap gap-1">
              {brands.map((brand, index) => {
                const name = typeof brand === 'string' ? brand : brand?.name;
                return name ? (
                  <li key={brand?.id ?? `${name}-${index}`} className="break-words rounded bg-indigo-50 px-1.5 text-indigo-700">
                    {name}
                  </li>
                ) : null;
              })}
            </ul>
          ) : <span>No brand associated</span>
        ) : <span>Brand data unavailable</span>}
      </div>
    </div>
  );
}

function isTemplatePaused(post) {
  const status = normalizeStatus(
    post.template?.status ||
    post.automation?.status ||
    post.template_status ||
    post.automation_status
  );

  return (
    post.template?.is_paused === true ||
    post.automation?.is_paused === true ||
    post.is_paused === true ||
    post.is_automation_paused === true ||
    status === 'paused'
  );
}

function PostRejectionNote({ post }) {
  const status = normalizeStatus(post.status);

  const isRejected =
    status.includes('reject') ||
    status === 'cancelled' ||
    status === 'canceled';

  const { data, isFetching } = useGetPostQuery(post.id, {
    skip: !isRejected || post.id == null,
  });

  const details = data?.post || data?.data || data;

  const reasons = getRejectionReasons({
    ...post,
    ...(details && typeof details === 'object' ? details : {}),
  });

  if (!isRejected) return null;

  if (isFetching && reasons.length === 0) {
    return (
      <p className="mt-2 text-xs text-slate-400">
        Loading review feedback...
      </p>
    );
  }

  if (reasons.length === 0) {
    return (
      <p className="mt-2 text-xs text-slate-400">
        No review reason available.
      </p>
    );
  }

  return (
    <div className="mt-1.5 space-y-1 animate-fade-in">
      {reasons.map(({ label, text }) => (
        <div
          key={`${label}-${text}`}
          className="rounded-lg border border-rose-100 bg-rose-50/70 px-2.5 py-1.5 text-xs text-rose-700 transition-all duration-200 hover:border-rose-200 hover:bg-rose-50"
        >
          <span className="font-semibold">{label}: </span>
          <span className="break-words">{text}</span>
        </div>
      ))}
    </div>
  );
}

function PostStatusCell({ post }) {
  const status = normalizeStatus(post.status);
  const shouldCheckRejection = status === 'cancelled' || status === 'canceled';
  const { data } = useGetPostQuery(post.id, {
    skip: !shouldCheckRejection || post.id == null,
  });
  const details = data?.post || data?.data || data;
  const effectivePost = details && typeof details === 'object'
    ? { ...post, ...details }
    : post;
  const rejected = isAdminRejectedPost(effectivePost);
  const displayStatus = rejected ? 'rejected' : post.status;

  return (
    <div className="transition-transform duration-200 hover:scale-[1.03]">
      <StatusBadge
        status={displayStatus}
        label={formatStatusLabel(displayStatus)}
      />
    </div>
  );
}

function RejectedPostProbe({ post, onResult }) {
  const { data } = useGetPostQuery(post.id, { skip: post.id == null });

  useEffect(() => {
    if (!data) return;
    const details = data?.post || data?.data || data;
    onResult(post.id, isAdminRejectedPost({
      ...post,
      ...(details && typeof details === 'object' ? details : {}),
    }));
  }, [data, onResult, post]);

  return null;
}

function DateCell({ value, unavailable = '—' }) {
  if (!value) {
    return (
      <span className="text-xs text-slate-400">
        {unavailable}
      </span>
    );
  }

  return (
    <time
      dateTime={value}
      title={fmtLocal(value, 'dd MMM yyyy, h:mm a')}
      className="inline-flex flex-col gap-1"
    >
      <span className="text-xs font-semibold text-slate-700">
        {formatPostTime(value, 'dd MMM yyyy')}
      </span>

      <span className="flex items-center gap-1 text-[11px] text-slate-400">
        <Clock3 size={11} />
        {formatPostTime(value, 'h:mm a')}
      </span>
    </time>
  );
}

function PostActionsMenu({
  post,
  viewOnly = false,
  paused,
  hasTemplate,
  automationLoading,
  isDeleting,
  onView,
  onAutomation,
  onDelete,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const menuWidth = 192;
      const menuHeight = viewOnly ? 52 : hasTemplate ? 148 : 104;
      const top = window.innerHeight - rect.bottom < menuHeight + 12
        ? Math.max(8, rect.top - menuHeight - 6)
        : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 6);

      setPosition({
        top,
        left: Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth)),
      });
    };

    const handlePointerDown = (event) => {
      if (!triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    updatePosition();
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, hasTemplate, viewOnly]);

  const runAction = (action) => {
    setOpen(false);
    action();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Actions for ${getPostDisplayTitle(post)}`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Post actions"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
      >
        <MoreVertical size={18} aria-hidden="true" />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          role="menu"
          aria-label="Post actions"
          style={{ position: 'fixed', top: position.top, left: position.left }}
          className="z-[10000] w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 ring-1 ring-black/5"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onView)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Eye size={16} /> View post
          </button>
          {!viewOnly && hasTemplate && (
            <button
              type="button"
              role="menuitem"
              disabled={automationLoading}
              onClick={() => runAction(onAutomation)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-amber-50 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
              {paused ? 'Resume automation' : 'Pause automation'}
            </button>
          )}
          {!viewOnly && <button
            type="button"
            role="menuitem"
            disabled={isDeleting}
            onClick={() => runAction(onDelete)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={16} /> Delete post
          </button>}
        </div>,
        document.body
      )}
    </>
  );
}

function PostsListContent({ role, user }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [filter, setFilter] = useState(location.state?.filter || '');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [rejectedPostIds, setRejectedPostIds] = useState(() => new Set());

  // Stores the latest local pause/resume state by template ID.
  const [automationStates, setAutomationStates] = useState({});

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useListPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const [deletePost, { isLoading: isDeleting }] =
    useDeletePostMutation();

  const [pauseTemplate, { isLoading: isPausing }] =
    usePauseTemplateMutation();

  const [resumeTemplate, { isLoading: isResuming }] =
    useResumeTemplateMutation();

  const allPosts = [...(data?.posts || [])]
    .filter((post) => role !== 'user' || isPostOwnedByUser(post, user))
    .sort((a, b) => {
    const createdA = parseServerDate(a.created_at || '').getTime();
    const createdB = parseServerDate(b.created_at || '').getTime();

    const hasCreatedA = Number.isFinite(createdA);
    const hasCreatedB = Number.isFinite(createdB);

    if (hasCreatedA && hasCreatedB) return createdB - createdA;
    if (hasCreatedA) return -1;
    if (hasCreatedB) return 1;

    return 0;
  });

  const handleRejectedPostResult = useCallback((postId, rejected) => {
    setRejectedPostIds(current => {
      const next = new Set(current);
      if (rejected) next.add(postId);
      else next.delete(postId);
      return next;
    });
  }, []);

  const platformPosts = post => {
    const raw = Array.isArray(post.platforms)
      ? post.platforms.flat(Infinity)
      : [post.platforms];

    return raw.map(platform =>
      String(platform || '').trim().toLowerCase()
    );
  };

  const platformCounts = Object.fromEntries(
    PLATFORMS.map(({ value }) => [
      value,
      value === 'all'
        ? allPosts.length
        : allPosts.filter(post =>
            platformPosts(post).includes(value)
          ).length,
    ])
  );

  const acceptedStatuses = FILTER_STATUSES[filter];

  const statusPosts = acceptedStatuses
    ? allPosts.filter(post => {
        const status = normalizeStatus(post.status);

        if (filter === 'rejected') {
          return acceptedStatuses.has(status) ||
            isAdminRejectedPost(post) ||
            rejectedPostIds.has(post.id);
        }

        if (filter === 'scheduled' && status === 'approved') {
          return Boolean(post.scheduled_at);
        }

        return acceptedStatuses.has(status);
      })
    : allPosts;

  const posts = platformFilter === 'all'
    ? statusPosts
    : statusPosts.filter(post =>
        platformPosts(post).includes(platformFilter)
      );

  const activeFilter = FILTERS.find(item => item.value === filter);
  const activePlatform = PLATFORMS.find(item => item.value === platformFilter);

  // Resolve the displayed state from local state first, then backend data.
  const getDisplayedPausedState = post => {
    const templateId = getTemplateId(post);

    if (!templateId) return false;

    return automationStates[templateId] ?? isTemplatePaused(post);
  };

  // Optimistic pause/resume with rollback if the API fails.
  const handleAutomation = async post => {
    const templateId = getTemplateId(post);

    if (!templateId) {
      window.alert('Automation template not found for this post.');
      return;
    }

    const previousPaused = getDisplayedPausedState(post);
    const nextPaused = !previousPaused;

    // Update the button immediately.
    setAutomationStates(prev => ({
      ...prev,
      [templateId]: nextPaused,
    }));

    try {
      if (nextPaused) {
        await pauseTemplate(templateId).unwrap();
      } else {
        await resumeTemplate(templateId).unwrap();
      }

      // Refresh backend data after the operation succeeds.
      await refetch();
    } catch (err) {
      console.error('Automation update failed:', err);

      // Restore the previous state if the request fails.
      setAutomationStates(prev => ({
        ...prev,
        [templateId]: previousPaused,
      }));

      window.alert(
        err?.data?.detail ||
        err?.data?.message ||
        'Unable to update automation. Please try again.'
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError('');
    try {
      await deletePost(deleteTarget.id).unwrap();
      setDeleteTarget(null);
      await refetch();
    } catch (err) {
      console.error('Post deletion failed:', err);
      setDeleteError(
        err?.data?.detail ||
        err?.data?.message ||
        'Unable to delete post. Please try again.'
      );
    }
  };

  const columns = [
    {
      key: 'title',
      title: 'POST CONTENT',
      width: '28%',

      render: row => {
        const title = getPostDisplayTitle(row);

        return (
          <button
            type="button"
            onClick={() => setSelectedPostId(row.id)}
            className="group flex w-full items-start gap-2.5 rounded-lg p-1 text-left transition-all duration-300 hover:bg-indigo-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:border-indigo-600 group-hover:bg-indigo-600 group-hover:text-white group-hover:shadow-lg group-hover:shadow-indigo-200">
              <FileText
                size={16}
                className="transition-transform duration-300 group-hover:scale-110"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p
                title={title}
                className="truncate text-[13px] font-semibold text-slate-800 transition-colors duration-200 group-hover:text-indigo-700"
              >
                {title}
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-2">
                {row.platforms?.flat(Infinity).filter(Boolean).map((platform, index) => {
                  const key = String(platform).toLowerCase();

                  return (
                    <span
                      key={`${key}-${index}`}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 transition-colors duration-200 group-hover:text-indigo-600"
                    >
                      <PlatformIcon platform={key} size={13} />
                      {key === 'linkedin'
                        ? 'LinkedIn'
                        : key.charAt(0).toUpperCase() + key.slice(1)}
                    </span>
                  );
                })}

                {(!row.platforms ||
                  (Array.isArray(row.platforms) &&
                    row.platforms.flat(Infinity).filter(Boolean).length === 0)) && (
                  <span className="text-[11px] text-slate-400">
                    No platform
                  </span>
                )}
              </div>

              <PostAttribution post={row} />

              <PostRejectionNote post={row} />
            </div>
          </button>
        );
      },
    },

    {
      key: 'status',
      title: 'STATUS',
      width: '11%',
      render: row => <PostStatusCell post={row} />,
    },

    {
      key: 'created_at',
      title: 'CREATED',
      width: '17%',
      render: row => (
        <DateCell value={row.created_at} unavailable="Unavailable" />
      ),
    },

    {
      key: 'scheduled_at',
      title: 'SCHEDULED',
      width: '14%',
      render: row => (
        <DateCell
          value={row.scheduled_at}
          unavailable={
            normalizeStatus(row.status) === 'draft'
              ? 'Not scheduled'
              : '—'
          }
        />
      ),
    },

    {
      key: 'expires_at',
      title: 'EXPIRES',
      width: '13%',
      render: row => (
        <DateCell
          value={getExpirationTime(row)}
          unavailable="No expiry"
        />
      ),
    },

    {
      key: 'action',
      title: 'ACTIONS',
      width: '17%',
      headerClassName: 'text-center',
      cellClassName: 'text-center',

      render: row => {
        const templateId = getTemplateId(row);
        const paused = getDisplayedPausedState(row);
        const automationLoading = isPausing || isResuming;
        const adminReadOnly = role === 'admin' && !isPostOwnedByUser(row, user);

        return (
          <div className="flex items-center justify-center">
            <PostActionsMenu
              post={row}
              viewOnly={adminReadOnly}
              paused={paused}
              hasTemplate={!adminReadOnly && Boolean(templateId)}
              automationLoading={automationLoading}
              isDeleting={!adminReadOnly && isDeleting}
              onView={() => adminReadOnly
                ? navigate(PATHS.adminPostView(row.id), { state: { post: row, from: 'posts' } })
                : navigate(PATHS.postEditor(row.id))}
              onAutomation={() => handleAutomation(row)}
              onDelete={() => { setDeleteError(''); setDeleteTarget(row); }}
            />
          </div>
        );
      },
    },
  ];

  const emptyPostsMessage = filter || platformFilter !== 'all'
    ? `No ${platformFilter !== 'all' ? `${activePlatform?.label} ` : ''}${filter ? activeFilter?.label.toLowerCase() : ''} posts yet.`
    : 'No posts yet. Create your first draft.';
  const renderColumn = (key, post) => columns.find((column) => column.key === key)?.render(post);

  return (
    <div className="posts-page min-w-0 space-y-5">
      {filter === 'rejected' && allPosts
        .filter(post => ['cancelled', 'canceled'].includes(normalizeStatus(post.status)))
        .map(post => (
          <RejectedPostProbe
            key={post.id}
            post={post}
            onResult={handleRejectedPostResult}
          />
        ))}

      <PageHeader
        eyebrow="CONTENT MANAGEMENT"
        title="Manage your posts"
        subtitle="Create, review and manage your social media content."
        actions={
          <Button
            onClick={() => navigate(PATHS.createPost)}
            className="transition-all duration-300 hover:-translate-y-1 hover:shadow-lg active:translate-y-0"
          >
            Create post
          </Button>
        }
      />

      <div className="posts-main-container overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:border-indigo-100 hover:shadow-xl hover:shadow-slate-200/40">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="group flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-all duration-300 hover:rotate-6 hover:scale-105 hover:bg-indigo-600 hover:text-white hover:shadow-md hover:shadow-indigo-200">
              <FileText size={17} />
            </div>

            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-800">
                All posts
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Your content overview
              </p>
            </div>

            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-500 transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700">
              {allPosts.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="group inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-md active:translate-y-0 disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={`transition-transform duration-500 group-hover:rotate-180 ${
                isFetching ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>
        </div>

        <div className="p-3 sm:p-5">

          {/* Platform Filter */}
          <div className="mb-5">
            <div className="mb-3 flex items-center gap-2">
              <Share2 size={13} className="text-indigo-500 transition-transform duration-300 hover:rotate-12" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Social platforms
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map(item => {
                const active = platformFilter === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPlatformFilter(item.value)}
                    className={`group inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {item.value === 'all' ? (
                      <Share2 size={14} className="transition-transform duration-300 group-hover:rotate-12" />
                    ) : (
                      <PlatformIcon
                        platform={item.value}
                        size={14}
                        className={active ? 'text-white' : ''}
                      />
                    )}

                    {item.label}

                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] transition-colors duration-200 ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                      }`}
                    >
                      {platformCounts[item.value]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Filters */}
          <div className="mb-4 border-t border-slate-100 pt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Filter size={13} className="text-indigo-500 transition-transform duration-300 hover:rotate-12" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Filter by status
                </span>
              </div>

              {(filter || platformFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('');
                    setPlatformFilter('all');
                  }}
                  className="text-xs font-semibold text-indigo-600 transition-all duration-200 hover:translate-x-0.5 hover:text-indigo-800"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map(item => {
                const active = filter === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 ${
                      active
                        ? 'bg-slate-900 text-white shadow-md shadow-slate-200'
                        : 'border border-transparent bg-slate-50 text-slate-500 hover:border-indigo-100 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notifications */}
          <div className="mb-3 space-y-2">
            {isError && (
              <Alert tone="danger" title="Could not load posts">
                {error?.data?.detail || error?.error || 'Network error'}
              </Alert>
            )}
          </div>

          {/* Results Info */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Showing{' '}
              <span className="font-bold text-slate-800">
                {posts.length}
              </span>{' '}
              posts
              {filter ? ` · ${activeFilter?.label}` : ''}
              {platformFilter !== 'all'
                ? ` · ${activePlatform?.label}`
                : ''}
            </p>

            {isFetching && (
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-indigo-600 animate-fade-in">
                <RefreshCw size={11} className="animate-spin" />
                Updating...
              </span>
            )}
          </div>

          {/* Table */}
          {isLoading && <Skeleton rows={5} />}

          {!isLoading && !isError && (
            <>
              <div className="space-y-3 xl:hidden">
                {posts.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                    {emptyPostsMessage}
                  </div>
                ) : posts.map((post, index) => (
                  <article
                    key={post.id ?? post.post_id ?? index}
                    className={`min-w-0 rounded-xl border p-3 shadow-sm ${selectedPostId === post.id ? 'border-indigo-200 bg-indigo-50/40' : 'border-slate-200 bg-white'}`}
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">{renderColumn('title', post)}</div>
                      <div className="shrink-0">{renderColumn('action', post)}</div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-slate-100 pt-3">
                      {[
                        ['Status', 'status'],
                        ['Created', 'created_at'],
                        ['Scheduled', 'scheduled_at'],
                        ['Expires', 'expires_at'],
                      ].map(([label, key]) => (
                        <div key={key} className="min-w-0 space-y-1">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                          <div className="min-w-0 text-xs">{renderColumn(key, post)}</div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              <div className="posts-table hidden rounded-xl border border-slate-200 xl:block">
                <Table
                  columns={columns}
                  rows={posts}
                  selectedRowId={selectedPostId}
                  compact
                  tableClassName="w-full table-fixed"
                  empty={emptyPostsMessage}
                />
              </div>
            </>
          )}

          {/* Footer */}
          {!isLoading && !isError && posts.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 animate-fade-in">
              <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <CheckCircle2 size={13} className="text-emerald-500 transition-transform duration-300 hover:scale-125" />
                Content overview updated
              </span>

              <span className="text-[11px] text-slate-400">
                {posts.length} of {allPosts.length} total posts
              </span>
            </div>
          )}

        </div>
      </div>

      {/* Animations and Hover Styling */}
      <style>{`
        .posts-page {
          animation: postsPageEnter 450ms ease-out both;
        }

        @keyframes postsPageEnter {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .posts-main-container {
          animation: containerEnter 550ms ease-out both;
          animation-delay: 80ms;
        }

        @keyframes containerEnter {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.995);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .posts-page button:focus-visible {
          outline: 2px solid #818cf8;
          outline-offset: 3px;
        }

        .posts-table {
          scrollbar-width: thin;
          scrollbar-color: #c7d2fe #f8fafc;
        }

        .posts-table tbody tr {
          transition:
            background-color 220ms ease,
            box-shadow 220ms ease;
          animation: rowEnter 350ms ease both;
        }

        .posts-table tbody tr:nth-child(1) { animation-delay: 30ms; }
        .posts-table tbody tr:nth-child(2) { animation-delay: 60ms; }
        .posts-table tbody tr:nth-child(3) { animation-delay: 90ms; }
        .posts-table tbody tr:nth-child(4) { animation-delay: 120ms; }
        .posts-table tbody tr:nth-child(5) { animation-delay: 150ms; }
        .posts-table tbody tr:nth-child(n+6) { animation-delay: 180ms; }

        @keyframes rowEnter {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .posts-table tbody tr:hover {
          background-color: #f8faff;
          box-shadow: inset 3px 0 0 #6366f1;
        }

        .posts-table thead th {
          background: #f8fafc;
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.07em;
          text-transform: uppercase;
        }

        .posts-table tbody td {
          transition: background-color 200ms ease;
        }

        .posts-table tbody tr:hover td {
          background-color: transparent;
        }

        .posts-page button:active {
          transition-duration: 80ms;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fadeIn 250ms ease-out both;
        }

        @media (hover: none) {
          .posts-table tbody tr:hover {
            box-shadow: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .posts-page *,
          .posts-page *::before,
          .posts-page *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
            animation-delay: 0ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (isDeleting) return;
          setDeleteTarget(null);
          setDeleteError('');
        }}
        title="Delete post?"
        panelClassName="max-w-sm rounded-2xl"
        contentClassName="space-y-3 !px-4 !py-4 sm:!px-4 sm:!py-4"
        footer={(
          <>
            <Button
              variant="ghost"
              disabled={isDeleting}
              onClick={() => { setDeleteTarget(null); setDeleteError(''); }}
              className="!rounded-lg !px-3 !py-2 !text-sm"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={isDeleting}
              disabled={isDeleting}
              onClick={handleDelete}
              className="!rounded-lg !bg-rose-600 !px-3 !py-2 !text-sm hover:!bg-rose-700"
            >
              {isDeleting ? 'Deleting…' : 'Delete post'}
            </Button>
          </>
        )}
      >
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <Trash2 size={16} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {deleteTarget ? getPostDisplayTitle(deleteTarget) : 'Selected post'}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              This post will be permanently deleted. This action can’t be undone.
            </p>
          </div>
        </div>
        {deleteError && <Alert tone="danger" title="Could not delete post">{deleteError}</Alert>}
      </Modal>

    </div>
  );
}

export function PostsListPage() {
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role || '').toLowerCase();

  if (role === 'superadmin') {
    return (
      <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
        <AllPostsTable />
      </main>
    );
  }

  return <PostsListContent role={role} user={user} />;
}
