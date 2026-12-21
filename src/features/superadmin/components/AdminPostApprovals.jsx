import { useState } from 'react';
import { format } from 'date-fns';
import { Check, Clock3, Eye, FileText, RefreshCw, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { parseServerDate } from '../../../utils/date.js';
import { PATHS } from '../../../routes/routePaths.js';
import { PostThumbnailPreview } from '../../posts/components/PostThumbnailPreview.jsx';
import {
  useApproveAdminPostMutation,
  useListPendingAdminPostsQuery,
  useRejectAdminPostMutation,
} from '../api.js';

function errorMessage(error) {
  const detail = error?.data?.detail;
  return typeof detail === 'string' ? detail : error?.error || 'Please try again.';
}

function platformNames(platforms) {
  const values = Array.isArray(platforms) ? platforms : platforms ? [platforms] : [];
  return values.flat(Infinity).map((item) => typeof item === 'object' ? item?.platform || item?.name : item).filter(Boolean);
}

function scheduleLabel(value) {
  if (!value) return 'Schedule not set';
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Schedule unavailable' : format(date, 'EEE, d MMM yyyy · h:mm a');
}

export function AdminPostApprovals() {
  const query = useListPendingAdminPostsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [approvePost, approveState] = useApproveAdminPostMutation();
  const [rejectPost, rejectState] = useRejectAdminPostMutation();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const posts = query.data?.pending || query.data?.data?.pending || [];

  const handleApprove = async (post) => {
    setBusyId(post.id);
    setActionError('');
    try {
      await approvePost(post.id).unwrap();
      await query.refetch();
    } catch (error) {
      setActionError(`Could not approve post #${post.id}: ${errorMessage(error)}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    const trimmed = reason.trim();
    if (!trimmed || !rejectTarget) return;
    setBusyId(rejectTarget.id);
    setActionError('');
    try {
      await rejectPost({ postId: rejectTarget.id, reason: trimmed }).unwrap();
      setRejectTarget(null);
      setReason('');
      await query.refetch();
    } catch (error) {
      setActionError(`Could not reject post #${rejectTarget.id}: ${errorMessage(error)}`);
    } finally {
      setBusyId(null);
    }
  };

  if (query.isLoading) return <Skeleton rows={4} />;
  if (query.isError) return <Alert tone="danger" title="Could not load posts awaiting approval">{errorMessage(query.error)}</Alert>;

  return (
    <section className="space-y-4 p-3 sm:p-5" aria-label="Admin post approvals">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Admin Post Approvals</h2>
          <p className="mt-1 text-sm text-slate-500">Review posts created by admins before they are published.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw size={14} className={query.isFetching ? 'animate-spin' : ''} /> Refresh
        </Button>
      </div>
      {actionError && <Alert tone="danger" title="Approval action failed">{actionError}</Alert>}
      {posts.length === 0 ? (
        <EmptyState icon={<Check size={24} />} title="No posts need review" description="Admin posts awaiting your decision will appear here." />
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {posts.map((post) => {
            const platforms = platformNames(post.platforms);
            const canDecide = post.can_admin_decide !== false;
            return (
              <li key={post.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <PostThumbnailPreview post={post} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900">{post.title?.trim() || `Post #${post.id}`}</h3>
                      <Badge>{canDecide ? 'Awaiting superadmin review' : 'Awaiting user approval'}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{post.user_email || `User #${post.user_id}`} · ID {post.user_id}</p>
                    {post.content_text?.trim() && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{post.content_text.trim()}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><FileText size={13} /> {platforms.length ? platforms.join(', ') : 'No platforms listed'}</span>
                      <span className="inline-flex items-center gap-1"><Clock3 size={13} /> {scheduleLabel(post.scheduled_at)}</span>
                      <Link to={PATHS.postView(post.id)} state={{ post }} className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"><Eye size={13} /> View post</Link>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:pl-3">
                    {canDecide ? <>
                      <Button size="sm" onClick={() => handleApprove(post)} loading={busyId === post.id && approveState.isLoading} disabled={busyId != null}>
                        <Check size={14} /> Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => { setRejectTarget(post); setReason(''); setActionError(''); }} disabled={busyId != null}>
                        <X size={14} /> Reject
                      </Button>
                    </> : <span className="text-xs text-slate-500">Actions available after user approval</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={Boolean(rejectTarget)} onClose={() => { if (!rejectState.isLoading) setRejectTarget(null); }} title={`Reject post #${rejectTarget?.id ?? ''}`}>
        <div className="space-y-3">
          <label htmlFor="admin-post-rejection-reason" className="block text-sm font-medium text-slate-700">Reason for rejection</label>
          <textarea id="admin-post-rejection-reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={4} maxLength={1000} placeholder="Explain what needs to change…" className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
          {actionError && <Alert tone="danger" title="Could not reject post">{actionError}</Alert>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={rejectState.isLoading}>Cancel</Button>
            <Button variant="danger" onClick={handleReject} loading={rejectState.isLoading} disabled={!reason.trim() || rejectState.isLoading}>Reject post</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
