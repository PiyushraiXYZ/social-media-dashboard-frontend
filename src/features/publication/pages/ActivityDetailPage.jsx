import { useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { ActivityTimeline } from '../components/ActivityTimeline.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { fmtLocal } from '../../../utils/date.js';

export function ActivityDetailPage() {
  const { postId } = useParams();
  const { data, isLoading, isError, error } = useGetPostQuery(postId, { skip: !postId });
  const post = data?.post || data?.data || data;
  const platforms = Array.isArray(post?.platforms) ? post.platforms.flat(Infinity) : [];
  return <>
    <PageHeader eyebrow="Publication · Activity detail" title={post?.title || `Post #${postId}`} subtitle={post ? `Post #${post.id || postId} · ${post.status || 'Status unavailable'}` : 'Publication details returned by the server.'} />
    {isLoading ? <Skeleton rows={5} /> : isError ? <Alert tone="danger" title="Could not load publication details">{error?.data?.detail || error?.error || 'Network error'}</Alert> : !post ? <Alert tone="info">No post data was returned for ID {postId}.</Alert> : <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Card title="Lifecycle history"><ActivityTimeline post={post} /></Card>
      <Card title="Publication details">
        <div className="space-y-3 text-sm">
          <p><span className="font-medium">Status:</span> {post.status || 'Not provided'}</p>
          <p><span className="font-medium">Scheduled:</span> {post.scheduled_at ? fmtLocal(post.scheduled_at) : 'No schedule returned'}</p>
          <p><span className="font-medium">Destinations:</span> {platforms.length ? platforms.join(', ') : 'No platforms returned'}</p>
          <div>
            <h3 className="font-medium">Caption</h3>
            <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">
              {post.content_text || post.caption || 'No caption returned for this post.'}
            </p>
          </div>
          {post.destination_results && <pre className="overflow-auto rounded bg-slate-50 p-3 text-xs">{JSON.stringify(post.destination_results, null, 2)}</pre>}
        </div>
      </Card>
    </div>}
  </>;
}
