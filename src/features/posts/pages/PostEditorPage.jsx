import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Tabs } from '../../../components/ui/Tabs/Tabs.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';

import { useGetPostQuery, useGeneratePostMutation, useUpdatePostMutation } from '../api.js';
import { setGeneration } from '../postsSlice.js';
import { useDispatch } from 'react-redux';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';
import { CaptionEditor } from '../components/CaptionEditor.jsx';
import {
  MAX_CAPTION_LENGTH,
  MIN_AI_CAPTION_LENGTH,
  countCaptionCharacters,
} from '../captionUtils.js';
import { getPostGenerationTitle } from '../generationUtils.js';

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
  const initializedCaptionLocation = useRef(null);
  const [updatePost, { isLoading: isSaving }] = useUpdatePostMutation();
  const [generatePost, { isLoading: isRegenerating }] = useGeneratePostMutation();

  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useGetPostQuery(postId, {
    skip: !postId,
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


  // ─────────────────────────────────────────────
  // IMAGE URL
  // ─────────────────────────────────────────────

  const imageUrl = useMemo(() => {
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
  }, [post]);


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
      await updatePost({ id: postId, content_text: caption }).unwrap();
      return true;
    } catch (saveFailure) {
      setSaveError(getActionErrorMessage(saveFailure, 'Could not save your caption. Please try again.'));
      return false;
    }
  };

  const saveAndNavigate = async (path) => {
    if (await saveCaption()) navigate(path);
  };

  const regeneratePost = async () => {
    setSaveError('');
    const title = getPostGenerationTitle(post);
    if (!title?.trim() || platforms.length === 0) {
      setSaveError('This post is missing a title or platform selection, so it cannot be regenerated.');
      return;
    }

    try {
      const request = {
        title: title.trim(),
        platforms,
        generate_image: Boolean(imageUrl),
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
          publishMode: 'now',
          scheduledAt: null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        },
        result: null,
        error: null,
      }));
      navigate(PATHS.generation(response.task_id));
    } catch (error) {
      setSaveError(getActionErrorMessage(error, 'Could not regenerate this post.'));
    }
  };

  const regenerateCaption = async () => {
    setSaveError('');
    const title = getPostGenerationTitle(post);
    if (!title?.trim() || platforms.length === 0) {
      setSaveError('This post is missing a title or platform selection, so its caption cannot be regenerated.');
      return;
    }

    try {
      const request = {
        title: title.trim(),
        platforms,
        generate_image: false,
      };
      const response = await generatePost(request).unwrap();
      if (!response?.task_id) {
        throw new Error('The generation API did not return a task ID.');
      }

      dispatch(setGeneration({
        status: 'queued',
        taskId: response.task_id,
        stages: [
          { label: 'Caption generation', state: 'running' },
          { label: 'Image generation', state: 'done' },
          { label: 'Branding processing', state: 'queued' },
        ],
        request: {
          ...request,
          captionOnly: true,
          preservedImageUrl: imageUrl,
          publishMode: 'now',
          scheduledAt: null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        },
        result: null,
        error: null,
      }));
      navigate(PATHS.generation(response.task_id));
    } catch (error) {
      setSaveError(getActionErrorMessage(error, 'Could not regenerate this caption.'));
    }
  };


  // ─────────────────────────────────────────────
  // TAB CONFIGURATION
  // ─────────────────────────────────────────────

  const tabItems = platforms.map((platform) => ({
    value: platform,
    label:
      platform.charAt(0).toUpperCase() +
      platform.slice(1),
  }));


  // ─────────────────────────────────────────────
  // PAGE
  // ─────────────────────────────────────────────

  return (
    <>
      <PageHeader
        eyebrow="03 / Content creation · Generated → Draft"
        title="Give your idea its final shape."
        subtitle={
          `Post #${postId} · ${postTitle} · ` +
          `Edit each destination's caption before review.`
        }
        actions={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={regeneratePost} disabled={isRegenerating}>
              {isRegenerating ? 'Regenerating…' : 'Regenerate post'}
            </Button>
            <Button onClick={openBrandingEditor}>
              Open branding editor
            </Button>
          </div>
        }
      />


      <div className="grid gap-4 lg:grid-cols-3">

        {/* ─────────────────────────────────────
            LEFT: CONTENT EDITOR
        ───────────────────────────────────── */}

        <div className="lg:col-span-2">

          <Card title="Content editor">

            {saveError && (
              <Alert tone="danger" title="Could not complete action">
                {saveError}
              </Alert>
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


            <div className="mt-4 flex flex-wrap gap-2">

              <Button
                variant="ghost"
                disabled={isSaving}
                onClick={() => saveAndNavigate(PATHS.posts)}
              >
                Back to posts
              </Button>

              <Button
                variant="ghost"
                disabled={isSaving}
                onClick={() => saveAndNavigate(`/posts/${postId}/branding`)}
              >
                Edit branding
              </Button>

              <Button
                variant="ghost"
                disabled={isSaving || captionLengthInvalid}
                onClick={saveCaption}
              >
                {isSaving ? 'Saving…' : 'Save caption'}
              </Button>

              <Button
                variant="ghost"
                disabled={isSaving || isRegenerating}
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

        <div className="space-y-4">

          {/* MEDIA */}

          <Card title="Media and branding">

            {isValidImageUrl ? (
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

                </div>

              </div>
            ) : (
              <Alert
                tone="warning"
                title="No image available"
              >
                This post has no generated image.
                You can still publish a text-only post.
              </Alert>
            )}

          </Card>


          {/* STATUS */}

          <Card title="Post status">

            <ul className="space-y-3 text-sm">

              <li className="flex items-center justify-between gap-4">

                <span className="text-slate-600">
                  Status
                </span>

                <StatusBadge
                  status={postStatus}
                />

              </li>


              <li className="flex items-start justify-between gap-4">

                <span className="text-slate-600">
                  Platforms
                </span>

                <span className="text-right text-slate-800">

                  {platforms.length > 0
                    ? platforms.join(', ')
                    : 'None'}

                </span>

              </li>


              {scheduledAt && (
                <li className="flex items-start justify-between gap-4">

                  <span className="text-slate-600">
                    Scheduled
                  </span>

                  <span className="text-right text-xs text-slate-800">

                    {fmtLocal(scheduledAt)}

                  </span>

                </li>
              )}


              {post.id && (
                <li className="flex items-center justify-between gap-4">

                  <span className="text-slate-600">
                    Post ID
                  </span>

                  <span className="text-slate-800">
                    {post.id}
                  </span>

                </li>
              )}

            </ul>

          </Card>

        </div>

      </div>
    </>
  );
}
