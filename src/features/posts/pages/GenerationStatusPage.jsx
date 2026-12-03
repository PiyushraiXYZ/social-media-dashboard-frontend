import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Progress } from '../../../components/ui/Progress/Progress.jsx';
import { useLazyGetGenerateStatusQuery, useGetPostQuery, useSubmitPostForApprovalMutation } from '../api.js';
import { setGeneration } from '../postsSlice.js';
import { PATHS } from '../../../routes/routePaths.js';
import { apiClient } from '../../../lib/apiClient.js';
import { fmtLocal } from '../../../utils/date.js';
import { getGeneratedCaption, getGeneratedCaptionLengthError } from '../captionUtils.js';

const STAGE_LABELS = [
  { key: 'content', label: 'Content generation' },
  { key: 'image', label: 'Image generation' },
  { key: 'branding', label: 'Branding processing' },
];

const IMAGE_FIELDS = ['generated_image_url', 'image_url', 'media_url', 'image', 'media'];

function getImageUrl(post) {
  for (const field of IMAGE_FIELDS) {
    const value = post?.[field];
    const url = typeof value === 'string' ? value : value?.url || value?.secure_url;
    if (typeof url === 'string' && url.trim() && !['null', 'undefined'].includes(url.trim())) {
      return url.trim();
    }
  }
  return null;
}

export function GenerationStatusPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const gen = useSelector((s) => s.posts.generation);

  const [fetchStatus] = useLazyGetGenerateStatusQuery();
  const pollRef = useRef(null);
  const attemptsRef = useRef(0);
  const [localStatus, setLocalStatus] = useState('PENDING');
  const [confirmSchedule, setConfirmSchedule] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitForApproval, { isLoading: isSubmitting }] = useSubmitPostForApprovalMutation();
  const result = gen.result || {};
  const generatedCaption = gen.status === 'generated'
    ? getGeneratedCaption(result)
    : null;
  const generatedCaptionError = gen.status === 'generated'
    ? getGeneratedCaptionLengthError(generatedCaption)
    : '';
  const generatedPosts = Array.isArray(result.posts)
    ? result.posts
    : [result.post || result.data?.post || result.data || result];
  const postId = result.post_id || result.data?.post_id || generatedPosts[0]?.post_id || generatedPosts[0]?.id || result.id;
  const scheduledAt = gen.request?.publishMode === 'later' ? gen.request?.scheduledAt : null;
  const { data: savedPostResponse } = useGetPostQuery(postId, {
    skip: gen.status !== 'generated' || !postId,
  });

  useEffect(() => {
    if (!taskId) return;

    const poll = async () => {
      try {
        const res = await fetchStatus(taskId).unwrap();
        console.log('[poll]', res);

        const taskStatus = String(res.status || res.state || 'PENDING').toUpperCase();
        setLocalStatus(taskStatus);

        if (['SUCCESS', 'COMPLETED', 'DONE'].includes(taskStatus)) {
          clearInterval(pollRef.current);

          const result = res.result || {};
          dispatch(apiClient.util.invalidateTags(['Post']));
          dispatch(
            setGeneration({
              status: 'generated',
              taskId,
              result,
              stages: STAGE_LABELS.map((s) => ({ ...s, state: 'done' })),
            })
          );

          // Keep the generated response visible here so users can review it
          // before choosing to edit the post.
        } else if (['FAILURE', 'FAILED', 'ERROR'].includes(taskStatus)) {
          clearInterval(pollRef.current);
          dispatch(
            setGeneration({
              status: 'failed',
              taskId,
              error: res.error || 'Generation failed.',
              stages: STAGE_LABELS.map((s) => ({
                ...s,
                state: s.key === 'content' ? 'failed' : 'queued',
              })),
            })
          );
        } else {
          // PENDING / STARTED / RETRY → still running
          attemptsRef.current += 1;
          if (attemptsRef.current > 60) {
            clearInterval(pollRef.current);
            dispatch(
              setGeneration({
                status: 'failed',
                taskId,
                error: 'Generation timed out after ~3 minutes.',
              })
            );
          }
        }
      } catch (err) {
        console.error('[poll error]', err);
      }
    };

    poll();
    pollRef.current = setInterval(poll, 3000);

    return () => clearInterval(pollRef.current);
  }, [taskId, fetchStatus, dispatch]);

  const stages = gen.stages?.length
    ? gen.stages
    : STAGE_LABELS.map((s) => ({ ...s, state: 'queued' }));

  const isFailed = gen.status === 'failed';
  const savedPost = savedPostResponse?.post || savedPostResponse?.data || savedPostResponse;
  const responsePosts = generatedPosts.map((post, index) =>
    index === 0 && savedPost && typeof savedPost === 'object'
      ? { ...post, ...savedPost }
      : post
  ).map((post) => {
    if (!gen.request?.captionOnly || !post || typeof post !== 'object' || !gen.request.preservedImageUrl) {
      return post;
    }
    return {
      ...post,
      media_url: post.media_url || gen.request.preservedImageUrl,
    };
  });
  const hasOutput = gen.status === 'generated' && (
    Boolean(generatedCaption) || responsePosts.some((post) =>
      post && (post.caption || post.content_text || post.content || post.text || post.generated_text || post.generated_content || getImageUrl(post))
    )
  );
  const handleScheduleSubmit = async () => {
    if (!postId || !scheduledAt) return;
    setSubmitError('');
    try {
      await submitForApproval({
        id: postId,
        scheduled_at: scheduledAt,
        timezone: gen.request?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      }).unwrap();
      setConfirmSchedule(false);
      setSubmitSuccess(true);
    } catch (error) {
      setSubmitError(error?.data?.detail || error?.error || 'Could not schedule this post.');
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="03 / Content creation · Async generation"
        title={gen.status === 'generated' ? 'Your generated post' : 'AI generation'}
        subtitle={gen.status === 'generated' ? 'Review the AI response below, then edit it or return to your posts.' : 'Watch the generation status here. Your original inputs are preserved.'}
      />

      {isFailed && (
        <div className="mb-4">
          <Alert tone="danger" title="Generation failed">
            {gen.error || 'Something went wrong.'}
          </Alert>
        </div>
      )}

      {generatedCaptionError && (
        <div className="mb-4">
          <Alert tone="danger" title="Generated caption needs attention">
            {generatedCaptionError} You can also edit it to meet the required range before saving or publishing.
          </Alert>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Generation activity" subtitle={`Task ${taskId}`}>
            <ul className="space-y-3">
              {stages.map((s, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-slate-800">
                      {s.label}
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        s.state === 'running'
                          ? 'text-purple-600'
                          : s.state === 'done'
                          ? 'text-emerald-600'
                          : s.state === 'failed'
                          ? 'text-red-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {s.state}
                    </span>
                  </div>
                  {s.state === 'running' && (
                    <div className="mt-2">
                      <Progress value={40} />
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => navigate(PATHS.posts, { state: { filter: 'draft' } })}
              >
                Back to Drafts
              </Button>
              {!isFailed && (
                <Button
                  variant="ghost"
                  onClick={() => window.location.reload()}
                >
                  Refresh status
                </Button>
              )}
              {isFailed && (
                <Button onClick={() => navigate(PATHS.createPost)}>
                  Try again
                </Button>
              )}
            </div>

            <div className="mt-3 text-xs text-slate-500">
              Current Celery status: <strong>{localStatus}</strong> ·
              Polling every 3s
            </div>
          </Card>
        </div>

        <Card title="Preserved request">
          <div className="text-sm font-medium text-slate-700">
            {gen.request?.title || '—'}
          </div>
          <ul className="mt-3 space-y-1 text-xs text-slate-500">
            <li>
              <strong>Platform:</strong>{' '}
              {gen.request?.platform || '—'}
            </li>
            <li>
              <strong>Image:</strong>{' '}
              {gen.request?.generateImage ? 'Yes' : 'No'}
            </li>
            <li>
              <strong>Direction:</strong>{' '}
              {gen.request?.direction || '—'}
            </li>
            <li>
              <strong>Task ID:</strong> {taskId}
            </li>
          </ul>
        </Card>
      </div>

      {gen.status === 'generated' && (
        <Card title="AI response" subtitle={hasOutput ? 'Generated content returned by the AI' : 'Generation finished. The server did not include a caption in its response.'} className="mt-4">
          <div className="space-y-4">
            {scheduledAt ? (
              <Alert tone={submitSuccess ? 'success' : 'info'} title={submitSuccess ? 'Schedule submitted' : 'Review your scheduled post'}>
                {submitSuccess
                  ? `The post was submitted with its selected schedule for ${fmtLocal(scheduledAt)}.`
                  : `The post is still a draft until you confirm its schedule for ${fmtLocal(scheduledAt)}.`}
              </Alert>
            ) : (
              <Alert tone="success" title="Saved to Drafts">
                This post will stay in Drafts unless you explicitly publish it.
              </Alert>
            )}
            {responsePosts.map((post, index) => {
              if (!post) return null;
              const caption = index === 0 && generatedCaption !== null
                ? generatedCaption
                : typeof post === 'string'
                  ? post
                  : post.caption || post.content_text || post.content || post.text || post.generated_text || post.generated_content || post.post_content;
              const imageUrl = getImageUrl(post);
              return (
                <article key={post.id || post.post_id || index} className="rounded-lg border border-slate-200 p-4">
                  {post.title && <h3 className="mb-2 font-semibold text-slate-900">{post.title}</h3>}
                  {caption && <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{caption}</p>}
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="AI generated post visual"
                      className="mt-3 max-h-96 w-full rounded-lg border border-slate-200 bg-slate-50 object-contain"
                      onError={(event) => {
                        event.currentTarget.hidden = true;
                        event.currentTarget.nextElementSibling.hidden = false;
                      }}
                    />
                  )}
                  {imageUrl && <p hidden className="mt-3 text-sm text-rose-700">The image URL was returned, but the browser could not load it: {imageUrl}</p>}
                  {post.platform && <div className="mt-3 text-xs capitalize text-slate-500">{post.platform}</div>}
                </article>
              );
            })}
            {!hasOutput && (
              <p className="text-sm text-slate-600">
                The generation completed, but no recognized caption or image field was found. You can inspect the full server response below.
              </p>
            )}
            {submitSuccess && <Alert tone="success" title="Schedule request submitted">The server accepted the post with its selected publication time.</Alert>}
            {submitError && <Alert tone="danger" title="Could not schedule post">{submitError}</Alert>}
            <div className="flex gap-2">
              {!generatedCaptionError && postId && gen.request?.publishMode === 'later' && scheduledAt && !submitSuccess && (
                <Button onClick={() => setConfirmSchedule(true)}>Schedule post</Button>
              )}
              {!generatedCaptionError && postId && gen.request?.publishMode !== 'later' && <Button onClick={() => navigate(`/publish/${postId}/confirm`, { state: { returnToDrafts: true } })}>Publish now</Button>}
              {postId && <Button onClick={() => navigate(`/posts/${postId}/edit`, {
                state: { generatedCaption: generatedCaption ?? undefined, aiGenerated: true },
              })}>Edit generated post</Button>}
              {generatedCaptionError && <Button variant="ghost" onClick={() => navigate(PATHS.createPost)}>Retry generation</Button>}
              <Button variant="ghost" onClick={() => navigate(PATHS.posts, { state: { filter: 'draft' } })}>Back to Drafts</Button>
            </div>
            {scheduledAt && gen.request?.publishMode === 'later' && <p className="text-xs text-slate-500">Selected time ({gen.request.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'device timezone'}): {fmtLocal(scheduledAt)}</p>}
          </div>
        </Card>
      )}
      <Modal
        open={confirmSchedule}
        onClose={() => !isSubmitting && setConfirmSchedule(false)}
        title="Confirm this schedule?"
        footer={(
          <>
            <Button variant="ghost" disabled={isSubmitting} onClick={() => setConfirmSchedule(false)}>Cancel</Button>
            <Button disabled={isSubmitting} onClick={handleScheduleSubmit}>{isSubmitting ? 'Scheduling…' : 'Confirm schedule'}</Button>
          </>
        )}
      >
        <p className="text-sm text-slate-600">Confirm to submit this post with the selected publication time: {scheduledAt ? fmtLocal(scheduledAt) : 'the selected time'}. Cancel leaves it as a draft.</p>
      </Modal>
    </>
  );
}
