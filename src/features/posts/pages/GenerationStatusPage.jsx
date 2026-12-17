
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Progress } from '../../../components/ui/Progress/Progress.jsx';

import {
  useLazyGetGenerateStatusQuery,
  useGetPostQuery,
  useSubmitPostForApprovalMutation,
} from '../api.js';

import { setGeneration } from '../postsSlice.js';
import { PATHS } from '../../../routes/routePaths.js';
import { apiClient } from '../../../lib/apiClient.js';
import { fmtLocal } from '../../../utils/date.js';

import {
  getGeneratedCaption,
  getGeneratedCaptionLengthError,
} from '../captionUtils.js';

import {
  Globe2,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Sparkles,
  Check,
  Clock3,
  AlertCircle,
  RefreshCw,
  Image as ImageIcon,
  CalendarClock,
  ArrowUpRight,
  FileText,
  Zap,
  Settings2,
} from 'lucide-react';

const STAGE_LABELS = [
  {
    key: 'content',
    label: 'Writing your post',
    description: 'Creating engaging social media content.',
  },
  {
    key: 'image',
    label: 'Creating your image',
    description: 'Generating your visual with AI.',
  },
  {
    key: 'branding',
    label: 'Applying your brand style',
    description: 'Preparing your branded content.',
  },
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
  const labels = {
    linkedin: 'LinkedIn',
    facebook: 'Facebook',
    instagram: 'Instagram',
  };

  return labels[String(platform || '').toLowerCase()] || String(platform || '');
}

const IMAGE_FIELDS = [
  'generated_image_url',
  'image_url',
  'media_url',
  'image',
  'media',
];

function getImageUrl(post) {
  for (const field of IMAGE_FIELDS) {
    const value = post?.[field];

    const url =
      typeof value === 'string'
        ? value
        : value?.url || value?.secure_url;

    if (
      typeof url === 'string' &&
      url.trim() &&
      !['null', 'undefined'].includes(url.trim())
    ) {
      return url.trim();
    }
  }

  return null;
}

function getGenerationErrorMessage(error) {
  const detail = error?.data?.detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        typeof item === 'string'
          ? item
          : item?.msg || item?.message || JSON.stringify(item)
      )
      .join(' | ');
  }

  if (typeof detail === 'string') return detail;

  return error?.error || error?.message || 'Could not check generation status.';
}

const panelClass =
  'rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-100/30';

const softButtonClass =
  'transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0';

export function GenerationStatusPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const gen = useSelector((s) => s.posts.generation);
  const currentUser = useSelector((s) => s.auth?.user);

  const activeBrand = useSelector(
    (s) => s.brands?.activeBrand || null
  );

  const [fetchStatus] = useLazyGetGenerateStatusQuery();

  const pollRef = useRef(null);
  const attemptsRef = useRef(0);
  const returnedTaskRef = useRef(null);

  const [confirmSchedule, setConfirmSchedule] = useState(false);
  const [showPostSettings, setShowPostSettings] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [
    submitForApproval,
    { isLoading: isSubmitting },
  ] = useSubmitPostForApprovalMutation();

  const result = gen.result || {};

  const generatedCaption =
    gen.status === 'generated'
      ? getGeneratedCaption(result)
      : null;

  const generatedCaptionError =
    gen.status === 'generated'
      ? getGeneratedCaptionLengthError(generatedCaption)
      : '';

  const generatedPosts = Array.isArray(result.posts)
    ? result.posts
    : [result.post || result.data?.post || result.data || result];

  const postId =
    result.post_id ||
    result.data?.post_id ||
    generatedPosts[0]?.post_id ||
    generatedPosts[0]?.id ||
    result.id;

  const editorPostId = postId || gen.request?.existingPostId;

  const scheduledAt =
    gen.request?.publishMode === 'later'
      ? gen.request?.scheduledAt
      : null;

  const {
    data: savedPostResponse,
    isLoading: isLoadingSavedPost,
    isFetching: isRefreshingSavedPost,
  } = useGetPostQuery(editorPostId, {
    skip: gen.status !== 'generated' || !editorPostId,
    refetchOnMountOrArgChange: true,
  });

  // ==========================================
  // GENERATION STATUS POLLING
  // ==========================================

  useEffect(() => {
    if (!taskId) return;

    const poll = async () => {
      try {
        const res = await fetchStatus(taskId).unwrap();

        console.log('[poll]', res);

        const taskStatus = String(
          res.status || res.state || 'PENDING'
        ).toUpperCase();

        if (['SUCCESS', 'COMPLETED', 'DONE'].includes(taskStatus)) {
          clearInterval(pollRef.current);

          const result = res.result || {};

          dispatch(apiClient.util.invalidateTags(['Post']));

          dispatch(
            setGeneration({
              status: 'generated',
              taskId,
              result,
              stages: STAGE_LABELS.map((stage) => ({
                ...stage,
                state: 'done',
              })),
            })
          );
        } else if (
          ['FAILURE', 'FAILED', 'ERROR'].includes(taskStatus)
        ) {
          clearInterval(pollRef.current);

          dispatch(
            setGeneration({
              status: 'failed',
              taskId,
              error: res.error || 'Generation failed.',
              stages: STAGE_LABELS.map((stage) => ({
                ...stage,
                state: stage.key === 'content' ? 'failed' : 'queued',
              })),
            })
          );
        } else {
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

        dispatch(
          setGeneration({
            status: 'failed',
            taskId,
            error: getGenerationErrorMessage(err),
          })
        );
      }
    };

    attemptsRef.current = 0;

    poll();

    pollRef.current = setInterval(poll, 3000);

    return () => clearInterval(pollRef.current);
  }, [taskId, fetchStatus, dispatch]);

  const stages = gen.stages?.length
    ? gen.stages
    : STAGE_LABELS.map((stage) => ({
        ...stage,
        state: 'queued',
      }));

  const isFailed = gen.status === 'failed';
  const isGenerated = gen.status === 'generated';
  const isProcessing = !isGenerated && !isFailed;

  const savedPost =
    savedPostResponse?.post ||
    savedPostResponse?.data ||
    savedPostResponse;
  const savedPostStatus = String(savedPost?.status || '').toLowerCase();
  const isPostPublished = ['posted', 'published', 'publication_success'].includes(savedPostStatus);
  const postCreatorRole = String(
    savedPost?.creator_role || savedPost?.creator?.role || savedPost?.created_by?.role || ''
  ).toLowerCase();
  const postOwnerId = savedPost?.user_id ?? savedPost?.owner_id ?? savedPost?.author_id;
  const isAdminCreator = postCreatorRole
    ? postCreatorRole === 'admin'
    : String(gen.request?.creatorRole || '').toLowerCase() === 'admin'
      || (String(currentUser?.role || '').toLowerCase() === 'admin'
        && postOwnerId != null
        && String(postOwnerId) === String(currentUser?.id));

  // ==========================================
  // RETURN TO EDITOR
  // ==========================================

  useEffect(() => {
    if (
      gen.status !== 'generated' ||
      !gen.request?.returnToEditor ||
      !editorPostId ||
      returnedTaskRef.current === taskId
    ) {
      return;
    }

    if (
      gen.request?.existingPostId &&
      (isLoadingSavedPost || isRefreshingSavedPost)
    ) {
      return;
    }

    returnedTaskRef.current = taskId;

    navigate(`/posts/${editorPostId}/edit`, {
      replace: true,
      state: {
        generatedCaption:
          typeof result.caption === 'string'
            ? result.caption
            : getGeneratedCaption(result) ?? undefined,
        generatedImageUrl: getImageUrl(result) || undefined,
        aiGenerated: true,
        regenerationComplete: true,
        taskId,
      },
    });
  }, [
    gen.status,
    gen.request?.returnToEditor,
    gen.request?.existingPostId,
    editorPostId,
    taskId,
    navigate,
    result,
    savedPost,
    isLoadingSavedPost,
    isRefreshingSavedPost,
  ]);

  // ==========================================
  // SAVE TITLE AND SOURCE
  // ==========================================

  useEffect(() => {
    const title = gen.request?.originalTitle || gen.request?.title;

    if (postId && title?.trim()) {
      localStorage.setItem(
        `post-generation-title:${postId}`,
        title.trim()
      );
    }

    if (postId && gen.status === 'generated') {
      localStorage.setItem(
        `post-creation-source:${postId}`,
        'ai'
      );
    }
  }, [
    postId,
    gen.status,
    gen.request?.originalTitle,
    gen.request?.title,
  ]);

  useEffect(() => {
    if (
      gen.status !== 'generated' ||
      !gen.request?.existingPostId
    ) {
      return;
    }

    try {
      localStorage.removeItem(
        `post-regeneration-feedback:${gen.request.existingPostId}`
      );
    } catch {
      // Optional feedback persistence.
    }
  }, [gen.status, gen.request?.existingPostId]);

  // ==========================================
  // RESPONSE POSTS
  // ==========================================

  const responsePosts = generatedPosts
    .map((post, index) =>
      index === 0 && savedPost && typeof savedPost === 'object'
        ? {
            ...post,
            ...savedPost,
            ...(typeof result.image_url === 'string'
              ? {
                  image_url: result.image_url,
                  generated_image_url: result.image_url,
                }
              : {}),
          }
        : post
    )
    .map((post) => {
      if (
        !gen.request?.captionOnly ||
        !post ||
        typeof post !== 'object' ||
        !gen.request.preservedImageUrl
      ) {
        return post;
      }

      return {
        ...post,
        media_url: post.media_url || gen.request.preservedImageUrl,
      };
    });

  const hasOutput =
    gen.status === 'generated' &&
    (
      Boolean(generatedCaption) ||
      responsePosts.some((post) =>
        post && (
          post.caption ||
          post.content_text ||
          post.content ||
          post.text ||
          post.generated_text ||
          post.generated_content ||
          getImageUrl(post)
        )
      )
    );

  // ==========================================
  // SCHEDULE SUBMIT
  // ==========================================

  const handleScheduleSubmit = async () => {
    if (!postId || !scheduledAt) return;

    setSubmitError('');

    try {
      await submitForApproval({
        id: postId,
        scheduled_at: scheduledAt,
        timezone:
          gen.request?.timezone ||
          Intl.DateTimeFormat().resolvedOptions().timeZone ||
          'UTC',
      }).unwrap();

      setConfirmSchedule(false);
      setSubmitSuccess(true);
    } catch (error) {
      setSubmitError(
        error?.data?.detail ||
        error?.error ||
        'Could not schedule this post.'
      );
    }
  };

  const completedStages = stages.filter(
    (stage) => stage.state === 'done'
  ).length;

  const progressPercent = isGenerated
    ? 100
    : Math.round((completedStages / stages.length) * 100);

  // ==========================================
  // SMALL STAGE ICON
  // ==========================================

  const StageIcon = ({ state }) => {
    if (state === 'done') {
      return <Check size={16} strokeWidth={2.5} />;
    }

    if (state === 'running') {
      return <RefreshCw size={15} className="animate-spin" />;
    }

    if (state === 'failed') {
      return <AlertCircle size={16} />;
    }

    return <Clock3 size={15} />;
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <>
      <PageHeader
        eyebrow="03 / Content creation"
        title={
          isGenerated
            ? 'Your post is ready'
            : isFailed
              ? 'We couldn’t finish your post'
              : 'We’re creating your post'
        }
        subtitle={
          isGenerated
            ? 'Review your draft, then edit or publish when you’re ready.'
            : isFailed
              ? 'Please try again. Your original choices are still available.'
              : 'Your AI content is being prepared. Track each step below.'
        }
        actions={(
          <button
            type="button"
            onClick={() => setShowPostSettings(true)}
            aria-label="Show post settings"
            title="Post settings"
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <Settings2 size={18} />
          </button>
        )}
      />

      {/* ALERTS */}

      {isFailed && (
        <div className="mb-4 animate-in fade-in duration-300">
          <Alert tone="danger" title="Generation failed">
            {gen.error || 'Something went wrong.'}
          </Alert>
        </div>
      )}

      {generatedCaptionError && (
        <div className="mb-4">
          <Alert tone="danger" title="Generated caption needs attention">
            {generatedCaptionError} You can edit it to meet the required range before saving or publishing.
          </Alert>
        </div>
      )}

      {/* MAIN LAYOUT */}

      <div
        className={`grid items-start gap-4 ${
          isGenerated ? 'grid-cols-1' : 'xl:grid-cols-3'
        }`}
      >
        {/* LEFT CONTENT */}

        <div
          className={`min-w-0 space-y-4 ${
            isGenerated ? 'col-span-1 w-full' : 'xl:col-span-2'
          }`}
        >
          {/* GENERATION PROGRESS */}

          <Card
            title="Creation progress"
            subtitle="Track the steps involved in preparing your post."
            className={panelClass}
          >
            <div className="space-y-4">

              {/* PROGRESS OVERVIEW */}

              <div className="rounded-xl border border-indigo-100/80 bg-gradient-to-r from-indigo-50/70 via-white to-violet-50/60 p-4 transition-all duration-300 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-100/40 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        isFailed
                          ? 'bg-red-100 text-red-600'
                          : isGenerated
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-indigo-100 text-indigo-600'
                      }`}
                    >
                      {isFailed ? (
                        <AlertCircle size={19} />
                      ) : isGenerated ? (
                        <Check size={19} />
                      ) : (
                        <Sparkles size={19} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {isFailed
                          ? 'Generation interrupted'
                          : isGenerated
                            ? 'Content successfully generated'
                            : 'AI is working on your content'}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {isFailed
                          ? 'Review the error and try again.'
                          : isGenerated
                            ? 'All generation stages are complete.'
                            : 'This process updates automatically.'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      isFailed
                        ? 'bg-red-100 text-red-700'
                        : isGenerated
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {isFailed
                      ? 'Failed'
                      : isGenerated
                        ? 'Completed'
                        : 'Processing'}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex justify-between text-xs font-medium">
                    <span className="text-slate-600">Overall progress</span>
                    <span className="tabular-nums font-semibold text-indigo-700">
                      {progressPercent}%
                    </span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-indigo-100">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${
                        isFailed
                          ? 'bg-red-500'
                          : 'bg-gradient-to-r from-indigo-500 to-violet-500'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* HORIZONTAL STAGE WORKFLOW */}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stages.map((stage, index) => (
                  <div
                    key={stage.key || index}
                    className={`group min-w-0 rounded-xl border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
                      stage.state === 'done'
                        ? 'border-emerald-100 bg-emerald-50/40 hover:border-emerald-200 hover:shadow-emerald-100/50'
                        : stage.state === 'running'
                          ? 'border-indigo-200 bg-indigo-50/50 hover:border-indigo-300 hover:shadow-indigo-100/50'
                          : stage.state === 'failed'
                            ? 'border-red-200 bg-red-50/50 hover:border-red-300'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-slate-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-105 ${
                            stage.state === 'done'
                              ? 'bg-emerald-100 text-emerald-600'
                              : stage.state === 'running'
                                ? 'bg-indigo-100 text-indigo-600'
                                : stage.state === 'failed'
                                  ? 'bg-red-100 text-red-600'
                                  : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          <StageIcon state={stage.state} />
                        </div>

                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Step {index + 1}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                          stage.state === 'done'
                            ? 'bg-emerald-100 text-emerald-700'
                            : stage.state === 'running'
                              ? 'bg-indigo-100 text-indigo-700'
                              : stage.state === 'failed'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {progressLabel(stage.state)}
                      </span>
                    </div>

                    <div className="mt-3">
                      <p className="text-sm font-bold leading-5 text-slate-800">
                        {stage.label}
                      </p>

                      <p className="mt-1.5 text-xs leading-5 text-slate-500">
                        {stage.description ||
                          STAGE_LABELS.find(
                            (item) => item.key === stage.key
                          )?.description ||
                          'Preparing this stage.'}
                      </p>
                    </div>

                    {stage.state === 'running' && (
                      <div className="mt-3">
                        <Progress value={40} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* PROGRESS ACTIONS */}

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <Button
                  variant="ghost"
                  onClick={() =>
                    navigate(PATHS.posts, {
                      state: { filter: 'draft' },
                    })
                  }
                >
                  <FileText size={15} className="mr-2" />
                  Back to drafts
                </Button>

                {!isFailed && (
                  <Button
                    variant="ghost"
                    onClick={() => window.location.reload()}
                  >
                    <RefreshCw size={15} className="mr-2" />
                    Check progress
                  </Button>
                )}

                {isFailed && (
                  <Button
                    onClick={() => navigate(PATHS.createPost)}
                  >
                    <RefreshCw size={15} className="mr-2" />
                    Try again
                  </Button>
                )}
              </div>

              {isProcessing && (
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
                  Progress updates automatically. You can leave this page open.
                </p>
              )}
            </div>
          </Card>

          {/* GENERATED POST PREVIEW */}

          {isGenerated && (
            <Card
              title="Draft preview"
              subtitle={
                hasOutput
                  ? 'Review your AI-generated content before publishing.'
                  : 'Generation completed, but no caption was created.'
              }
              className={panelClass}
            >
              <div className="space-y-4">

                {/* SCHEDULE STATUS */}

                {scheduledAt ? (
                  <div
                    className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all duration-200 hover:shadow-sm ${
                      submitSuccess
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-indigo-100 bg-indigo-50/60'
                    }`}
                  >
                    <CalendarClock
                      size={19}
                      className={`mt-0.5 shrink-0 ${
                        submitSuccess
                          ? 'text-emerald-600'
                          : 'text-indigo-600'
                      }`}
                    />

                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {submitSuccess
                          ? isAdminCreator ? 'Scheduled and approved' : 'Awaiting admin approval'
                          : 'Review your scheduled post'}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {submitSuccess
                          ? isAdminCreator
                            ? `Your post is approved and will publish ${fmtLocal(scheduledAt)}.`
                            : `The post was submitted for admin approval. If approved, it will publish ${fmtLocal(scheduledAt)}.`
                          : `The post is still a draft until you confirm its schedule for ${fmtLocal(scheduledAt)}.`}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5 transition-all duration-200 hover:border-emerald-200 hover:shadow-sm">
                    <Check className="shrink-0 text-emerald-600" size={19} />

                    <div>
                      <p className="text-sm font-semibold text-emerald-800">
                        Saved to Drafts
                      </p>

                      <p className="mt-0.5 text-xs text-emerald-700">
                        This post will stay in Drafts unless you explicitly publish it.
                      </p>
                    </div>
                  </div>
                )}

                {/* SOCIAL PREVIEWS */}

                {responsePosts.map((post, index) => {
                  if (!post) return null;

                  const caption =
                    index === 0 && generatedCaption !== null
                      ? generatedCaption
                      : typeof post === 'string'
                        ? post
                        : post.caption ||
                          post.content_text ||
                          post.content ||
                          post.text ||
                          post.generated_text ||
                          post.generated_content ||
                          post.post_content;

                  const imageUrl = getImageUrl(post);

                  return (
                    <article
                      key={post.id || post.post_id || index}
                      className="group mx-auto w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/30"
                    >
                      {/* SOCIAL HEADER */}

                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 via-brand-500 to-violet-600 text-sm font-bold text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
                            {activeBrand?.name?.trim()?.charAt(0)?.toUpperCase() || 'S'}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {activeBrand?.name || post.title || 'Your brand'}
                              </p>

                              <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
                                ✓
                              </span>
                            </div>

                            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                              <span>Just now</span>
                              <span>·</span>
                              <Globe2 size={12} />
                              <span>Public</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-label="Post options"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <MoreHorizontal size={19} />
                        </button>
                      </div>

                      {/* CAPTION */}

                      {caption && (
                        <div className="bg-white px-4 pb-4 pt-4 sm:px-5">
                          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                            {caption}
                          </p>
                        </div>
                      )}

                      {/* GENERATED IMAGE */}

                      {imageUrl ? (
                        <div className="relative overflow-hidden border-y border-slate-100 bg-slate-50">
                          <img
                            src={imageUrl}
                            alt="AI generated post visual"
                            className="max-h-[520px] w-full object-contain transition-transform duration-500 group-hover:scale-[1.01]"
                            onError={(event) => {
                              event.currentTarget.hidden = true;
                              event.currentTarget.nextElementSibling.hidden = false;
                            }}
                          />

                          <p
                            hidden
                            className="px-4 py-10 text-center text-sm text-rose-700"
                          >
                            The image URL was returned, but the browser could not load it: {imageUrl}
                          </p>
                        </div>
                      ) : (
                        <div className="grid min-h-44 place-items-center border-y border-slate-100 bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 px-6 text-center">
                          <div className="max-w-sm">
                            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:shadow-md">
                              <ImageIcon size={21} />
                            </div>

                            <p className="text-sm font-semibold text-slate-800">
                              Caption-only post
                            </p>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              No generated image was included with this post.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* SOCIAL ENGAGEMENT */}

                      <div className="bg-white">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-5">
                          <span className="flex items-center gap-2">
                            <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-600">
                              <Heart
                                size={12}
                                fill="currentColor"
                                className="text-white"
                              />
                            </span>
                            Ready to engage
                          </span>

                          <span className="font-medium text-slate-400">
                            Social preview
                          </span>
                        </div>

                        <div className="grid grid-cols-4 gap-1 p-2">
                          {[
                            { icon: Heart, label: 'Like' },
                            { icon: MessageCircle, label: 'Comment' },
                            { icon: Repeat2, label: 'Repost' },
                            { icon: Send, label: 'Share' },
                          ].map(({ icon: Icon, label }) => (
                            <button
                              key={label}
                              type="button"
                              className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold text-slate-500 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-600 active:scale-95"
                            >
                              <Icon size={15} />
                              <span className="hidden sm:inline">{label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {!hasOutput && (
                  <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
                    Generation completed, but no recognized caption or image field was found. You can inspect the server response below.
                  </div>
                )}

                {submitError && (
                  <Alert tone="danger" title="Could not schedule post">
                    {submitError}
                  </Alert>
                )}

                {/* MAIN ACTIONS */}

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {!generatedCaptionError &&
                    postId &&
                    gen.request?.publishMode === 'later' &&
                    scheduledAt &&
                    !submitSuccess &&
                    !isPostPublished && (
                      <Button
                        onClick={() => setConfirmSchedule(true)}
                      >
                        <CalendarClock size={15} className="mr-2" />
                        {isAdminCreator ? 'Schedule post' : 'Submit for admin approval'}
                      </Button>
                    )}

                  {!generatedCaptionError &&
                    postId &&
                    gen.request?.publishMode !== 'later' &&
                    !isPostPublished && (
                      <Button
                        onClick={() =>
                          navigate(`/publish/${postId}/confirm`, {
                            state: { returnToDrafts: true },
                          })
                        }
                      >
                        <Zap size={15} className="mr-2" />
                        Publish now
                      </Button>
                    )}

                  {postId && (
                    <Button
                      onClick={() =>
                        navigate(`/posts/${postId}/edit`, {
                          state: {
                            generatedCaption: generatedCaption ?? undefined,
                            generatedImageUrl: getImageUrl(result) || undefined,
                            aiGenerated: true,
                            taskId: gen.taskId || taskId,
                          },
                        })
                      }
                    >
                      <ArrowUpRight size={15} className="mr-2" />
                      Edit generated post
                    </Button>
                  )}

                  {generatedCaptionError && (
                    <Button
                      variant="ghost"
                      onClick={() => navigate(PATHS.createPost)}
                    >
                      Retry generation
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    onClick={() =>
                      navigate(PATHS.posts, {
                        state: { filter: 'draft' },
                      })
                    }
                  >
                    Back to drafts
                  </Button>
                </div>

                {scheduledAt && gen.request?.publishMode === 'later' && (
                  <p className="text-xs text-slate-500">
                    Selected time ({gen.request.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'device timezone'}): {fmtLocal(scheduledAt)}
                  </p>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN / SETTINGS */}

        <div
          className={`min-w-0 ${
            isGenerated ? 'w-full' : ''
          }`}
        >
          <div
            className={
              isGenerated
                ? 'grid grid-cols-1 items-start gap-4 lg:grid-cols-2'
                : 'space-y-4 xl:sticky xl:top-5'
            }
          >
            {/* SETTINGS SUMMARY, OPENED FROM THE PAGE HEADER */}
            <Modal
              open={showPostSettings}
              onClose={() => setShowPostSettings(false)}
              title="Generation preferences"
            >
              <div className="max-h-[70vh] overflow-y-auto">
                <Card
                  title="Your post settings"
                  subtitle="A quick overview of your generation preferences."
                  className={panelClass}
                >
              {/* TITLE */}

              <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3.5 transition-all duration-300 hover:border-indigo-100 hover:shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <FileText size={13} />
                  Post topic
                </div>

                <p className="break-words text-sm font-bold leading-6 text-slate-900">
                  {gen.request?.title || 'Untitled post'}
                </p>
              </div>

              <div className="mt-4 space-y-3.5">

                {/* PLATFORMS */}

                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Globe2 size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Publishing to
                    </p>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {Array.isArray(gen.request?.platforms) &&
                      gen.request.platforms.length ? (
                        gen.request.platforms.map((platform) => (
                          <span
                            key={platform}
                            className="rounded-lg border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                          >
                            {platformLabel(platform)}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-slate-600">
                          {platformLabel(gen.request?.platform) || 'No platform selected'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100" />

                {/* IMAGE PREFERENCE */}

                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
                    <ImageIcon size={16} />
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Image preference
                    </p>

                    <p className="mt-1.5 text-sm font-medium text-slate-800">
                      {gen.request?.generateImage
                        ? 'Include an AI-created image'
                        : 'Text only'}
                    </p>
                  </div>
                </div>

                {/* CREATIVE DIRECTION */}

                {gen.request?.direction && (
                  <>
                    <div className="border-t border-slate-100" />

                    <div className="flex items-start gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600">
                        <Sparkles size={16} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Creative guidance
                        </p>

                        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                          {gen.request.direction}
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* SCHEDULE */}

                {scheduledAt && (
                  <>
                    <div className="border-t border-slate-100" />

                    <div className="flex items-start gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                        <CalendarClock size={16} />
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Scheduled time
                        </p>

                        <p className="mt-1.5 text-sm font-semibold text-slate-800">
                          {fmtLocal(scheduledAt)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {gen.request.timezone || 'Device timezone'}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
                </Card>
              </div>
            </Modal>

          </div>
        </div>
      </div>

      {/* SCHEDULE CONFIRMATION MODAL */}

      <Modal
        open={confirmSchedule}
        onClose={() => !isSubmitting && setConfirmSchedule(false)}
        title={isAdminCreator ? 'Schedule this post?' : 'Submit for admin approval?'}
        footer={
          <>
            <Button
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => setConfirmSchedule(false)}
            >
              Cancel
            </Button>

            <Button
              loading={isSubmitting}
              disabled={isSubmitting}
              onClick={handleScheduleSubmit}
            >
              {isSubmitting ? (isAdminCreator ? 'Scheduling…' : 'Submitting…') : (isAdminCreator ? 'Schedule post' : 'Submit post')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm">
              <CalendarClock size={18} />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900">
                Selected publication time
              </p>

              <p className="mt-1 text-sm text-indigo-700">
                {scheduledAt
                  ? fmtLocal(scheduledAt)
                  : 'The selected time'}
              </p>
            </div>
          </div>

          <p className="text-sm leading-6 text-slate-600">
            {isAdminCreator
              ? 'This admin-created post will be approved and published at the selected time.'
              : 'An admin will review this post. If approved, it will publish at the selected time.'}
          </p>
        </div>
      </Modal>
    </>
  );
}
