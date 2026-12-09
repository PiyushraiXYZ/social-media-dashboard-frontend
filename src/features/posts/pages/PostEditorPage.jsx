import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Tabs } from '../../../components/ui/Tabs/Tabs.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';

import { useGetPostQuery, useGeneratePostMutation, useUpdatePostMutation } from '../api.js';
import { setGeneration } from '../postsSlice.js';
import { useDispatch } from 'react-redux';
import { Trash2 } from 'lucide-react';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';
import { CaptionEditor } from '../components/CaptionEditor.jsx';
import {
  MAX_CAPTION_LENGTH,
  MIN_AI_CAPTION_LENGTH,
  countCaptionCharacters,
} from '../captionUtils.js';
import { getPostGenerationTitle } from '../generationUtils.js';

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
      const location = Array.isArray(item?.loc) ? item.loc.join('.') : '';
      const message = item?.msg || item?.message;
      return [location, message].filter(Boolean).join(': ') || JSON.stringify(item);
    }).join(' | ');
  }
  if (typeof detail === 'string' && detail) return detail;
  if (detail && typeof detail === 'object') {
    return detail.message || detail.msg || fallback;
  }
  return error?.error || error?.message || fallback;
}

export function PostEditorPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const [tab, setTab] = useState('');
  const [caption, setCaption] = useState('');
  const [saveError, setSaveError] = useState('');
  const [titlePromptOpen, setTitlePromptOpen] = useState(false);
  const [regenerationTitle, setRegenerationTitle] = useState('');
  const [regenerationFeedback, setRegenerationFeedback] = useState(() => getSavedRegenerationFeedback(postId));
  const [savedRegenerationFeedback, setSavedRegenerationFeedback] = useState(() => getSavedRegenerationFeedback(postId));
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

  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useGetPostQuery(postId, {
    skip: !postId,
    refetchOnMountOrArgChange: true,
  });


  // ─────────────────────────────────────────────
  // NORMALIZE BACKEND RESPONSE
  // ─────────────────────────────────────────────

  const post = useMemo(() => {
    if (!response) {
      return null;
    }

    /*
     * Support different possible API response shapes:
     *
     * 1. { id, title, platforms, ... }
     * 2. { post: { id, title, platforms, ... } }
     * 3. { data: { id, title, platforms, ... } }
     */

    if (response.post && typeof response.post === 'object') {
      return response.post;
    }

    if (response.data && typeof response.data === 'object') {
      return response.data;
    }

    return response;
  }, [response]);
  const isAiGeneratedPost = post?.ai_generated === true
    || location.state?.aiGenerated === true
    || ['ai', 'ai_generated'].includes(String(post?.trigger_type || post?.creation_source || '').toLowerCase())
    || (() => {
      try {
        return localStorage.getItem(`post-creation-source:${postId}`) === 'ai';
      } catch {
        return false;
      }
    })();
  const generatedCaption = typeof location.state?.generatedCaption === 'string'
    ? location.state.generatedCaption
    : null;
  const requiresAiCaptionLength = location.state?.aiGenerated === true || generatedCaption !== null;
  const captionCharacterCount = countCaptionCharacters(caption);
  const captionLengthInvalid = captionCharacterCount > MAX_CAPTION_LENGTH
    || (requiresAiCaptionLength && captionCharacterCount > 0 && captionCharacterCount < MIN_AI_CAPTION_LENGTH);


  // ─────────────────────────────────────────────
  // NORMALIZE PLATFORMS
  // ─────────────────────────────────────────────

  const platforms = useMemo(() => {
    const rawPlatforms = post?.platforms;

    if (!rawPlatforms) {
      return [];
    }

    let normalized = rawPlatforms;

    /*
     * Handle:
     *
     * ["facebook", "linkedin"]
     *
     * and also the old/nested form:
     *
     * [["facebook", "linkedin"]]
     */

    if (
      Array.isArray(normalized) &&
      normalized.length === 1 &&
      Array.isArray(normalized[0])
    ) {
      normalized = normalized[0];
    }

    /*
     * Handle a JSON string if the backend/database
     * returns platforms as a string.
     *
     * Example:
     * '["facebook","linkedin"]'
     */

    if (typeof normalized === 'string') {
      try {
        const parsed = JSON.parse(normalized);

        if (Array.isArray(parsed)) {
          normalized = parsed;
        } else {
          normalized = [normalized];
        }
      } catch {
        normalized = normalized
          .split(',')
          .map((platform) => platform.trim());
      }
    }

    if (!Array.isArray(normalized)) {
      return [];
    }

    return normalized
      .flat(Infinity)
      .filter(
        (platform) =>
          typeof platform === 'string' &&
          platform.trim().length > 0
      )
      .map((platform) => platform.trim().toLowerCase());
  }, [post]);


  // ─────────────────────────────────────────────
  // DEFAULT PLATFORM TAB
  // ─────────────────────────────────────────────

  useEffect(() => {
    if (platforms.length === 0) {
      setTab('');
      return;
    }

    if (!platforms.includes(tab)) {
      setTab(platforms[0]);
    }
  }, [platforms, tab]);


  // ─────────────────────────────────────────────
  // SYNC CAPTION
  // ─────────────────────────────────────────────

  useEffect(() => {
    if (!post) {
      return;
    }

    const locationKey = `${postId}:${location.key}`;
    if (initializedCaptionLocation.current === locationKey) return;
    initializedCaptionLocation.current = locationKey;

    const postCaption = generatedCaption ?? post.content_text ?? post.caption ?? '';

    setCaption(
      typeof postCaption === 'string'
        ? postCaption
        : ''
    );
  }, [post, postId, location.key, generatedCaption]);

  useEffect(() => {
    if (!postId || !post || localStorage.getItem(`post-generation-title:${postId}`)) return;
    const title = getPostGenerationTitle(post);
    if (title) localStorage.setItem(`post-generation-title:${postId}`, title);
  }, [post, postId]);


  // ─────────────────────────────────────────────
  // IMAGE URL
  // ─────────────────────────────────────────────

  const imageUrl = useMemo(() => {
    if (typeof location.state?.generatedImageUrl === 'string' && location.state.generatedImageUrl.trim()) {
      return location.state.generatedImageUrl.trim();
    }
    if (!post) {
      return null;
    }

    const possibleUrls = [
      post.media_url,
      post.image_url,
      post.generated_image_url,
      post.image,
    ];

    const validUrl = possibleUrls.find(
      (url) =>
        typeof url === 'string' &&
        (url.startsWith('http://') ||
          url.startsWith('https://')) &&
        !url.includes('undefined') &&
        !url.includes('null')
    );

    return validUrl || null;
    }, [post, location.state?.generatedImageUrl]);


  const isValidImageUrl =
    typeof imageUrl === 'string' &&
    (imageUrl.startsWith('http://') ||
      imageUrl.startsWith('https://'));


  // ─────────────────────────────────────────────
  // LOADING
  // ─────────────────────────────────────────────

  if (isLoading) {
    return (
      <>
        <PageHeader
          eyebrow="03 / Content creation"
          title="Loading post..."
        />

        <Card>
          <Skeleton rows={5} />
        </Card>
      </>
    );
  }


  // ─────────────────────────────────────────────
  // ERROR
  // ─────────────────────────────────────────────

  if (isError) {
    const errorMessage =
      error?.data?.detail ||
      error?.data?.message ||
      error?.error ||
      'Unable to load the post.';

    return (
      <>
        <PageHeader
          eyebrow="03 / Content creation"
          title="Could not load post"
        />

        <Alert
          tone="danger"
          title="Could not load post"
        >
          {typeof errorMessage === 'string'
            ? errorMessage
            : 'An unexpected error occurred while loading the post.'}
        </Alert>

        <div className="mt-4">
          <Button
            variant="ghost"
            onClick={() => navigate(PATHS.posts)}
          >
            Back to posts
          </Button>
        </div>
      </>
    );
  }


  // ─────────────────────────────────────────────
  // POST NOT FOUND
  // ─────────────────────────────────────────────

  if (!post) {
    return (
      <>
        <PageHeader
          eyebrow="03 / Content creation"
          title="Post not found"
        />

        <Alert
          tone="warning"
          title="Post data is unavailable"
        >
          The post could not be found or the server returned
          an empty response.
        </Alert>

        <div className="mt-4">
          <Button
            variant="ghost"
            onClick={() => navigate(PATHS.posts)}
          >
            Back to posts
          </Button>
        </div>
      </>
    );
  }


  // ─────────────────────────────────────────────
  // SAFE POST VALUES
  // ─────────────────────────────────────────────

  const postTitle =
    typeof post.title === 'string' && post.title.trim()
      ? post.title
      : 'Generated post';

  const postStatus =
    typeof post.status === 'string'
      ? post.status
      : 'Draft';

  const normalizedPostStatus = String(postStatus).trim().toLowerCase().replaceAll('_', ' ');
  const friendlyPostStatus = normalizedPostStatus.startsWith('awaiting ')
    ? normalizedPostStatus.replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(/\bHr\b/g, 'User')
    : normalizedPostStatus.startsWith('pending ')
      ? normalizedPostStatus.replace(/^pending/, 'awaiting').replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(/\bHr\b/g, 'User')
      : normalizedPostStatus.replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(/\bHr\b/g, 'User');

  const scheduledAt =
    post.scheduled_at ||
    post.schedule_at ||
    post.scheduled_time ||
    null;


  // ─────────────────────────────────────────────
  // NAVIGATION
  // ─────────────────────────────────────────────

  const openBrandingEditor = () => {
    saveAndNavigate(`/posts/${postId}/branding`);
  };

  const saveCaption = async () => {
    setSaveError('');
    if (captionCharacterCount > MAX_CAPTION_LENGTH) {
      setSaveError(`Caption must be ${MAX_CAPTION_LENGTH} characters or fewer.`);
      return false;
    }
    if (requiresAiCaptionLength && captionCharacterCount > 0 && captionCharacterCount < MIN_AI_CAPTION_LENGTH) {
      setSaveError(`AI-generated captions must contain ${MIN_AI_CAPTION_LENGTH}-${MAX_CAPTION_LENGTH} characters.`);
      return false;
    }
    try {
      await updatePost({
        id: postId,
        content_text: caption,
        ...(imageRemoved
          ? { media_url: '' }
          : imageUrl ? { image_url: imageUrl } : {}),
      }).unwrap();
      return true;
    } catch (saveFailure) {
      setSaveError(getActionErrorMessage(saveFailure, 'Could not save your caption. Please try again.'));
      return false;
    }
  };

  const saveAndNavigate = async (path) => {
    if (await saveCaption()) navigate(path);
  };

  const startRegeneration = async (generateImage, suppliedTitle = '', suppliedFeedback = '') => {
    setSaveError('');
    setTitlePromptError('');
    const requiresFeedback = Number(post?.regeneration_count || 0) >= 1;
    const trimmedFeedback = suppliedFeedback.trim();
    if ((requiresFeedback && !trimmedFeedback) || (trimmedFeedback && savedRegenerationFeedback !== trimmedFeedback)) {
      setTitlePromptError('Save your feedback before regenerating the draft.');
      return;
    }
    if (countCaptionCharacters(trimmedFeedback) > MAX_REGENERATION_FEEDBACK_LENGTH) {
      setTitlePromptError(`Feedback must be ${MAX_REGENERATION_FEEDBACK_LENGTH} characters or fewer.`);
      return;
    }

    setIsStartingRegeneration(true);
    try {
      const request = {
        post_id: Number(post?.id || postId),
        generate_image: Boolean(generateImage),
        ...(suppliedTitle.trim() ? { title: suppliedTitle.trim() } : {}),
        ...(trimmedFeedback ? { regeneration_feedback: savedRegenerationFeedback } : {}),
      };
      const response = await generatePost(request).unwrap();
      if (!response?.task_id) {
        throw new Error('The generation API did not return a task ID.');
      }

      dispatch(setGeneration({
        status: 'queued',
        taskId: response.task_id,
        stages: [
          { label: 'Content generation', state: 'running' },
          { label: 'Image generation', state: 'queued' },
          { label: 'Branding processing', state: 'queued' },
        ],
        request: {
          ...request,
          existingPostId: Number(post?.id || postId),
          originalTitle: suppliedTitle.trim() || getOriginalGenerationTitle(postId, post),
          returnToEditor: true,
          publishMode: 'now',
          scheduledAt: null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        },
        result: null,
        error: null,
      }));
      if (suppliedTitle.trim()) {
        localStorage.setItem(`post-generation-title:${post?.id || postId}`, suppliedTitle.trim());
      }
      setTitlePromptOpen(false);
      navigate(PATHS.generation(response.task_id));
    } catch (error) {
      const message = getActionErrorMessage(error, 'Could not regenerate this post.');
      setSaveError(message);
      if (titlePromptOpen) setTitlePromptError(message);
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
      setSaveError(`Only draft posts can be regenerated. This post has status “${post?.status || 'unknown'}”.`);
      return;
    }
    const title = getOriginalGenerationTitle(postId, post);
    const requiresFeedback = Number(post?.regeneration_count || 0) >= 1;
    if (!title) {
      setPendingGenerateImage(generateImage);
      setShowOriginalTitleInput(!title);
      setRegenerationTitle(title || '');
      setTitlePromptError('');
      setTitlePromptOpen(true);
      return;
    }
    const titleStoredOnPost = typeof post?.generation_title === 'string' && post.generation_title.trim();
    if ((requiresFeedback && !savedRegenerationFeedback)
      || (regenerationFeedback.trim() && savedRegenerationFeedback !== regenerationFeedback.trim())) {
      setRegenerationFeedbackError(requiresFeedback
        ? 'Save your feedback before regenerating the draft.'
        : 'Save your optional feedback to include it with the AI regeneration.');
      return;
    }
    startRegeneration(generateImage, titleStoredOnPost ? '' : title, savedRegenerationFeedback);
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
      setRegenerationFeedbackError(`Feedback must be ${MAX_REGENERATION_FEEDBACK_LENGTH} characters or fewer.`);
      return;
    }
    try {
      localStorage.setItem(`post-regeneration-feedback:${postId}`, feedback);
      setRegenerationFeedback(feedback);
      setSavedRegenerationFeedback(feedback);
      setRegenerationFeedbackError('');
    } catch {
      setRegenerationFeedbackError('Could not save feedback in this browser. Please try again.');
    }
  };

  function getOriginalGenerationTitle(id, currentPost) {
    const savedTitle = localStorage.getItem(`post-generation-title:${id}`);
    if (savedTitle?.trim()) return savedTitle.trim();
    const taskTitle = localStorage.getItem(`post-generation-title:${location.state?.taskId}`);
    if (taskTitle?.trim()) {
      localStorage.setItem(`post-generation-title:${id}`, taskTitle.trim());
      return taskTitle.trim();
    }
    const title = getPostGenerationTitle(currentPost);
    if (title?.trim() && title.trim() !== currentPost?.content_text?.trim()) {
      localStorage.setItem(`post-generation-title:${id}`, title.trim());
    }
    return title;
  }


  // ─────────────────────────────────────────────
  // TAB CONFIGURATION
  // ─────────────────────────────────────────────

  const tabItems = platforms.map((platform) => ({
    value: platform,
    label: platform.toLowerCase() === 'linkedin'
      ? 'LinkedIn'
      : platform.charAt(0).toUpperCase() + platform.slice(1),
  }));


  // ─────────────────────────────────────────────
  // PAGE
  // ─────────────────────────────────────────────

  return (
    <>
      <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-600">Post editor</p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-slate-900">{postTitle}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Review your content, tailor the caption for each platform, and get your post ready to publish.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={regeneratePost} disabled={isRegenerating || isStartingRegeneration || isLoading || (isAiGeneratedPost && showRegenerationFeedbackForm && regenerationFeedback.trim() && (savedRegenerationFeedback !== regenerationFeedback.trim() || countCaptionCharacters(regenerationFeedback.trim()) > MAX_REGENERATION_FEEDBACK_LENGTH)) || (Number(post?.regeneration_count || 0) >= 1 && (!showRegenerationFeedbackForm || !savedRegenerationFeedback))}>
            {isRegenerating || isStartingRegeneration ? 'Regenerating…' : 'Regenerate post'}
          </Button>
          <Button onClick={openBrandingEditor}>Edit branding</Button>
        </div>
      </section>

      {location.state?.regenerationComplete && (
        <div className="mb-4">
          <Alert tone="success" title="Regeneration complete">The existing draft now has the regenerated caption and image. Review or edit them before publishing.</Alert>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-3">

        {/* ─────────────────────────────────────
            LEFT: CONTENT EDITOR
        ───────────────────────────────────── */}

        <div className="lg:col-span-2">

          <Card title="Your post content" subtitle="Choose a platform to review and edit its caption." className="h-full">

            {saveError && (
              <Alert tone="danger" title="Could not complete action">
                {saveError}
              </Alert>
            )}

            {(isAiGeneratedPost || Number(post?.regeneration_count || 0) >= 1) && showRegenerationFeedbackForm && (
              <div className="mb-4 rounded-lg border border-brand-100 bg-brand-50/60 p-4">
                <label htmlFor="regeneration-feedback-inline" className="block text-sm font-medium text-slate-800">
                  {Number(post?.regeneration_count || 0) >= 1 ? 'Feedback for your next draft' : 'Optional feedback for your first refinement'}
                </label>
                <p className="mt-1 text-sm text-slate-500">Tell the AI what to improve, then save it to include with your next regeneration. You can regenerate without feedback this first time.</p>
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
                  placeholder="For example: Make the opening shorter and add a clear call to action."
                  className="input mt-3 w-full resize-y"
                />
                <div className="mt-1 flex items-center justify-between gap-3">
                  <span role={regenerationFeedbackError ? 'alert' : undefined} className="text-xs text-red-600">
                    {regenerationFeedbackError}
                  </span>
                  <span className="ml-auto text-xs text-slate-500" aria-live="polite">
                    {countCaptionCharacters(regenerationFeedback)} / {MAX_REGENERATION_FEEDBACK_LENGTH}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-emerald-700" role="status">
                    {savedRegenerationFeedback && savedRegenerationFeedback === regenerationFeedback.trim() ? 'Saved for this draft' : ''}
                  </span>
                  <div className="flex gap-2">
                  <Button
                    variant="ghost"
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
                    disabled={isRegenerating || isStartingRegeneration || !regenerationFeedback.trim() || countCaptionCharacters(regenerationFeedback.trim()) > MAX_REGENERATION_FEEDBACK_LENGTH || savedRegenerationFeedback === regenerationFeedback.trim()}
                    onClick={saveRegenerationFeedback}
                  >
                    {savedRegenerationFeedback && savedRegenerationFeedback === regenerationFeedback.trim() ? 'Saved' : 'Save feedback'}
                  </Button>
                  </div>
                </div>
              </div>
            )}

            {(isAiGeneratedPost || Number(post?.regeneration_count || 0) >= 1) && !showRegenerationFeedbackForm && (
              <Button variant="ghost" className="mb-4" onClick={() => setShowRegenerationFeedbackForm(true)}>
                Add regeneration feedback
              </Button>
            )}

            {platforms.length > 0 ? (
              <>
                <Tabs
                  active={tab}
                  onChange={setTab}
                  tabs={tabItems}
                />

                <div className="mt-4 space-y-2">

                  <CaptionEditor
                    platform={tab || null}
                    rows={14}
                    minimumLength={requiresAiCaptionLength ? MIN_AI_CAPTION_LENGTH : null}
                    allowEmpty={requiresAiCaptionLength}
                    value={caption}
                    onChange={setCaption}
                  />

                </div>
              </>
            ) : (
              <Alert
                tone="warning"
                title="No platforms selected"
              >
                This post does not contain any publishing
                platforms.
              </Alert>
            )}


            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">

              <Button
                variant="ghost"
                disabled={isSaving || captionLengthInvalid}
                onClick={saveCaption}
              >
                {isSaving ? 'Saving…' : imageRemoved ? 'Save changes' : 'Save caption'}
              </Button>

              <Button
                variant="ghost"
                disabled={isSaving || isRegenerating || isStartingRegeneration || (isAiGeneratedPost && showRegenerationFeedbackForm && regenerationFeedback.trim() && (savedRegenerationFeedback !== regenerationFeedback.trim() || countCaptionCharacters(regenerationFeedback.trim()) > MAX_REGENERATION_FEEDBACK_LENGTH)) || (Number(post?.regeneration_count || 0) >= 1 && (!showRegenerationFeedbackForm || !savedRegenerationFeedback))}
                onClick={regenerateCaption}
              >
                {isRegenerating ? 'Regenerating caption…' : 'Regenerate caption'}
              </Button>

              <Button
                variant="ghost"
                disabled={isSaving || isRegenerating || captionLengthInvalid}
                onClick={() => saveAndNavigate(PATHS.scheduleDateTime(postId))}
              >
                Schedule post
              </Button>

              <Button
                variant="subtle"
                disabled={isSaving}
                onClick={() => saveAndNavigate(PATHS.posts)}
              >
                Back to posts
              </Button>

              <Button
                disabled={isSaving || isRegenerating || captionLengthInvalid}
                onClick={() => saveAndNavigate(`/publish/${postId}/confirm`)}
              >
                {isSaving ? 'Saving…' : 'Publish now'}
              </Button>

            </div>

          </Card>

        </div>


        {/* ─────────────────────────────────────
            RIGHT: MEDIA + STATUS
        ───────────────────────────────────── */}

        <div className="space-y-3">

          {/* MEDIA */}

          <Card title="Post image" subtitle="Preview your creative and adjust its branding.">

            {isValidImageUrl && !imageRemoved ? (
              <div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">

                  <img
                    src={imageUrl}
                    alt="Generated media"
                    className="block h-auto w-full"
                    onError={(event) => {
                      event.currentTarget.style.display =
                        'none';
                    }}
                  />

                </div>

                <div className="mt-3 flex flex-wrap gap-2">

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      window.open(
                        imageUrl,
                        '_blank',
                        'noopener,noreferrer'
                      )
                    }
                  >
                    Open in new tab
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={openBrandingEditor}
                  >
                    Edit branding
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    disabled={isSaving}
                    onClick={() => setImageRemoved(true)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove image
                  </Button>

                </div>

              </div>
            ) : imageRemoved ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-800">Image removed</p>
                <p className="mt-1 text-sm text-slate-500">Save changes to keep this as a caption-only post.</p>
                <Button variant="ghost" size="sm" className="mt-3" onClick={() => setImageRemoved(false)}>
                  Restore image
                </Button>
              </div>
            ) : (
              <Alert
                tone="warning"
                title="No image available"
              >
                This post has no image.
                You can still publish a text-only post.
              </Alert>
            )}

          </Card>


          {/* STATUS */}

          <Card title="Publishing details">

            <ul className="-my-2 divide-y divide-slate-100 text-sm">

              <li className="flex items-center justify-between gap-4 py-2.5 first:pt-0">

                <span className="text-slate-600">
                  Status
                </span>

                <StatusBadge
                  status={postStatus}
                  label={friendlyPostStatus}
                />

              </li>


              <li className="flex items-start justify-between gap-4 py-2.5">

                <span className="text-slate-600">
                  Publishing to
                </span>

                <span className="text-right text-slate-800">

                  {platforms.length > 0
                    ? platforms.map((platform) => platform.toLowerCase() === 'linkedin' ? 'LinkedIn' : platform.charAt(0).toUpperCase() + platform.slice(1)).join(', ')
                    : 'None'}

                </span>

              </li>


              {scheduledAt && (
                <li className="flex items-start justify-between gap-4 py-2.5 last:pb-0">

                  <span className="text-slate-600">
                    Scheduled for
                  </span>

                  <span className="text-right text-xs text-slate-800">

                    {fmtLocal(scheduledAt)}

                  </span>

                </li>
              )}


            </ul>

          </Card>

        </div>

      </div>
      </div>
      <Modal
        open={titlePromptOpen}
        onClose={() => !(isRegenerating || isStartingRegeneration) && setTitlePromptOpen(false)}
        title={showOriginalTitleInput ? 'Enter the original generation title' : 'Guide your next draft'}
        footer={(
          <>
            <Button variant="ghost" disabled={isRegenerating || isStartingRegeneration} onClick={() => setTitlePromptOpen(false)}>Cancel</Button>
            <Button
              disabled={isRegenerating || isStartingRegeneration || (showOriginalTitleInput && !regenerationTitle.trim()) || (Number(post?.regeneration_count || 0) >= 1 && (!regenerationFeedback.trim() || countCaptionCharacters(regenerationFeedback.trim()) > MAX_REGENERATION_FEEDBACK_LENGTH))}
              onClick={() => startRegeneration(pendingGenerateImage, regenerationTitle, regenerationFeedback)}
            >
              {isRegenerating || isStartingRegeneration ? 'Starting…' : 'Regenerate'}
            </Button>
          </>
        )}
      >
        {showOriginalTitleInput && <p className="mb-3 text-sm text-slate-600">This older draft has no saved original title. Enter the topic used for its first generation. The caption will not be used as a substitute.</p>}
        {Number(post?.regeneration_count || 0) >= 1 && <p className="mb-3 text-sm text-slate-600">Your feedback will guide the regenerated draft.</p>}
        {titlePromptError && <Alert tone="danger" title="Could not regenerate post">{titlePromptError}</Alert>}
        {showOriginalTitleInput && <Input
          autoFocus
          aria-label="Original title or topic"
          label="Original title or topic"
          value={regenerationTitle}
          maxLength={500}
          onChange={(event) => setRegenerationTitle(event.target.value)}
        />}
      </Modal>
    </>
  );
}
