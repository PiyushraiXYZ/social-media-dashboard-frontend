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
import {
  Globe2,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Sparkles,
} from 'lucide-react';

const STAGE_LABELS = [
  { key: 'content', label: 'Writing your post' },
  { key: 'image', label: 'Creating your image' },
  { key: 'branding', label: 'Applying your brand style' },
];

function progressLabel(state) {
  const labels = {
    done: 'Complete',
    running: 'In progress',
    queued: 'Up next',
    failed: 'Needs attention',
  };
  return labels[state] || 'Up next';
}

function platformLabel(platform) {
  const labels = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram' };
  return labels[String(platform || '').toLowerCase()] || String(platform || '');
}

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

function getGenerationErrorMessage(error) {
  const detail = error?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => typeof item === 'string' ? item : item?.msg || item?.message || JSON.stringify(item)).join(' | ');
  }
  if (typeof detail === 'string') return detail;
  return error?.error || error?.message || 'Could not check generation status.';
}

export function GenerationStatusPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const gen = useSelector((s) => s.posts.generation);
  const activeBrand = useSelector((s) => s.brands?.activeBrand || null);

  const [fetchStatus] = useLazyGetGenerateStatusQuery();
  const pollRef = useRef(null);
  const attemptsRef = useRef(0);
  const returnedTaskRef = useRef(null);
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
  const editorPostId = postId || gen.request?.existingPostId;
  const scheduledAt = gen.request?.publishMode === 'later' ? gen.request?.scheduledAt : null;
  const {
    data: savedPostResponse,
    isLoading: isLoadingSavedPost,
    isFetching: isRefreshingSavedPost,
  } = useGetPostQuery(editorPostId, {
    skip: gen.status !== 'generated' || !editorPostId,
    refetchOnMountOrArgChange: true,
  });

  useEffect(() => {
    if (!taskId) return;

    const poll = async () => {
      try {
        const res = await fetchStatus(taskId).unwrap();
        console.log('[poll]', res);

        const taskStatus = String(res.status || res.state || 'PENDING').toUpperCase();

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
        clearInterval(pollRef.current);
        dispatch(setGeneration({
          status: 'failed',
          taskId,
          error: getGenerationErrorMessage(err),
        }));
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
  useEffect(() => {
    if (gen.status !== 'generated' || !gen.request?.returnToEditor || !editorPostId || returnedTaskRef.current === taskId) return;
    if (gen.request?.existingPostId && (isLoadingSavedPost || isRefreshingSavedPost)) return;
    returnedTaskRef.current = taskId;
    navigate(`/posts/${editorPostId}/edit`, {
      replace: true,
      state: {
        generatedCaption: typeof result.caption === 'string' ? result.caption : getGeneratedCaption(result) ?? undefined,
        generatedImageUrl: getImageUrl(result) || undefined,
        aiGenerated: true,
        regenerationComplete: true,
        taskId,
      },
    });
  }, [gen.status, gen.request?.returnToEditor, gen.request?.existingPostId, editorPostId, taskId, navigate, result, savedPost, isLoadingSavedPost, isRefreshingSavedPost]);
  useEffect(() => {
    const title = gen.request?.originalTitle || gen.request?.title;
    if (postId && title?.trim()) {
      localStorage.setItem(`post-generation-title:${postId}`, title.trim());
    }
    if (postId && gen.status === 'generated') {
      localStorage.setItem(`post-creation-source:${postId}`, 'ai');
    }
  }, [postId, gen.status, gen.request?.originalTitle, gen.request?.title]);
  useEffect(() => {
    if (gen.status !== 'generated' || !gen.request?.existingPostId) return;
    try {
      localStorage.removeItem(`post-regeneration-feedback:${gen.request.existingPostId}`);
    } catch {
      // Feedback persistence is optional; the regenerated post remains available.
    }
  }, [gen.status, gen.request?.existingPostId]);
  const responsePosts = generatedPosts.map((post, index) =>
    index === 0 && savedPost && typeof savedPost === 'object'
      ? {
          ...post,
          ...savedPost,
          ...(typeof result.image_url === 'string' ? { image_url: result.image_url, generated_image_url: result.image_url } : {}),
        }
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
        eyebrow="03 / Content creation"
        title={gen.status === 'generated' ? 'Your post is ready' : isFailed ? 'We couldn’t finish your post' : 'We’re creating your post'}
        subtitle={gen.status === 'generated' ? 'Review your draft, then edit or publish when you’re ready.' : isFailed ? 'Please try again. Your original choices are still available.' : 'We’re preparing your content now. This page will update as each step finishes.'}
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
          <Card title="Creation progress" subtitle="We’ll keep you updated while we prepare your post.">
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
                      {progressLabel(s.state)}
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
                Back to drafts
              </Button>
              {!isFailed && (
                <Button
                  variant="ghost"
                  onClick={() => window.location.reload()}
                >
                  Check progress
                </Button>
              )}
              {isFailed && (
                <Button onClick={() => navigate(PATHS.createPost)}>
                  Try again
                </Button>
              )}
            </div>

            {!isFailed && gen.status !== 'generated' && <p className="mt-3 text-xs text-slate-500">Progress updates automatically. You can leave this page open while we work.</p>}
          </Card>
        </div>

        <Card title="Your post settings" subtitle="The choices you made for this post.">
          <div className="text-base font-semibold text-slate-900">
            {gen.request?.title || 'Untitled post'}
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Posting to</dt>
              <dd className="mt-1 text-slate-700">
                {Array.isArray(gen.request?.platforms) && gen.request.platforms.length
                  ? gen.request.platforms.map(platformLabel).join(', ')
                  : platformLabel(gen.request?.platform) || 'No platform selected'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Image</dt>
              <dd className="mt-1 text-slate-700">{gen.request?.generateImage ? 'Include an AI-created image' : 'Text only'}</dd>
            </div>
            {gen.request?.direction && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Creative guidance</dt>
                <dd className="mt-1 whitespace-pre-wrap text-slate-700">{gen.request.direction}</dd>
              </div>
            )}
          </dl>
        </Card>
      </div>

      {gen.status === 'generated' && (
        <Card title="Draft preview" subtitle={hasOutput ? 'Review the content created for your post.' : 'No caption was created this time. You can try again or return to your drafts.'} className="mt-4">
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
                <article key={post.id || post.post_id || index} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-sm font-bold text-white shadow-sm">
                        {activeBrand?.name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                          {activeBrand?.name || post.title || 'Your brand'}
                          <span className="grid h-4 w-4 place-items-center rounded-full bg-brand-600 text-[9px] text-white">✓</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          Just now <span aria-hidden="true">·</span> <Globe2 size={12} />
                        </div>
                      </div>
                    </div>
                    <MoreHorizontal size={20} className="text-slate-400" />
                  </div>

                  {caption && (
                    <div className="bg-white px-4 pb-3 pt-4">
                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{caption}</p>
                    </div>
                  )}

                  {imageUrl ? (
                    <div className="relative border-y border-slate-200 bg-slate-100">
                      <img
                        src={imageUrl}
                        alt="AI generated post visual"
                        className="max-h-[520px] w-full object-contain"
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                          event.currentTarget.nextElementSibling.hidden = false;
                        }}
                      />
                      <p hidden className="px-4 py-10 text-center text-sm text-rose-700">
                        The image URL was returned, but the browser could not load it: {imageUrl}
                      </p>
                    </div>
                  ) : (
                    <div className="grid min-h-48 place-items-center border-y border-slate-200 bg-gradient-to-br from-slate-100 via-white to-brand-50 px-6 text-center">
                      <div className="max-w-sm">
                        <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200">
                          <Sparkles size={20} />
                        </div>
                        <p className="text-sm font-medium text-slate-700">Caption-only post</p>
                        <p className="mt-1 text-xs text-slate-500">No generated image was included.</p>
                      </div>
                    </div>
                  )}

                  <div className="bg-white">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600">
                          <Heart size={11} fill="currentColor" className="text-white" />
                        </span>
                        Ready to engage
                      </span>
                      <span>Social preview</span>
                    </div>
                    <div className="grid grid-cols-4 px-2 py-1 text-slate-500">
                      <span className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium hover:bg-slate-50">
                        <Heart size={17} /> Like
                      </span>
                      <span className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium hover:bg-slate-50">
                        <MessageCircle size={17} /> Comment
                      </span>
                      <span className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium hover:bg-slate-50">
                        <Repeat2 size={17} /> Repost
                      </span>
                      <span className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium hover:bg-slate-50">
                        <Send size={17} /> Share
                      </span>
                    </div>
                  </div>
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
                state: { generatedCaption: generatedCaption ?? undefined, generatedImageUrl: getImageUrl(result) || undefined, aiGenerated: true, taskId: gen.taskId || taskId },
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
