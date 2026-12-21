import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { ApprovalPreview } from '../../approval/components/ApprovalPreview.jsx';
import { PublishedTargetLinks } from '../../posts/components/PublishedTargetLinks.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';

function displayStatus(post) {
  const status = String(post?.status || 'Awaiting review');
  const adminStatus = String(post?.admin_status || '').toLowerCase().replace(/[\s-]+/g, '_');
  const rejected = adminStatus === 'rejected' || Boolean(
    post?.admin_rejection_reason ||
    post?.admin_reject_reason ||
    post?.admin_rejection_message ||
    post?.rejection_reason ||
    post?.rejected_reason
  );
  if (rejected) return 'Rejected';

  return status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatPlatform(platform) {
  const name = String(platform || '');
  return name.toLowerCase() === 'linkedin' ? 'LinkedIn' : name.charAt(0).toUpperCase() + name.slice(1);
}

export function AdminPostViewPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, isLoading, isError, error } = useGetPostQuery(postId, {
    skip: !postId,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const post = data?.post || data?.data || (data?.id ? data : null) || location.state?.post;
  const platforms = (Array.isArray(post?.platforms) ? post.platforms : [post?.platforms])
    .flat(Infinity)
    .filter(Boolean)
    .map(formatPlatform);

  return (
    <>
      <PageHeader
        eyebrow="ADMIN · READ ONLY"
        title="Post preview"
        subtitle="Review the submitted content and publishing details. This view cannot edit the post."
        actions={(
          <Button
            variant="ghost"
            onClick={() => navigate(location.state?.from === 'posts' ? PATHS.posts : PATHS.approval)}
          >
            {location.state?.from === 'posts' ? 'Back to posts' : 'Back to approvals'}
          </Button>
        )}
      />
      {isLoading && !post ? <Card><Skeleton rows={5} /></Card> : isError && !post ? (
        <Alert tone="danger" title="Could not load this post">
          {error?.data?.detail || error?.error || 'Please return to approvals and try again.'}
        </Alert>
      ) : !post ? (
        <Alert tone="info">This post is no longer available.</Alert>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card title="Post content">
              <ApprovalPreview post={post} />
            </Card>
          </div>
          <Card title="Post details">
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <dt className="text-slate-500">Status</dt>
                <dd><Badge tone="warning">{displayStatus(post)}</Badge></dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-3">
                <dt className="text-slate-500">Publishing to</dt>
                <dd className="text-right text-slate-800">{platforms.length ? platforms.join(', ') : 'Not specified'}</dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-3 last:pb-0">
                <dt className="text-slate-500">Scheduled for</dt>
                <dd className="text-right text-slate-800">{post.scheduled_at ? fmtLocal(post.scheduled_at) : 'Not scheduled'}</dd>
              </div>
            </dl>
            <PublishedTargetLinks targets={post.targets} />
          </Card>
        </div>
      )}
    </>
  );
}
