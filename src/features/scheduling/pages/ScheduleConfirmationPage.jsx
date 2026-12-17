import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { getPostDisplayTitle } from '../../posts/generationUtils.js';

function formatPublishTime(value) {
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : format(date, 'EEE, dd MMM · h:mm a');
}

function formatPlatformName(platform) {
  const value = String(platform || '').trim().toLowerCase();
  if (value === 'linkedin') return 'LinkedIn';
  if (value === 'facebook') return 'Facebook';
  if (value === 'instagram') return 'Instagram';
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatReviewStatus(status) {
  const value = String(status || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (value.includes('admin') && (value.includes('awaiting') || value.includes('pending'))) return 'Awaiting admin approval';
  if (value.includes('hr') && (value.includes('awaiting') || value.includes('pending'))) return 'Awaiting admin approval';
  if (['awaiting_approval', 'pending_approval', 'pending'].includes(value)) return 'Awaiting admin approval';
  if (['scheduled', 'approved'].includes(value)) return 'Scheduled';
  if (['posted', 'published', 'publication_success'].includes(value)) return 'Published';
  if (value === 'failed') return 'Needs attention';
  return '';
}

export function ScheduleConfirmationPage() {
  const { postId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useGetPostQuery(postId, { skip: !postId });
  const post = data?.post || data?.data || data;
  const isApproved = String(post?.status || '').toLowerCase() === 'approved';
  const scheduledAt = location.state?.scheduledAt || post?.scheduled_at;
  const postTitle = post ? getPostDisplayTitle(post) : '';
  const caption = post?.content_text || post?.caption || '';
  const normalizedCaption = caption.trim().replace(/\s+/g, ' ');
  const hasSeparateTitle = postTitle && postTitle !== normalizedCaption;
  const platforms = (Array.isArray(post?.platforms) ? post.platforms.flat(Infinity) : [post?.platform])
    .filter(Boolean)
    .map(formatPlatformName);
  const reviewStatus = formatReviewStatus(post?.status);

  if (isLoading) return <><PageHeader title="Loading schedule…" /><Card><Skeleton rows={4} /></Card></>;
  if (isError) return <Alert tone="danger" title="Could not load scheduled post">{error?.data?.detail || error?.error || 'Network error'}</Alert>;
  if (!post) return <Alert tone="warning" title="Post not found">We couldn’t find the scheduled post. Return to your posts and try again.</Alert>;

  return <>
    <PageHeader
      eyebrow="Schedule confirmed"
      title={isApproved ? 'Your post is scheduled' : 'Submitted for admin approval'}
      subtitle={scheduledAt
        ? isApproved ? `Approved to publish ${formatPublishTime(scheduledAt)}` : `If approved, it will publish ${formatPublishTime(scheduledAt)}`
        : isApproved ? 'Your post is approved and will publish shortly.' : 'Your post is awaiting admin approval.'}
    />
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Card title={hasSeparateTitle ? postTitle : 'Post preview'}>
        {post.media_url || post.image_url ? <img className="mb-4 max-h-96 w-full rounded-lg object-contain" src={post.media_url || post.image_url} alt="Post media" /> : null}
        {caption ? <p className="whitespace-pre-wrap text-sm text-slate-700">{caption}</p> : <p className="text-sm text-slate-500">No caption added.</p>}
      </Card>
      <Card title="Schedule details">
        <dl className="space-y-4 text-sm">
          {scheduledAt && <div className="flex justify-between gap-4"><dt className="text-slate-500">Publish time</dt><dd className="text-right font-medium text-slate-800">{formatPublishTime(scheduledAt)}</dd></div>}
          {platforms.length > 0 && <div className="flex justify-between gap-4"><dt className="text-slate-500">Publishing to</dt><dd className="text-right font-medium text-slate-800">{platforms.join(', ')}</dd></div>}
          {reviewStatus && <div className="flex justify-between gap-4"><dt className="text-slate-500">Status</dt><dd className="text-right font-medium text-slate-800">{reviewStatus}</dd></div>}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => navigate(PATHS.posts)}>View my posts</Button>
          <Button variant="ghost" onClick={() => navigate(PATHS.postEditor(postId))}>Back to post</Button>
        </div>
      </Card>
    </div>
  </>;
}
