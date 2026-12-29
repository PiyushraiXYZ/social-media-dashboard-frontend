import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { getPostGenerationTitle } from '../../posts/generationUtils.js';

function deriveDestinationStatus(post) {
  if (!post) return 'Queued';
  const status = String(post.status || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (['posted', 'published'].includes(status)) return 'Published';
  if (['failed', 'failure'].includes(status)) return 'Failed';
  if (['posting', 'publishing', 'in_progress'].includes(status)) return 'Publishing';
  if (status.includes('approval')) return 'Awaiting approval';
  return 'Queued';
}

function statusTone(status) {
  switch (status) {
    case 'Published':
      return 'success';
    case 'Failed':
      return 'danger';
    case 'Publishing':
      return 'progress';
    case 'Awaiting approval':
      return 'warning';
    default:
      return 'info';
  }
}

function getDisplayTitle(post, postId) {
  const title = [post?.title, post?.generation_title, post?.original_title, post?.topic]
    .find((value) => typeof value === 'string' && value.trim() && value.trim().toLowerCase() !== 'untitled');
  if (title) return title.trim();
  try {
    const savedTitle = localStorage.getItem(`post-generation-title:${postId}`);
    if (savedTitle?.trim()) return savedTitle.trim();
  } catch {
    // Fall back to the title fields returned by the API.
  }
  const generatedTitle = getPostGenerationTitle(post);
  return generatedTitle && generatedTitle.toLowerCase() !== 'untitled' ? generatedTitle : 'Your post';
}

function friendlyOverallStatus(status) {
  const value = String(status || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (['posted', 'published'].includes(value)) return 'Published';
  if (['failed', 'failure'].includes(value)) return 'Could not publish';
  if (['posting', 'publishing', 'in_progress'].includes(value)) return 'Publishing';
  if (value.includes('approval')) return 'Waiting for approval';
  if (['queued', 'pending'].includes(value)) return 'Queued';
  return 'Preparing your post';
}

export function PublicationProgressPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const {
    data: post,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPostQuery(postId, {
    pollingInterval: 2000,
  });

  const normalizedStatus = String(post?.status || '').toLowerCase().replace(/[\s-]+/g, '_');
  const isDone = [
    'posted',
    'published',
    'publication_success',
    'failed',
    'failure',
    'publication_failed',
    'cancelled',
    'canceled',
  ].includes(normalizedStatus);

  const platforms = post?.platforms || [];
  const displayTitle = getDisplayTitle(post, postId);

  const redirected = useRef(false);
  useEffect(() => {
    if (isDone && !redirected.current) {
      redirected.current = true;
      setTimeout(() => {
        navigate(`/publish/${postId}/result`, { replace: true });
      }, 1500);
    }
  }, [isDone, navigate, postId]);

  if (isLoading) {
    return (
      <>
        <PageHeader
          eyebrow="PUBLISHING"
          title="Preparing your post"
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
          eyebrow="PUBLISHING"
          title="Publishing your post"
        />
        <Alert tone="danger" title="Could not load publication">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
        <div className="mt-4">
          <Button variant="ghost" onClick={() => navigate(PATHS.posts)}>
            Back to posts
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="PUBLISHING"
        title="Publishing your post"
        subtitle={displayTitle}
        actions={
          <Button variant="ghost" onClick={() => refetch()}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card
            title="Publishing progress"
            subtitle="Track the status of each selected channel."
          >
            {platforms.length === 0 ? (
              <Alert tone="info">No destinations selected.</Alert>
            ) : (
              <ul className="space-y-3">
                {platforms.map((platform) => {
                  const status = deriveDestinationStatus(post);
                  const isPublished = status === 'Published';
                  const isFailed = status === 'Failed';
                  const isPublishing = status === 'Publishing';
                  const isAwaitingApproval = status === 'Awaiting approval';

                  return (
                    <li
                      key={platform}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100">
                          <PlatformIcon platform={platform} size={18} />
                        </div>
                        <div>
                          <div className="text-sm font-medium capitalize text-slate-800">
                            {platform}
                          </div>
                          <div className="text-xs text-slate-500">
                            {isPublished && 'Post published successfully'}
                            {isPublishing && 'Publishing to this channel'}
                            {isAwaitingApproval && 'Waiting for approval before publishing'}
                            {isFailed && 'Failed to publish'}
                            {!isPublished &&
                              !isPublishing &&
                              !isAwaitingApproval &&
                              !isFailed &&
                              'Ready to publish'}
                          </div>
                        </div>
                      </div>

                      <Badge tone={statusTone(status)}>{status}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <strong>Overall status</strong>
              <div className="mt-1 flex items-center gap-2">
                <Badge tone={statusTone(deriveDestinationStatus(post))}>
                  {friendlyOverallStatus(post?.status)}
                </Badge>
                {!isDone && <span>Updates automatically</span>}
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button variant="ghost" onClick={() => navigate(PATHS.posts)}>
                Back to posts
              </Button>
              {isDone && (
                <Button
                  onClick={() => navigate(`/publish/${postId}/result`)}
                >
                  View result →
                </Button>
              )}
            </div>
          </Card>
        </div>

        <Card title="Post preview">
          <div className="text-sm font-medium text-slate-800">
            {displayTitle}
          </div>

          {(post?.media_url || post?.image_url || post?.generated_image_url) && (
            <img
              src={post.media_url || post.image_url || post.generated_image_url}
              alt="Publication media"
              className="mt-3 w-full rounded-lg border border-slate-200"
            />
          )}

          <p className="mt-3 line-clamp-4 text-xs text-slate-600">
            {post?.content_text || post?.caption || 'Your post content will appear here.'}
          </p>
        </Card>
      </div>
    </>
  );
}
