
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Trash2,
  Image as ImageIcon,
  ExternalLink,
  Palette,
  RefreshCw,
  Send,
  CalendarDays,
  Save,
  ArrowLeft,
  Sparkles,
  MessageSquareText,
  CheckCircle2,
  Clock3,
  RotateCcw,
  ChevronRight,
  FileText,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Tabs } from '../../../components/ui/Tabs/Tabs.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';

import {
  useGetPostQuery,
  useGeneratePostMutation,
  useUpdatePostMutation,
} from '../api.js';

import { setGeneration } from '../postsSlice.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';
import { CaptionEditor } from '../components/CaptionEditor.jsx';
import { PublishedTargetLinks } from '../components/PublishedTargetLinks.jsx';

import {
  MAX_CAPTION_LENGTH,
  MIN_AI_CAPTION_LENGTH,
  countCaptionCharacters,
} from '../captionUtils.js';

import { getPostGenerationTitle } from '../generationUtils.js';
import { isPostOwnedByUser } from '../postOwnership.js';

const MAX_REGENERATION_FEEDBACK_LENGTH = 1000;

function getSavedRegenerationFeedback(postId) {
  try {
    return localStorage.getItem(`post-regeneration-feedback:${postId}`) || '';
  } catch {
    return '';
  }
}

function getActionErrorMessage(error, fallback) {
  const detail = error?.data?.detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => {
      if (typeof item === 'string') return item;

      const location = Array.isArray(item?.loc)
        ? item.loc.join('.')
        : '';

      const message = item?.msg || item?.message;

      return [location, message].filter(Boolean).join(': ')
        || JSON.stringify(item);
    }).join(' | ');
  }

  if (typeof detail === 'string' && detail) return detail;

  if (detail && typeof detail === 'object') {
    return detail.message || detail.msg || fallback;
  }

  return error?.error || error?.message || fallback;
}

function getPlatformName(platform) {
  if (platform.toLowerCase() === 'linkedin') return 'LinkedIn';

  return platform.charAt(0).toUpperCase() + platform.slice(1);
}

function getOriginalGenerationTitle(id, currentPost, location) {
  try {
    const savedTitle = localStorage.getItem(`post-generation-title:${id}`);

    if (savedTitle?.trim()) return savedTitle.trim();

    const taskTitle = localStorage.getItem(
      `post-generation-title:${location.state?.taskId}`
    );

    if (taskTitle?.trim()) {
      localStorage.setItem(`post-generation-title:${id}`, taskTitle.trim());
      return taskTitle.trim();
    }

    const title = getPostGenerationTitle(currentPost);

    if (title?.trim() && title.trim() !== currentPost?.content_text?.trim()) {
      localStorage.setItem(`post-generation-title:${id}`, title.trim());
    }

    return title;
  } catch {
    return getPostGenerationTitle(currentPost);
  }
}

const panelClass =
  'rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md';

export function PostEditorPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);

  const [tab, setTab] = useState('');
  const [caption, setCaption] = useState('');
  const [saveError, setSaveError] = useState('');

  const [titlePromptOpen, setTitlePromptOpen] = useState(false);
  const [regenerationTitle, setRegenerationTitle] = useState('');

  const [regenerationFeedback, setRegenerationFeedback] = useState(
    () => getSavedRegenerationFeedback(postId)
  );

  const [savedRegenerationFeedback, setSavedRegenerationFeedback] = useState(
    () => getSavedRegenerationFeedback(postId)
  );

  const [regenerationFeedbackError, setRegenerationFeedbackError] = useState('');
  const [showRegenerationFeedbackForm, setShowRegenerationFeedbackForm] = useState(true);
  const [showOriginalTitleInput, setShowOriginalTitleInput] = useState(false);
  const [titlePromptError, setTitlePromptError] = useState('');

  const [pendingGenerateImage, setPendingGenerateImage] = useState(true);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [isStartingRegeneration, setIsStartingRegeneration] = useState(false);

  const initializedCaptionLocation = useRef(null);

  const [updatePost, { isLoading: isSaving }] = useUpdatePostMutation();
  const [generatePost, { isLoading: isRegenerating }] = useGeneratePostMutation();

  useEffect(() => {
    setImageRemoved(false);
  }, [postId]);

  useEffect(() => {
    setRegenerationFeedback(getSavedRegenerationFeedback(postId));
    setSavedRegenerationFeedback(getSavedRegenerationFeedback(postId));
  }, [postId]);

  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useGetPostQuery(postId, {
    skip: !postId,
    refetchOnMountOrArgChange: true,
  });

  // Normalize backend response.
  const post = useMemo(() => {
    if (!response) return null;

    if (response.post && typeof response.post === 'object') {
      return response.post;
    }

    if (response.data && typeof response.data === 'object') {
      return response.data;
    }

    return response;
  }, [response]);

  const isAiGeneratedPost =
    post?.ai_generated === true
    || location.state?.aiGenerated === true
    || ['ai', 'ai_generated'].includes(
      String(post?.trigger_type || post?.creation_source || '').toLowerCase()
    )
    || (() => {
      try {
        return localStorage.getItem(`post-creation-source:${postId}`) === 'ai';
      } catch {
        return false;
      }
    })();

  const generatedCaption =
    typeof location.state?.generatedCaption === 'string'
      ? location.state.generatedCaption
      : null;

  const requiresAiCaptionLength =
    location.state?.aiGenerated === true || generatedCaption !== null;

  const captionCharacterCount = countCaptionCharacters(caption);

  const captionLengthInvalid =
    captionCharacterCount > MAX_CAPTION_LENGTH
    || (
      requiresAiCaptionLength
      && captionCharacterCount > 0
      && captionCharacterCount < MIN_AI_CAPTION_LENGTH
    );

  // Normalize platforms.
  const platforms = useMemo(() => {
    const rawPlatforms = post?.platforms;

    if (!rawPlatforms) return [];

    let normalized = rawPlatforms;

    if (
      Array.isArray(normalized)
      && normalized.length === 1
      && Array.isArray(normalized[0])
    ) {
      normalized = normalized[0];
    }

    if (typeof normalized === 'string') {
      try {
        const parsed = JSON.parse(normalized);
        normalized = Array.isArray(parsed) ? parsed : [normalized];
      } catch {
        normalized = normalized.split(',').map((platform) => platform.trim());
      }
    }

    if (!Array.isArray(normalized)) return [];

    return normalized
      .flat(Infinity)
      .filter(
        (platform) =>
          typeof platform === 'string' && platform.trim().length > 0
      )
      .map((platform) => platform.trim().toLowerCase());
  }, [post]);

  // Default platform tab.
  useEffect(() => {
    if (platforms.length === 0) {
      setTab('');
      return;
    }

    if (!platforms.includes(tab)) {
      setTab(platforms[0]);
    }
  }, [platforms, tab]);

  // Sync caption.
  useEffect(() => {
    if (!post) return;

    const locationKey = `${postId}:${location.key}`;

    if (initializedCaptionLocation.current === locationKey) return;

    initializedCaptionLocation.current = locationKey;

    const postCaption =
      generatedCaption ?? post.content_text ?? post.caption ?? '';

    setCaption(typeof postCaption === 'string' ? postCaption : '');
  }, [post, postId, location.key, generatedCaption]);

  useEffect(() => {
    if (!postId || !post) return;

    try {
      if (localStorage.getItem(`post-generation-title:${postId}`)) return;

      const title = getPostGenerationTitle(post);

      if (title) {
        localStorage.setItem(`post-generation-title:${postId}`, title);
      }
    } catch {
      // Ignore browser storage errors.
    }
  }, [post, postId]);

  // Image URL.
  const imageUrl = useMemo(() => {
    if (
      typeof location.state?.generatedImageUrl === 'string'
      && location.state.generatedImageUrl.trim()
    ) {
      return location.state.generatedImageUrl.trim();
    }

    if (!post) return null;

    const possibleUrls = [
      post.media_url,
      post.image_url,
      post.generated_image_url,
      post.image,
    ];

    return possibleUrls.find(
      (url) =>
        typeof url === 'string'
        && (url.startsWith('http://') || url.startsWith('https://'))
        && !url.includes('undefined')
        && !url.includes('null')
    ) || null;
  }, [post, location.state?.generatedImageUrl]);

  const isValidImageUrl =
    typeof imageUrl === 'string'
    && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'));

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="03 / Content creation" title="Loading post..." />
        <Card className={panelClass}>
          <Skeleton rows={5} />
        </Card>
      </div>
    );
  }

  if (isError) {
    const errorMessage =
      error?.data?.detail
      || error?.data?.message
      || error?.error
      || 'Unable to load the post.';

    return (
      <div className="space-y-4">
        <PageHeader eyebrow="03 / Content creation" title="Could not load post" />

        <Alert tone="danger" title="Could not load post">
          {typeof errorMessage === 'string'
            ? errorMessage
            : 'An unexpected error occurred while loading the post.'}
        </Alert>

        <Button variant="ghost" onClick={() => navigate(PATHS.posts)}>
          <ArrowLeft size={15} className="mr-1.5" />
          Back to posts
        </Button>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="03 / Content creation" title="Post not found" />

        <Alert tone="warning" title="Post data is unavailable">
          The post could not be found or the server returned an empty response.
        </Alert>

        <Button variant="ghost" onClick={() => navigate(PATHS.posts)}>
          <ArrowLeft size={15} className="mr-1.5" />
          Back to posts
        </Button>
      </div>
    );
  }

  const currentRole = String(currentUser?.role || '').toLowerCase();
  const isOwnPost = isPostOwnedByUser(post, currentUser);

  // Keep admin-owned users' posts read-only, including when someone opens the
  // editor URL directly instead of using the posts list action menu.
  if (currentRole === 'admin' && !isOwnPost) {
    return (
      <Navigate
        to={PATHS.adminPostView(post.id || postId)}
        replace
        state={{ post, from: 'posts' }}
      />
    );
  }
  if (currentRole === 'user' && !isOwnPost) {
    return <Navigate to={PATHS.posts} replace />;
  }

  // Safe post values.
  const postTitle =
    typeof post.title === 'string' && post.title.trim()
      ? post.title
      : 'Generated post';

  const postStatus =
    typeof post.status === 'string' ? post.status : 'Draft';

  const normalizedPostStatus = String(postStatus)
    .trim()
    .toLowerCase()
    .replaceAll('_', ' ');
  const isPublishedPost = ['posted', 'published', 'publication success'].includes(normalizedPostStatus);

  const friendlyPostStatus = normalizedPostStatus.startsWith('awaiting ')
    ? normalizedPostStatus
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
      .replace(/\bHr\b/g, 'User')
    : normalizedPostStatus.startsWith('pending ')
      ? normalizedPostStatus
        .replace(/^pending/, 'awaiting')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
        .replace(/\bHr\b/g, 'User')
      : normalizedPostStatus
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
        .replace(/\bHr\b/g, 'User');

  const scheduledAt =
    post.scheduled_at || post.schedule_at || post.scheduled_time || null;

  const requiresFeedback = Number(post?.regeneration_count || 0) >= 1;

  const feedbackIsSaved =
    savedRegenerationFeedback === regenerationFeedback.trim();

  const feedbackIsValid =
    !regenerationFeedback.trim()
    || (
      feedbackIsSaved
      && countCaptionCharacters(regenerationFeedback.trim())
        <= MAX_REGENERATION_FEEDBACK_LENGTH
    );

  const regenerationDisabled =
    isSaving
    || isRegenerating
    || isStartingRegeneration
    || (
      isAiGeneratedPost
      && showRegenerationFeedbackForm
      && regenerationFeedback.trim()
      && !feedbackIsValid
    )
    || (
      requiresFeedback
      && (!showRegenerationFeedbackForm || !savedRegenerationFeedback)
    );

  // Navigation.
  const openBrandingEditor = () => {
    saveAndNavigate(`/posts/${postId}/branding`);
  };

  const saveCaption = async () => {
    setSaveError('');

    if (captionCharacterCount > MAX_CAPTION_LENGTH) {
      setSaveError(
        `Caption must be ${MAX_CAPTION_LENGTH} characters or fewer.`
      );
      return false;
    }

    if (
      requiresAiCaptionLength
      && captionCharacterCount > 0
      && captionCharacterCount < MIN_AI_CAPTION_LENGTH
    ) {
      setSaveError(
        `AI-generated captions must contain ${MIN_AI_CAPTION_LENGTH}-${MAX_CAPTION_LENGTH} characters.`
      );
      return false;
    }

    try {
      await updatePost({
        id: postId,
        content_text: caption,
        ...(imageRemoved
          ? { media_url: '' }
          : imageUrl
            ? { image_url: imageUrl }
            : {}),
      }).unwrap();

      return true;
    } catch (saveFailure) {
      setSaveError(
        getActionErrorMessage(
          saveFailure,
          'Could not save your caption. Please try again.'
        )
      );

      return false;
    }
  };

  const saveAndNavigate = async (path) => {
    if (await saveCaption()) navigate(path);
  };

  const startRegeneration = async (
    generateImage,
    suppliedTitle = '',
    suppliedFeedback = ''
  ) => {
    setSaveError('');
    setTitlePromptError('');

    const requiresSavedFeedback =
      Number(post?.regeneration_count || 0) >= 1;

    const trimmedFeedback = suppliedFeedback.trim();

    if (
      (requiresSavedFeedback && !trimmedFeedback)
      || (
        trimmedFeedback
        && savedRegenerationFeedback !== trimmedFeedback
      )
    ) {
      setTitlePromptError('Save your feedback before regenerating the draft.');
      return;
    }

    if (countCaptionCharacters(trimmedFeedback) > MAX_REGENERATION_FEEDBACK_LENGTH) {
      setTitlePromptError(
        `Feedback must be ${MAX_REGENERATION_FEEDBACK_LENGTH} characters or fewer.`
      );
      return;
    }

    setIsStartingRegeneration(true);

    try {
      const request = {
        post_id: Number(post?.id || postId),
        generate_image: Boolean(generateImage),
        ...(post?.brand_id != null ? { brand_id: post.brand_id } : {}),
        ...(suppliedTitle.trim()
          ? { title: suppliedTitle.trim() }
          : {}),
        ...(trimmedFeedback
          ? { regeneration_feedback: savedRegenerationFeedback }
          : {}),
      };

      const generationResponse = await generatePost(request).unwrap();

      if (!generationResponse?.task_id) {
        throw new Error('The generation API did not return a task ID.');
      }

      dispatch(setGeneration({
        status: 'queued',
        taskId: generationResponse.task_id,
        stages: [
          { label: 'Content generation', state: 'running' },
          { label: 'Image generation', state: 'queued' },
          { label: 'Branding processing', state: 'queued' },
        ],
        request: {
          ...request,
          existingPostId: Number(post?.id || postId),
          creatorRole: currentUser?.role,
          originalTitle:
            suppliedTitle.trim()
            || getOriginalGenerationTitle(postId, post, location),
          returnToEditor: true,
          publishMode: 'now',
          scheduledAt: null,
          timezone:
            Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        },
        result: null,
        error: null,
      }));

      if (suppliedTitle.trim()) {
        localStorage.setItem(
          `post-generation-title:${post?.id || postId}`,
          suppliedTitle.trim()
        );
      }

      setTitlePromptOpen(false);
      navigate(PATHS.generation(generationResponse.task_id));
    } catch (generationError) {
      const message = getActionErrorMessage(
        generationError,
        'Could not regenerate this post.'
      );

      setSaveError(message);

      if (titlePromptOpen) {
        setTitlePromptError(message);
      }
    } finally {
      setIsStartingRegeneration(false);
    }
  };

  const prepareRegeneration = (generateImage) => {
    setSaveError('');
    setTitlePromptError('');
    setRegenerationFeedbackError('');

    const status = String(post?.status || '').trim().toLowerCase();

    if (status !== 'draft') {
      setSaveError(
        `Only draft posts can be regenerated. This post has status “${post?.status || 'unknown'}”.`
      );
      return;
    }

    const title = getOriginalGenerationTitle(postId, post, location);

    if (!title) {
      setPendingGenerateImage(generateImage);
      setShowOriginalTitleInput(true);
      setRegenerationTitle('');
      setTitlePromptError('');
      setTitlePromptOpen(true);
      return;
    }

    const titleStoredOnPost =
      typeof post?.generation_title === 'string'
      && post.generation_title.trim();

    if (
      (requiresFeedback && !savedRegenerationFeedback)
      || (
        regenerationFeedback.trim()
        && savedRegenerationFeedback !== regenerationFeedback.trim()
      )
    ) {
      setRegenerationFeedbackError(
        requiresFeedback
          ? 'Save your feedback before regenerating the draft.'
          : 'Save your optional feedback to include it with the AI regeneration.'
      );
      return;
    }

    startRegeneration(
      generateImage,
      titleStoredOnPost ? '' : title,
      savedRegenerationFeedback
    );
  };

  const regeneratePost = () => prepareRegeneration(true);
  const regenerateCaption = () => prepareRegeneration(false);

  const saveRegenerationFeedback = () => {
    const feedback = regenerationFeedback.trim();

    if (!feedback) {
      setRegenerationFeedbackError('Enter feedback before saving.');
      return;
    }

    if (countCaptionCharacters(feedback) > MAX_REGENERATION_FEEDBACK_LENGTH) {
      setRegenerationFeedbackError(
        `Feedback must be ${MAX_REGENERATION_FEEDBACK_LENGTH} characters or fewer.`
      );
      return;
    }

    try {
      localStorage.setItem(
        `post-regeneration-feedback:${postId}`,
        feedback
      );

      setRegenerationFeedback(feedback);
      setSavedRegenerationFeedback(feedback);
      setRegenerationFeedbackError('');
    } catch {
      setRegenerationFeedbackError(
        'Could not save feedback in this browser. Please try again.'
      );
    }
  };

  const tabItems = platforms.map((platform) => ({
    value: platform,
    label: getPlatformName(platform),
  }));

  return (
    <>
      <div className="space-y-4">

        {/* HEADER */}
        <section className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FileText size={15} />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Content workspace
                </span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span className="text-xs text-slate-500">
                  Post editor
                </span>
              </div>

              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {postTitle}
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Refine your caption, review the creative, and prepare your post for publishing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isPublishedPost && (
                <Button
                  variant="ghost"
                  loading={isRegenerating || isStartingRegeneration}
                  disabled={regenerationDisabled}
                  onClick={regeneratePost}
                >
                  <RefreshCw size={14} className="mr-1.5" />
                  {isRegenerating || isStartingRegeneration
                    ? 'Regenerating…'
                    : 'Regenerate post'}
                </Button>
              )}

              {!isPublishedPost && (
                <Button onClick={openBrandingEditor}>
                  <Palette size={14} className="mr-1.5" />
                  Edit branding
                </Button>
              )}
            </div>
          </div>
        </section>

        {location.state?.regenerationComplete && (
          <Alert tone="success" title="Regeneration complete">
            The existing draft now has the regenerated caption and image. Review or edit them before publishing.
          </Alert>
        )}

        {/* MAIN LAYOUT */}
        <div className="grid items-start gap-4 lg:grid-cols-3">

          {/* EDITOR */}
          <div className="min-w-0 lg:col-span-2">
            <Card
              title="Your post content"
              subtitle="Choose a platform and fine-tune your caption."
              className={panelClass}
            >
              {saveError && (
                <div className="mb-4">
                  <Alert tone="danger" title="Could not complete action">
                    {saveError}
                  </Alert>
                </div>
              )}

              {/* REGENERATION FEEDBACK */}
              {!isPublishedPost && (isAiGeneratedPost || requiresFeedback) && showRegenerationFeedbackForm && (
                <div className="mb-5 overflow-hidden rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-white">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-indigo-100/80 px-4 py-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                        <Sparkles size={16} />
                      </span>

                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {requiresFeedback
                            ? 'Guide your next draft'
                            : 'Improve your AI-generated post'}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Share specific instructions to improve the next version.
                        </p>
                      </div>
                    </div>

                    {feedbackIsSaved && regenerationFeedback.trim() && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 size={12} />
                        Feedback saved
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <label
                      htmlFor="regeneration-feedback-inline"
                      className="mb-2 block text-xs font-semibold text-slate-700"
                    >
                      Regeneration instructions
                      {!requiresFeedback && (
                        <span className="ml-1 font-normal text-slate-400">
                          (Optional)
                        </span>
                      )}
                    </label>

                    <textarea
                      id="regeneration-feedback-inline"
                      aria-label="Regeneration feedback"
                      rows={3}
                      maxLength={MAX_REGENERATION_FEEDBACK_LENGTH}
                      value={regenerationFeedback}
                      onChange={(event) => {
                        setRegenerationFeedback(event.target.value);
                        setRegenerationFeedbackError('');
                      }}
                      placeholder="Example: Make the opening shorter, keep the original message intact, and add a clear call to action."
                      className="input w-full resize-y rounded-lg border-slate-200 bg-white text-sm transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span
                        role={regenerationFeedbackError ? 'alert' : undefined}
                        className="text-xs text-red-600"
                      >
                        {regenerationFeedbackError}
                      </span>

                      <span className="ml-auto text-xs tabular-nums text-slate-400">
                        {countCaptionCharacters(regenerationFeedback)} / {MAX_REGENERATION_FEEDBACK_LENGTH}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-slate-500">
                        {requiresFeedback
                          ? 'Save your feedback before regenerating.'
                          : 'Your instructions will be included in the next regeneration.'}
                      </p>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isRegenerating || isStartingRegeneration}
                          onClick={() => {
                            setRegenerationFeedback(savedRegenerationFeedback);
                            setRegenerationFeedbackError('');
                            setShowRegenerationFeedbackForm(false);
                          }}
                        >
                          Cancel
                        </Button>

                        <Button
                          size="sm"
                          disabled={
                            isRegenerating
                            || isStartingRegeneration
                            || !regenerationFeedback.trim()
                            || countCaptionCharacters(regenerationFeedback.trim()) > MAX_REGENERATION_FEEDBACK_LENGTH
                            || savedRegenerationFeedback === regenerationFeedback.trim()
                          }
                          onClick={saveRegenerationFeedback}
                        >
                          <Save size={13} className="mr-1.5" />
                          {feedbackIsSaved ? 'Saved' : 'Save feedback'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {!isPublishedPost && (isAiGeneratedPost || requiresFeedback) && !showRegenerationFeedbackForm && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <MessageSquareText size={14} className="text-indigo-500" />
                    Regeneration feedback is hidden.
                  </div>

                  {!isPublishedPost && <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowRegenerationFeedbackForm(true)}
                  >
                    Add feedback
                  </Button>}
                </div>
              )}

              {/* PLATFORM TABS */}
              {platforms.length > 0 ? (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Platform caption
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Your caption is currently shared across the selected platforms.
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                      {platforms.length} {platforms.length === 1 ? 'platform' : 'platforms'}
                    </span>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-1">
                    <Tabs
                      active={tab}
                      onChange={setTab}
                      tabs={tabItems}
                    />
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                    <CaptionEditor
                      platform={tab || null}
                      rows={12}
                      minimumLength={
                        requiresAiCaptionLength ? MIN_AI_CAPTION_LENGTH : null
                      }
                      allowEmpty={requiresAiCaptionLength}
                      value={caption}
                      onChange={setCaption}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MessageSquareText size={13} />
                      Caption length
                    </div>

                    <span className={`text-xs font-semibold tabular-nums ${
                      captionLengthInvalid ? 'text-red-600' : 'text-slate-700'
                    }`}>
                      {captionCharacterCount.toLocaleString()} / {MAX_CAPTION_LENGTH.toLocaleString()}
                    </span>
                  </div>
                </>
              ) : (
                <Alert tone="warning" title="No platforms selected">
                  This post does not contain any publishing platforms.
                </Alert>
              )}

              {/* ACTIONS */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!isPublishedPost && <Button
                    variant="ghost"
                    loading={isSaving}
                    disabled={isSaving || captionLengthInvalid}
                    onClick={saveCaption}
                  >
                    <Save size={14} className="mr-1.5" />
                    {isSaving ? 'Saving…' : imageRemoved ? 'Save changes' : 'Save caption'}
                  </Button>}

                  <div className="flex flex-wrap items-center gap-2">
                    {!isPublishedPost && <Button
                      variant="ghost"
                      loading={isRegenerating}
                      disabled={regenerationDisabled}
                      onClick={regenerateCaption}
                    >
                      <RefreshCw size={13} className="mr-1.5" />
                      Regenerate caption
                    </Button>}

                    {!isPublishedPost && <Button
                      variant="ghost"
                      loading={isSaving}
                      disabled={isSaving || isRegenerating || captionLengthInvalid}
                      onClick={() => saveAndNavigate(PATHS.scheduleDateTime(postId))}
                    >
                      <CalendarDays size={14} className="mr-1.5" />
                      Schedule
                    </Button>}

                    <Button
                      variant="subtle"
                      loading={isSaving}
                      disabled={isSaving}
                      onClick={() => saveAndNavigate(PATHS.posts)}
                    >
                      Back
                    </Button>

                    {!isPublishedPost && <Button
                      loading={isSaving}
                      disabled={
                        isSaving
                        || isRegenerating
                        || captionLengthInvalid
                      }
                      onClick={() => saveAndNavigate(`/publish/${postId}/confirm`)}
                    >
                      <Send size={14} className="mr-1.5" />
                      Publish now
                    </Button>}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="min-w-0 space-y-4">

            {/* IMAGE */}
            <Card
              title="Post creative"
              subtitle="Preview and manage your generated image."
              className={panelClass}
            >
              {isValidImageUrl && !imageRemoved ? (
                <>
                  <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <img
                      src={imageUrl}
                      alt="Generated post creative"
                      className="block max-h-[420px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none';
                      }}
                    />

                    <div className="absolute left-3 top-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur">
                        <ImageIcon size={11} />
                        Generated image
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(
                        imageUrl,
                        '_blank',
                        'noopener,noreferrer'
                      )}
                    >
                      <ExternalLink size={13} className="mr-1.5" />
                      Open image
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={openBrandingEditor}
                    >
                      <Palette size={13} className="mr-1.5" />
                      Branding
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="col-span-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                      disabled={isSaving}
                      onClick={() => setImageRemoved(true)}
                    >
                      <Trash2 size={13} className="mr-1.5" />
                      Remove image
                    </Button>
                  </div>
                </>
              ) : imageRemoved ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                    <ImageIcon size={20} />
                  </span>

                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Image removed
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Save changes to keep this as a caption-only post.
                  </p>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3"
                    onClick={() => setImageRemoved(false)}
                  >
                    <RotateCcw size={13} className="mr-1.5" />
                    Restore image
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                    <ImageIcon size={20} />
                  </span>

                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    No image available
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {isPublishedPost ? 'This post has already been published.' : 'You can still publish this as a text-only post.'}
                  </p>
                </div>
              )}
            </Card>

            {/* PUBLISHING DETAILS */}
            <Card
              title="Publishing details"
              subtitle="See where this post is and when it will go live."
              className={panelClass}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    Post status
                  </span>

                  <StatusBadge
                    status={postStatus}
                    label={friendlyPostStatus}
                  />
                </div>

                <div className="h-px bg-slate-100" />

                <div>
                  <p className="mb-2 text-xs font-medium text-slate-500">
                    Posted to
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {platforms.length > 0 ? (
                      platforms.map((platform) => (
                        <span
                          key={platform}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {getPlatformName(platform)}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">
                        No platforms selected
                      </span>
                    )}
                  </div>
                </div>

                <PublishedTargetLinks targets={post.targets} />

                {scheduledAt && (
                  <>
                    <div className="h-px bg-slate-100" />

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <Clock3 size={13} />
                        Scheduled for
                      </div>

                      <span className="max-w-[60%] text-right text-xs font-semibold text-slate-700">
                        {fmtLocal(scheduledAt)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </Card>

            {/* QUICK TIP */}
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
                  <Sparkles size={15} />
                </span>

                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    {isPublishedPost ? 'Published post' : 'Before you publish'}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {isPublishedPost ? 'Your post is live on the platforms listed above.' : 'Check your caption and selected platforms before publishing.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* REGENERATION TITLE MODAL */}
      <Modal
        open={titlePromptOpen}
        onClose={() => !(isRegenerating || isStartingRegeneration) && setTitlePromptOpen(false)}
        title={showOriginalTitleInput
          ? 'Enter the original generation title'
          : 'Guide your next draft'}
        footer={(
          <>
            <Button
              variant="ghost"
              disabled={isRegenerating || isStartingRegeneration}
              onClick={() => setTitlePromptOpen(false)}
            >
              Cancel
            </Button>

            <Button
              loading={isRegenerating || isStartingRegeneration}
              disabled={
                isRegenerating
                || isStartingRegeneration
                || (showOriginalTitleInput && !regenerationTitle.trim())
                || (
                  requiresFeedback
                  && (
                    !regenerationFeedback.trim()
                    || countCaptionCharacters(regenerationFeedback.trim()) > MAX_REGENERATION_FEEDBACK_LENGTH
                    || savedRegenerationFeedback !== regenerationFeedback.trim()
                  )
                )
              }
              onClick={() => startRegeneration(
                pendingGenerateImage,
                regenerationTitle,
                regenerationFeedback
              )}
            >
              {isRegenerating || isStartingRegeneration
                ? 'Starting…'
                : 'Regenerate'}
            </Button>
          </>
        )}
      >
        {showOriginalTitleInput && (
          <>
            <p className="mb-3 text-sm leading-6 text-slate-600">
              This older draft has no saved original title. Enter the topic used for its first generation. The caption will not be used as a substitute.
            </p>

            <Input
              autoFocus
              aria-label="Original title or topic"
              label="Original title or topic"
              value={regenerationTitle}
              maxLength={500}
              onChange={(event) => setRegenerationTitle(event.target.value)}
            />
          </>
        )}

        {requiresFeedback && (
          <p className="mb-3 text-sm text-slate-600">
            Your saved feedback will guide the regenerated draft.
          </p>
        )}

        {titlePromptError && (
          <Alert tone="danger" title="Could not regenerate post">
            {titlePromptError}
          </Alert>
        )}
      </Modal>
    </>
  );
}
