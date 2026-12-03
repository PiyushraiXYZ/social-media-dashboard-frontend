import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';

export function ScheduleConfirmationPage() {
  const { postId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useGetPostQuery(postId, { skip: !postId });
  const post = data?.post || data?.data || data;
  const scheduledAt = location.state?.scheduledAt || post?.scheduled_at;

  if (isLoading) return <><PageHeader title="Loading schedule…" /><Card><Skeleton rows={4} /></Card></>;
  if (isError) return <Alert tone="danger" title="Could not load scheduled post">{error?.data?.detail || error?.error || 'Network error'}</Alert>;
  if (!post) return <Alert tone="warning" title="Post not found">No post was returned for ID {postId}.</Alert>;

  return <>
    <PageHeader
      eyebrow="Scheduling · Confirmation"
      title="Schedule saved."
      subtitle={scheduledAt ? `Post #${post.id || postId} · ${fmtLocal(scheduledAt)}` : `Post #${post.id || postId} · Current schedule from the server.`}
    />
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Card title="Scheduled post">
        {post.media_url || post.image_url ? <img className="mb-4 max-h-96 w-full rounded-lg object-contain" src={post.media_url || post.image_url} alt="Post media" /> : null}
        <p className="whitespace-pre-wrap text-sm text-slate-700">{post.content_text || post.caption || 'No caption returned for this post.'}</p>
      </Card>
      <Card title="Publication plan">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4"><dt>Post ID</dt><dd>{post.id || postId}</dd></div>
          <div className="flex justify-between gap-4"><dt>Status</dt><dd>{post.status || 'Unknown'}</dd></div>
          <div className="flex justify-between gap-4"><dt>Scheduled</dt><dd>{scheduledAt ? fmtLocal(scheduledAt) : 'No schedule returned'}</dd></div>
          <div className="flex justify-between gap-4"><dt>Platforms</dt><dd>{Array.isArray(post.platforms) ? post.platforms.flat(Infinity).join(', ') : 'Not provided'}</dd></div>
        </dl>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => navigate(PATHS.calendar)}>Open calendar</Button>
          <Button variant="ghost" onClick={() => navigate(PATHS.postEditor(postId))}>Back to post</Button>
        </div>
      </Card>
    </div>
  </>;
}
