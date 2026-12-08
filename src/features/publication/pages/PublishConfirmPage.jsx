import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { usePublishPostMutation } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { getPostGenerationTitle } from '../../posts/generationUtils.js';

function getDisplayTitle(post, postId) {
  const title = [post?.title, post?.generation_title, post?.original_title, post?.topic]
    .find((value) => typeof value === 'string' && value.trim() && value.trim().toLowerCase() !== 'untitled');
  if (title) return title.trim();

  try {
    const savedTitle = localStorage.getItem(`post-generation-title:${postId}`);
    if (savedTitle?.trim()) return savedTitle.trim();
  } catch {
    // Continue with title fields returned by the API when storage is unavailable.
  }

  const generatedTitle = getPostGenerationTitle(post);
  return generatedTitle && generatedTitle.toLowerCase() !== 'untitled' ? generatedTitle : 'Your post';
}

function getFriendlyStatus(status) {
  const value = String(status || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (['failed', 'failure'].includes(value)) return 'Previous attempt failed';
  if (['posted', 'published'].includes(value)) return 'Published';
  if (['posting', 'publishing', 'in_progress'].includes(value)) return 'Publishing';
  if (value.includes('approval')) return 'Waiting for approval';
  if (value === 'draft') return 'Draft';
  if (value === 'scheduled') return 'Scheduled';
  return 'Ready to publish';
}

function formatSchedule(value) {
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  }).format(date);
}

function platformName(platform) {
  const names = { linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook' };
  const value = String(platform || '').toLowerCase();
  return names[value] || (value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Social channel');
}

export function PublishConfirmPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const cancelPublishing = () => {
    navigate(PATHS.posts, location.state?.returnToDrafts ? { state: { filter: 'draft' } } : undefined);
  };

  const { data: post, isLoading, isError, error } = useGetPostQuery(postId);
  const [publishPost, { isLoading: publishing }] = usePublishPostMutation();

  const handlePublish = async () => {
    setServerError('');
    try {
      const res = await publishPost(postId).unwrap();
      console.log('[publish] success:', res);
      navigate(`/publish/${postId}/progress`, { replace: true });
    } catch (err) {
      console.error('[publish] error:', err);
      let message = 'Failed to start publishing.';
      if (err?.data?.detail) {
        message = Array.isArray(err.data.detail)
          ? err.data.detail
              .map((d) => `${d.loc?.join('.')}: ${d.msg}`)
              .join(' | ')
          : err.data.detail;
      } else if (err?.error) {
        message = err.error;
      }
      setServerError(message);
    }
  };

  if (isLoading) {
    return (
      <>
        <PageHeader
          eyebrow="06 / Publication · Final confirmation"
          title="Loading…"
        />
        <Card>
          <Skeleton rows={4} />
        </Card>
      </>
    );
  }

  if (isError) {
    return (
      <>
        <PageHeader
          eyebrow="06 / Publication · Final confirmation"
          title="Confirm publishing"
        />
        <Alert tone="danger" title="Could not load post">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
        <div className="mt-4">
          <Button variant="ghost" onClick={cancelPublishing}>
            Back to posts
          </Button>
        </div>
      </>
    );
  }

  const platforms = post?.platforms || [];
  const displayTitle = getDisplayTitle(post, postId);
  const failedPreviously = ['failed', 'failure'].includes(String(post?.status || '').toLowerCase());

  return (
    <>
      <PageHeader
        eyebrow="06 / Publication · Final confirmation"
        title={displayTitle}
        subtitle="Review your content and destination before publishing."
      />

      {serverError && (
        <div className="mb-4">
          <Alert tone="danger" title="Could not publish">
            {serverError}
          </Alert>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* ─── LEFT: Preview ─── */}
        <div className="lg:col-span-2">
          <Card title="Final publication review">
            <div className="flex items-start justify-between">
              <div className="text-sm font-medium text-slate-800">
                {displayTitle}
              </div>
              <Badge tone={failedPreviously ? 'danger' : 'info'}>{getFriendlyStatus(post?.status)}</Badge>
            </div>

            {post?.media_url && (
              <img
                src={post.media_url}
                alt="Publication media"
                className="mt-3 w-full rounded-lg border border-slate-200"
              />
            )}

            <p className="mt-3 whitespace-pre-wrap text-xs text-slate-600">
              {post?.content_text || '—'}
            </p>
          </Card>
        </div>

        {/* ─── RIGHT: Confirm panel ─── */}
        <Card title="Confirm publishing intent">
          <div className="text-xs text-slate-500">
            Publishing to {platforms.length === 1 ? '1 channel' : `${platforms.length} channels`}
          </div>

          <ul className="mt-3 space-y-2">
            {platforms.map((p) => (
              <li
                key={p}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <PlatformIcon platform={p} />
                  <span className="text-sm capitalize text-slate-800">
                    {platformName(p)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-3 text-xs text-slate-500">
            <div className="flex items-center justify-between gap-3">
              <span>Post status</span>
              <Badge tone={failedPreviously ? 'danger' : 'info'}>{getFriendlyStatus(post?.status)}</Badge>
            </div>
            {post?.scheduled_at && (
              <div className="flex items-start justify-between gap-3">
                <span>{failedPreviously ? 'Last scheduled' : 'Scheduled for'}</span>
                <time dateTime={post.scheduled_at} className="text-right font-medium text-slate-700">
                  {formatSchedule(post.scheduled_at)}
                </time>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Button
              onClick={handlePublish}
              disabled={publishing || platforms.length === 0}
            >
              {publishing
                ? 'Starting…'
                : failedPreviously
                  ? 'Try publishing again'
                  : `Publish to ${platforms.length} channel${platforms.length !== 1 ? 's' : ''}`}
            </Button>
            <Button variant="ghost" onClick={cancelPublishing}>
              Back to posts
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
