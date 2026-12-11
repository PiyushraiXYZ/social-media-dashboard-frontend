import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { parseServerDate } from '../../../utils/date.js';
import { PATHS } from '../../../routes/routePaths.js';

function getPostId(post) {
  return post.id ?? post.post_id;
}

function getPlatforms(post) {
  const platforms = post.platforms ?? post.destinations ?? [];
  return (Array.isArray(platforms) ? platforms.flat(Infinity) : [platforms])
    .map((platform) => typeof platform === 'object' ? platform?.platform || platform?.name : platform)
    .filter((platform) => typeof platform === 'string' && platform.trim());
}

function getMedia(post) {
  const url = post.video_url || post.media_url || post.generated_image_url || post.image_url;
  if (typeof url !== 'string' || !url.trim()) return null;
  const kind = String(post.media_type || post.mime_type || post.media_kind || '').toLowerCase();
  const isVideo = Boolean(post.video_url) || kind.includes('video') || /\.(mp4|mov|webm)(?:$|[?#])/i.test(url);
  return { url, isVideo };
}

function getTitle(post) {
  const title = [post.title, post.generation_title, post.original_title]
    .find((value) => typeof value === 'string' && value.trim() && value.trim().toLowerCase() !== 'untitled');
  if (title) return title.trim();
  const content = post.content_text || post.caption || post.content || '';
  if (typeof content === 'string' && content.trim()) {
    return content.trim().split(/\r?\n/)[0].slice(0, 100);
  }
  return 'Untitled post';
}

function getScheduleLabel(post) {
  const value = post.scheduled_at || post.scheduled_for || post.publish_at || post.start_date;
  if (!value) return 'Schedule not set';
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return 'Schedule unavailable';
  return format(date, 'EEE, d MMM · h:mm a');
}

function humanize(value, fallback) {
  if (!value) return fallback;
  if (String(value).toLowerCase() === 'ai') return 'AI';
  return String(value).replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function platformLabel(value) {
  const labels = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram' };
  return labels[String(value).toLowerCase()] || humanize(value, value);
}

function getHrStatus(post, waitingForHr, isAdmin) {
  if (waitingForHr) return 'Waiting for User review';
  const status = String(post.hr_status || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (['pending', 'awaiting', 'awaiting_approval', 'awaiting_hr_approval', 'pending_hr_approval'].includes(status)) return isAdmin ? 'Awaiting User review' : 'Needs your review';
  if (['approved', 'complete', 'completed'].includes(status)) return 'Approved by User';
  if (['rejected', 'declined'].includes(status)) return 'Rejected by User';
  return humanize(post.hr_status, 'User review complete');
}

function getErrorMessage(error) {
  const detail = error?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((item) => item?.msg || item?.message || String(item)).join(' ');
  return error?.error || error?.message || 'Something went wrong. Please try again.';
}

export function PostApprovalQueue({
  stage,
  posts = [],
  count,
  isLoading = false,
  isFetching = false,
  isError = false,
  error,
  refetch,
  onApprove,
  onReject,
}) {
  const isAdmin = stage === 'admin';
  const navigate = useNavigate();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [actionState, setActionState] = useState({ loading: false, feedback: null });
  const canDecide = (post) => !isAdmin || post.can_admin_decide === true;

  const handleApprove = async (post) => {
    setActionState({ loading: true, feedback: null });
    try {
      await onApprove(getPostId(post));
      setActionState({ loading: false, feedback: { tone: 'success', message: 'Post approved. The review queue has been updated.' } });
      await refetch?.();
    } catch (actionError) {
      setActionState({ loading: false, feedback: { tone: 'danger', message: getErrorMessage(actionError) } });
    }
  };

  const handleReject = async () => {
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setActionState({ loading: false, feedback: { tone: 'danger', message: 'Enter a reason before rejecting this post.' } });
      return;
    }
    setActionState({ loading: true, feedback: null });
    try {
      await onReject({ postId: getPostId(rejectTarget), reason: trimmedReason });
      setRejectTarget(null);
      setReason('');
      setActionState({ loading: false, feedback: { tone: 'success', message: 'Post rejected. The review queue has been updated.' } });
      await refetch?.();
    } catch (actionError) {
      setActionState({ loading: false, feedback: { tone: 'danger', message: getErrorMessage(actionError) } });
    }
  };

  if (isLoading) return <Skeleton rows={3} />;
  if (isError) {
    return <Alert tone="danger" title="Could not load approval queue">{getErrorMessage(error)}</Alert>;
  }

  const postCount = Number.isFinite(count) ? count : posts.length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600" aria-live="polite">
          {postCount} {postCount === 1 ? 'post' : 'posts'} {isAdmin ? 'in the review queue' : 'waiting for your review'}
        </p>
        <Button variant="ghost" size="sm" onClick={() => refetch?.()} loading={isFetching} disabled={isFetching}>
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {actionState.feedback && (!rejectTarget || actionState.feedback.tone === 'success') && (
        <Alert tone={actionState.feedback.tone}>{actionState.feedback.message}</Alert>
      )}

      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
          <p className="text-sm font-medium text-slate-800">{isAdmin ? 'No posts are waiting for review' : 'You’re all caught up'}</p>
          <p className="mt-1 text-sm text-slate-500">{isAdmin ? 'New posts will appear here as they enter the approval workflow.' : 'Posts that need your approval will appear here.'}</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {posts.map((post, index) => {
            const id = getPostId(post) ?? `approval-${index}`;
            const media = getMedia(post);
            const platforms = getPlatforms(post);
            const title = getTitle(post);
            const content = post.content_text || post.caption || post.content;
            const adminCanDecide = canDecide(post);
            const waitingForHr = isAdmin && !adminCanDecide;
            const hrStatus = getHrStatus(post, waitingForHr, isAdmin);
            const trigger = [post.trigger_type, post.trigger_name].filter(Boolean).map((value) => humanize(value, '')).join(' · ');

            return (
              <li key={id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  {media?.isVideo ? (
                    <video src={media.url} aria-label="Post video preview" controls preload="metadata" className="h-16 w-24 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover" />
                  ) : media ? (
                    <img src={media.url} alt="Post media preview" className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover" />
                  ) : (
                    <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-indigo-50 text-sm font-semibold text-indigo-600">{post.ai_generated ? 'AI' : 'POST'}</div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900" title={title}>{title}</h3>
                      {post.ai_generated && <Badge tone="info">AI generated</Badge>}
                    </div>
                    {typeof content === 'string' && content.trim() && content.trim() !== title && (
                      <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-slate-600">{content}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>{getScheduleLabel(post)}</span>
                      {platforms.length > 0 && (
                        <span className="flex items-center gap-1.5">
                          {platforms.map((platform) => <span key={platform} className="inline-flex items-center gap-1"><PlatformIcon platform={platform} size={14} />{platformLabel(platform)}</span>)}
                        </span>
                      )}
                      {trigger && <span>{trigger}</span>}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={waitingForHr ? 'warning' : post.hr_status === 'rejected' ? 'danger' : 'info'}>User: {hrStatus}</Badge>
                      {post.hr_rejection_reason && <span className="text-xs text-red-700">Reason: {post.hr_rejection_reason}</span>}
                    </div>
                    {waitingForHr && <p className="mt-2 text-xs text-amber-800">Admin review will be available after User approval.</p>}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pl-3">
                  {isAdmin && getPostId(post) != null && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => navigate(PATHS.adminPostView(getPostId(post)), { state: { post } })}
                    >
                      View post
                    </Button>
                  )}
                  {adminCanDecide ? (
                    <>
                      <Button size="sm" loading={actionState.loading} disabled={actionState.loading} onClick={() => handleApprove(post)}>Approve</Button>
                      <Button size="sm" variant="ghost" disabled={actionState.loading} onClick={() => { setRejectTarget(post); setReason(''); setActionState((state) => ({ ...state, feedback: null })); }}>Reject</Button>
                    </>
                  ) : <Badge tone="warning">Waiting for User review</Badge>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (actionState.loading) return;
          setRejectTarget(null);
          setReason('');
        }}
        title="Reject this post?"
        footer={(
          <>
            <Button variant="ghost" disabled={actionState.loading} onClick={() => { setRejectTarget(null); setReason(''); }}>Cancel</Button>
            <Button variant="danger" loading={actionState.loading} disabled={actionState.loading} onClick={handleReject}>
              {actionState.loading ? 'Submitting…' : 'Reject post'}
            </Button>
          </>
        )}
      >
        <Input
          label="Reason for rejection"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Explain what needs to change"
          disabled={actionState.loading}
          maxLength={1000}
          autoFocus
        />
        {actionState.feedback?.tone === 'danger' && <div className="mt-3"><Alert tone="danger">{actionState.feedback.message}</Alert></div>}
      </Modal>
    </div>
  );
}
