
import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Sparkles, Upload, X, Check, CalendarClock, CalendarDays,
  Zap, ImagePlus, Clock3, Repeat2, ArrowRight, Layers3,
  WandSparkles, AlertCircle, Instagram, ChevronRight,
} from 'lucide-react';
import { format } from 'date-fns';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { FileUpload } from '../../../components/ui/FileUpload/FileUpload.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';

import { selectActiveBrand } from '../../brands/brandSlice.js';
import { useGetBrandSocialAccountsQuery } from '../../accounts/api.js';

import {
  useGeneratePostMutation,
  useUploadPostMediaMutation,
  useCreatePostMutation,
  useSubmitPostForApprovalMutation,
} from '../api.js';

import { setGeneration } from '../postsSlice.js';
import { PATHS } from '../../../routes/routePaths.js';
import { CaptionEditor } from '../components/CaptionEditor.jsx';
import {
  MAX_CAPTION_LENGTH,
  countCaptionCharacters,
} from '../captionUtils.js';
import { MAX_GENERATION_TITLE_LENGTH } from '../generationUtils.js';

const PLATFORMS = ['facebook', 'instagram', 'linkedin'];
const DEVICE_TIMEZONE =
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const cardStyle =
  'rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-lg hover:shadow-slate-200/40';

const fieldStyle =
  'input transition-all duration-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100';

function todayISO() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatIndianDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function parseIndianDate(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return '';

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) return '';

  return `${year}-${month}-${day}`;
}

function defaultTime() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}

function SectionHeading({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <h3 className="text-base font-bold tracking-tight text-slate-900">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

export function CreatePostPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const activeBrand = useSelector(selectActiveBrand);

  const [mode, setMode] = useState('ai');

  // Content
  const [title, setTitle] = useState('');
  const [direction, setDirection] = useState('');
  const [caption, setCaption] = useState('');
  const [generateImage, setGenerateImage] = useState(true);
  const [selectedAccountIds, setSelectedAccountIds] = useState([]);

  // Scheduling
  const [publishMode, setPublishMode] = useState('now');
  const [scheduledDate, setScheduledDate] = useState(todayISO());
  const [scheduledDateText, setScheduledDateText] = useState(
    () => formatIndianDate(todayISO())
  );
  const [scheduledTime, setScheduledTime] = useState(defaultTime());
  const datePickerRef = useRef(null);

  const [recurrenceType, setRecurrenceType] = useState('ONE_TIME');
  const [intervalDays, setIntervalDays] = useState('1');
  const [cronExpression, setCronExpression] = useState('');
  const [endDate, setEndDate] = useState('');
  const [maxOccurrences, setMaxOccurrences] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  // Manual post
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedMedia, setUploadedMedia] = useState(null);
  const [manualTitle, setManualTitle] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [serverError, setServerError] = useState('');

  const titleCharacterCount = countCaptionCharacters(title.trim());

  // Social accounts
  const {
    data: accountsData,
    isLoading: accountsLoading,
  } = useGetBrandSocialAccountsQuery(activeBrand?.id, {
    skip: !activeBrand?.id,
  });

  // API
  const [generatePost, { isLoading: generating }] =
    useGeneratePostMutation();

  const [uploadPostMedia] = useUploadPostMediaMutation();

  const [createPost, { isLoading: creating }] =
    useCreatePostMutation();
  const [submitPostForApproval, { isLoading: submitting }] = useSubmitPostForApprovalMutation();

  const isBusy = generating || creating || submitting || isUploading;

  // Account list
  const accounts = useMemo(() => {
    const result = [];

    PLATFORMS.forEach((platform) => {
      const accountList = accountsData?.accounts?.[platform] || [];

      if (!accountList.length) {
        result.push({
          id: platform,
          platform,
          accountId: null,
          label:
            platform === 'facebook'
              ? 'Facebook Page'
              : platform === 'instagram'
                ? 'Instagram Account'
                : 'LinkedIn',
          handle: 'Not connected',
          connected: false,
        });
      } else {
        accountList.forEach((acc) => {
          result.push({
            id: `${platform}-${acc.id}`,
            platform,
            accountId: acc.id,
            label: acc.name || acc.username || 'Account',
            handle: acc.page_id || acc.email || '',
            connected: Boolean(acc.connected),
          });
        });
      }
    });

    return result;
  }, [accountsData]);

  const selectedPlatforms = useMemo(() => {
    const platforms = new Set();

    accounts.forEach((account) => {
      if (
        account.accountId &&
        selectedAccountIds.includes(account.accountId)
      ) {
        platforms.add(account.platform);
      }
    });

    return [...platforms];
  }, [accounts, selectedAccountIds]);

  // Date and time
  const scheduledAtISO = useMemo(() => {
    if (publishMode === 'now') return new Date().toISOString();
    if (!scheduledDate || !scheduledTime) return null;

    try {
      const localDate = new Date(
        `${scheduledDate}T${scheduledTime}:00`
      );

      return Number.isNaN(localDate.getTime())
        ? null
        : localDate.toISOString();
    } catch {
      return null;
    }
  }, [publishMode, scheduledDate, scheduledTime]);

  const isPastDate = useMemo(() => {
    if (publishMode !== 'later' || !scheduledAtISO) return false;
    return new Date(scheduledAtISO).getTime() < Date.now();
  }, [publishMode, scheduledAtISO]);

  // Account selection
  const toggleAccount = (account) => {
    if (!account.connected || !account.accountId) return;

    setSelectedAccountIds((current) =>
      current.includes(account.accountId)
        ? current.filter((id) => id !== account.accountId)
        : [...current, account.accountId]
    );

    setServerError('');
  };

  const validatePlatforms = () => {
    if (!activeBrand?.id) {
      setServerError('No active brand. Please select a brand first.');
      return false;
    }

    if (!selectedAccountIds.length) {
      setServerError('Select at least one social account.');
      return false;
    }

    return true;
  };

  // Upload
  const handleFileUpload = async (file) => {
    setUploadError('');
    setUploadedFile(file);
    setIsUploading(true);

    try {
      const response = await uploadPostMedia(file).unwrap();
      setUploadedMedia(response);
    } catch (error) {
      const message =
        error?.data?.detail ||
        error?.error ||
        'Upload failed. Check file size/type.';

      setUploadError(message);
      setUploadedFile(null);
      setUploadedMedia(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveMedia = () => {
    setUploadedFile(null);
    setUploadedMedia(null);
    setUploadError('');
  };

  // AI generation
  const handleGenerateAI = async () => {
    setServerError('');

    if (!title.trim()) {
      setServerError('Please enter a topic / title.');
      return;
    }

    if (titleCharacterCount > MAX_GENERATION_TITLE_LENGTH) {
      setServerError(
        `Topic / title must be ${MAX_GENERATION_TITLE_LENGTH} characters or fewer.`
      );
      return;
    }

    if (!validatePlatforms()) return;

    if (publishMode === 'later' && !scheduledAtISO) {
      setServerError('Please select a valid publish date and time.');
      return;
    }

    if (publishMode === 'later' && isPastDate) {
      setServerError(
        'Selected time is in the past. Pick a future date/time.'
      );
      return;
    }

    const requestBody = {
      title: title.trim(),
      creative_direction: direction,
      platforms: [...selectedPlatforms],
      generate_image: Boolean(generateImage),
      ...(activeBrand?.id != null ? { brand_id: activeBrand.id } : {}),
    };

    const generationRequest = {
      ...requestBody,
      direction: direction.trim(),
      publishMode,
      scheduledAt: publishMode === 'later' ? scheduledAtISO : null,
      timezone: DEVICE_TIMEZONE,
    };

    try {
      const response = await generatePost(requestBody).unwrap();

      if (!response?.task_id) {
        throw new Error('Backend did not return a task_id.');
      }

      localStorage.setItem(
        `post-generation-title:${response.task_id}`,
        title.trim()
      );

      dispatch(
        setGeneration({
          status: 'queued',
          taskId: response.task_id,
          stages: [
            { label: 'Content generation', state: 'running' },
            { label: 'Image generation', state: 'queued' },
            { label: 'Branding processing', state: 'queued' },
          ],
          request: generationRequest,
        })
      );

      navigate(PATHS.generation(response.task_id));
    } catch (error) {
      let message = 'Failed to start AI generation.';

      if (error?.data?.detail) {
        message = Array.isArray(error.data.detail)
          ? error.data.detail
              .map(
                (detail) =>
                  `${detail.loc?.join('.')}: ${detail.msg}`
              )
              .join(' | ')
          : error.data.detail;
      } else if (error?.message) {
        message = error.message;
      }

      setServerError(message);
    }
  };

  // Manual post
  const handleCreateManualPost = async () => {
    setServerError('');
    setCreateSuccess('');

    if (!uploadedMedia?.url) {
      setServerError('Please upload an image or video first.');
      return;
    }

    if (
      countCaptionCharacters(caption.trim()) > MAX_CAPTION_LENGTH
    ) {
      setServerError(
        `Caption must be ${MAX_CAPTION_LENGTH} characters or fewer.`
      );
      return;
    }

    if (
      countCaptionCharacters(manualTitle.trim()) >
      MAX_GENERATION_TITLE_LENGTH
    ) {
      setServerError(
        `Post title must be ${MAX_GENERATION_TITLE_LENGTH} characters or fewer.`
      );
      return;
    }

    if (!validatePlatforms()) return;

    if (!scheduledAtISO) {
      setServerError('Please select a valid publish date and time.');
      return;
    }

    if (isPastDate) {
      setServerError(
        'Selected time is in the past. Pick a future date/time.'
      );
      return;
    }

    if (
      recurrenceType === 'EVERY_X_DAYS' &&
      (!Number.isInteger(Number(intervalDays)) ||
        Number(intervalDays) < 1)
    ) {
      setServerError(
        'Interval must be a whole number of at least 1 day.'
      );
      return;
    }

    if (recurrenceType === 'CRON' && !cronExpression.trim()) {
      setServerError('Enter a schedule pattern to continue.');
      return;
    }

    if (
      recurrenceType !== 'ONE_TIME' &&
      endDate &&
      endDate < scheduledDate
    ) {
      setServerError(
        'End date must be on or after the start date.'
      );
      return;
    }

    if (
      recurrenceType !== 'ONE_TIME' &&
      maxOccurrences &&
      (!Number.isInteger(Number(maxOccurrences)) ||
        Number(maxOccurrences) < 1)
    ) {
      setServerError(
        'The post limit must be a whole number of at least 1.'
      );
      return;
    }

    const payload = {
      ...(manualTitle.trim()
        ? { title: manualTitle.trim() }
        : {}),
      ...(caption.trim()
        ? { content_text: caption.trim() }
        : {}),
      media_url: uploadedMedia.url,
      platforms: [...selectedPlatforms],
      start_date: scheduledAtISO,
      end_date:
        recurrenceType !== 'ONE_TIME' && endDate
          ? new Date(`${endDate}T23:59:59`).toISOString()
          : null,
      recurrence_type: recurrenceType,
      timezone: DEVICE_TIMEZONE,
      brand_id: activeBrand.id,
      social_account_ids: selectedAccountIds,
      ...(recurrenceType === 'EVERY_X_DAYS'
        ? { interval_days: Number(intervalDays) }
        : {}),
      ...(recurrenceType === 'CRON'
        ? { cron_expression: cronExpression.trim() }
        : {}),
      ...(recurrenceType !== 'ONE_TIME' && maxOccurrences
        ? { max_occurrences: Number(maxOccurrences) }
        : {}),
    };

    let postWasCreated = false;
    try {
      const response = await createPost(payload).unwrap();
      postWasCreated = true;

      const createdPosts = Array.isArray(response?.upcoming_posts)
        ? response.upcoming_posts
        : response?.post ? [response.post] : response?.id ? [response] : [];
      const firstPostId = createdPosts[0]?.post_id ?? createdPosts[0]?.id;

      if (manualTitle.trim()) {
        response?.upcoming_posts?.forEach((post) => {
          const postId = post?.post_id ?? post?.id;

          if (postId) {
            try {
              localStorage.setItem(
                `post-generation-title:${postId}`,
                manualTitle.trim()
              );
            } catch {
              // Browser storage is optional.
            }
          }
        });
      }

      const postIds = createdPosts
        .map((post) => post?.post_id ?? post?.id)
        .filter((id) => id != null);
      await Promise.all(postIds.map((id) => submitPostForApproval({
        id,
        scheduled_at: createdPosts.find((post) => (post?.post_id ?? post?.id) === id)?.scheduled_at
          || createdPosts.find((post) => (post?.post_id ?? post?.id) === id)?.scheduled_for
          || createdPosts.find((post) => (post?.post_id ?? post?.id) === id)?.start_date
          || scheduledAtISO,
        timezone: DEVICE_TIMEZONE,
      }).unwrap()));

      if (recurrenceType !== 'ONE_TIME') {
        setCreateSuccess(
          'Post submitted for admin approval. Approved posts will publish on their scheduled dates.'
        );
      } else if (firstPostId) {
        navigate(PATHS.posts, {
          replace: true,
          state: { filter: 'awaiting_admin_approval' },
        });
      } else {
        navigate(PATHS.posts, { replace: true });
      }
    } catch (error) {
      let message = postWasCreated
        ? 'Post created, but it could not be submitted for admin approval. Please try again from your posts list.'
        : 'Failed to create post.';

      if (error?.data?.detail) {
        message = Array.isArray(error.data.detail)
          ? error.data.detail
              .map(
                (detail) =>
                  `${detail.loc?.join('.')}: ${detail.msg}`
              )
              .join(' | ')
          : error.data.detail;
      } else if (error?.message) {
        message = error.message;
      }

      setServerError(message);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow="03 / CONTENT CREATION"
        title="Create a new post."
        subtitle={
          activeBrand
            ? `Create engaging content for ${activeBrand.name}.`
            : 'Generate content with AI or upload your own media.'
        }
      />

      {/* Alerts */}
      {serverError && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-200">
          <Alert tone="danger" title="Could not create post">
            {serverError}
          </Alert>
        </div>
      )}

      {createSuccess && (
        <Alert tone="success" title="Automation created">
          {createSuccess}
        </Alert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-3">

        {/* LEFT CONTENT */}
        <div className="min-w-0 space-y-5 lg:col-span-2">

          {/* MODE SELECTOR */}
          <div className={`${cardStyle} p-2`}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setMode('ai');
                  setServerError('');
                }}
                className={`group relative flex items-center gap-4 overflow-hidden rounded-xl border p-4 text-left transition-all duration-200 ${
                  mode === 'ai'
                    ? 'border-indigo-300 bg-indigo-50/80 shadow-sm'
                    : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                    mode === 'ai'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                  }`}
                >
                  <Sparkles size={22} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    AI Generation
                    {mode === 'ai' && (
                      <Check size={15} className="text-indigo-600" />
                    )}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Generate captions and images with AI.
                  </span>
                </span>
                <ChevronRight
                  size={17}
                  className={`shrink-0 transition-transform duration-200 ${
                    mode === 'ai'
                      ? 'translate-x-0 text-indigo-600'
                      : '-translate-x-1 text-slate-300 group-hover:translate-x-0'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('manual');
                  setServerError('');
                }}
                className={`group relative flex items-center gap-4 overflow-hidden rounded-xl border p-4 text-left transition-all duration-200 ${
                  mode === 'manual'
                    ? 'border-indigo-300 bg-indigo-50/80 shadow-sm'
                    : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                    mode === 'manual'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                  }`}
                >
                  <Upload size={22} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    Upload My Media
                    {mode === 'manual' && (
                      <Check size={15} className="text-indigo-600" />
                    )}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Use your own image or video.
                  </span>
                </span>
                <ChevronRight
                  size={17}
                  className={`shrink-0 transition-transform duration-200 ${
                    mode === 'manual'
                      ? 'translate-x-0 text-indigo-600'
                      : '-translate-x-1 text-slate-300 group-hover:translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* AI FORM */}
          {mode === 'ai' && (
            <Card
              title="Post details"
              subtitle="Tell AI what you want to communicate."
              className="transition-shadow duration-200 hover:shadow-md"
            >
              <div className="space-y-5">
                <div>
                  <Input
                    label="Topic / title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g. The future of artificial intelligence"
                    error={
                      titleCharacterCount > MAX_GENERATION_TITLE_LENGTH
                        ? `Must be ${MAX_GENERATION_TITLE_LENGTH} characters or fewer.`
                        : undefined
                    }
                  />
                  <div className="mt-2 flex justify-end">
                    <span
                      className={`text-xs ${
                        titleCharacterCount > MAX_GENERATION_TITLE_LENGTH
                          ? 'font-semibold text-red-500'
                          : 'text-slate-400'
                      }`}
                    >
                      {titleCharacterCount} / {MAX_GENERATION_TITLE_LENGTH}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    className="block text-sm font-semibold text-slate-700"
                    htmlFor="creative-direction"
                  >
                    Creative direction
                    <span className="ml-2 font-normal text-slate-400">
                      Optional
                    </span>
                  </label>
                  <textarea
                    id="creative-direction"
                    rows={4}
                    className={`${fieldStyle} w-full resize-y`}
                    placeholder="Describe your preferred tone, audience, style or message..."
                    maxLength={1000}
                    value={direction}
                    onChange={(event) => setDirection(event.target.value)}
                  />
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Guide the AI towards your brand voice.</span>
                    <span>{direction.length}/1000</span>
                  </div>
                </div>

                <label className="group flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-50/40">
                  <input
                    type="checkbox"
                    checked={generateImage}
                    onChange={(event) =>
                      setGenerateImage(event.target.checked)
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100">
                    <ImagePlus size={19} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-slate-800">
                      Generate an image with AI
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Automatically create a visual for your post.
                    </span>
                  </span>
                  <Sparkles
                    size={17}
                    className="text-indigo-400 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110"
                  />
                </label>
              </div>
            </Card>
          )}

          {/* MANUAL UPLOAD */}
          {mode === 'manual' && (
            <Card
              title="Upload your media"
              subtitle="Add an image or video to your social media post."
              className="transition-shadow duration-200 hover:shadow-md"
            >
              <div className="space-y-4">
                {!uploadedMedia ? (
                  <>
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-4 transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-50/30 sm:p-6">
                      <FileUpload
                        label={
                          isUploading
                            ? 'Uploading your media…'
                            : 'Click or drag to upload'
                        }
                        onFile={handleFileUpload}
                        accept={{
                          'image/*': [
                            '.png',
                            '.jpg',
                            '.jpeg',
                            '.gif',
                            '.webp',
                          ],
                          'video/*': [
                            '.mp4',
                            '.mov',
                            '.avi',
                            '.mkv',
                          ],
                        }}
                        maxSize={650 * 1024 * 1024}
                      />
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <AlertCircle size={14} />
                      JPEG, PNG, GIF, WebP, MP4, MOV
                    </div>

                    {uploadError && (
                      <Alert tone="danger">{uploadError}</Alert>
                    )}
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
                      {uploadedMedia.resource_type === 'video' ? (
                        <video
                          src={uploadedMedia.url}
                          controls
                          className="max-h-[440px] w-full object-contain"
                        />
                      ) : (
                        <img
                          src={uploadedMedia.url}
                          alt="Uploaded media preview"
                          className="max-h-[440px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                        />
                      )}

                      <button
                        type="button"
                        onClick={handleRemoveMedia}
                        aria-label="Remove uploaded media"
                        className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-white text-red-500 shadow-lg transition-all duration-200 hover:scale-105 hover:bg-red-50 hover:text-red-600"
                      >
                        <X size={18} />
                      </button>

                      <div className="absolute bottom-3 left-3">
                        <span className="rounded-lg bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                          {uploadedMedia.resource_type === 'video'
                            ? 'Video preview'
                            : 'Image preview'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {uploadedMedia.format?.toUpperCase()}
                        </span>
                        {' · '}
                        {uploadedMedia.width} × {uploadedMedia.height}
                        {uploadedMedia.duration &&
                          ` · ${uploadedMedia.duration}s`}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveMedia}
                      >
                        <Upload size={15} />
                        Replace media
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* MANUAL POST DETAILS */}
          {mode === 'manual' && uploadedMedia && (
            <Card
              title="Post details"
              subtitle="Add a title and caption to your content."
            >
              <div className="space-y-5">
                <div>
                  <Input
                    label="Post title"
                    value={manualTitle}
                    onChange={(event) =>
                      setManualTitle(event.target.value)
                    }
                    placeholder="e.g. Machine learning internship"
                    maxLength={MAX_GENERATION_TITLE_LENGTH}
                  />
                  <div className="mt-1 text-right text-xs text-slate-400">
                    {countCaptionCharacters(manualTitle.trim())} /{' '}
                    {MAX_GENERATION_TITLE_LENGTH}
                  </div>
                </div>

                <div>
                  <h3 className="mb-1 text-sm font-semibold text-slate-800">
                    Caption
                    <span className="ml-2 font-normal text-slate-400">
                      Optional
                    </span>
                  </h3>
                  <p className="mb-3 text-xs text-slate-500">
                    Write a caption for your social media audience.
                  </p>
                  <CaptionEditor
                    rows={8}
                    placeholder="Write an engaging caption..."
                    value={caption}
                    onChange={setCaption}
                  />
                </div>
              </div>
            </Card>
          )}

          {/* SCHEDULING */}
          <Card
            title={mode === 'ai' ? 'Publishing time' : 'Schedule your post'}
            subtitle={
              mode === 'ai'
                ? 'Choose when your AI-generated post should be published.'
                : 'Publish once or automate your publishing schedule.'
            }
            className="transition-shadow duration-200 hover:shadow-md"
          >
            <div className="space-y-5">

              {/* Publishing options */}
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">
                  Choose when to publish
                </legend>

                <label
                  className={`group flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 ${
                    publishMode === 'now'
                      ? 'border-indigo-400 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white hover:border-indigo-200 hover:shadow-md'
                  }`}
                >
                  <input
                    type="radio"
                    name="publishMode"
                    value="now"
                    checked={publishMode === 'now'}
                    className="mt-1 h-4 w-4 accent-indigo-600"
                    onChange={() => setPublishMode('now')}
                  />

                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm transition-transform duration-200 group-hover:scale-105">
                    <Zap size={20} />
                  </span>

                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900">
                      {mode === 'ai'
                        ? 'As soon as it’s ready'
                        : 'Publish now'}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      {mode === 'ai'
                        ? 'Publish after generation finishes'
                        : 'Start publishing immediately'}
                    </span>
                  </span>
                </label>

                <label
                  className={`group flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 ${
                    publishMode === 'later'
                      ? 'border-indigo-400 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white hover:border-indigo-200 hover:shadow-md'
                  }`}
                >
                  <input
                    type="radio"
                    name="publishMode"
                    value="later"
                    checked={publishMode === 'later'}
                    className="mt-1 h-4 w-4 accent-indigo-600"
                    onChange={() => setPublishMode('later')}
                  />

                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm transition-transform duration-200 group-hover:scale-105">
                    <CalendarClock size={20} />
                  </span>

                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900">
                      Schedule for later
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Choose a future date and time
                    </span>
                  </span>
                </label>
              </fieldset>

              {/* Date and time */}
              {publishMode === 'later' && (
                <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 duration-200 sm:p-5">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">
                        Schedule details
                      </h4>
                      <p className="mt-1 text-xs text-slate-500">
                        Set your preferred publishing time.
                      </p>
                    </div>
                    <Badge tone="neutral">
                      <Clock3 size={12} className="mr-1 inline" />
                      Local time
                    </Badge>
                  </div>

                  <div className="mb-4 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs text-slate-500">
                    Timezone: <strong className="text-indigo-700">{DEVICE_TIMEZONE}</strong>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label
                        htmlFor="publish-date"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Publishing date
                      </label>

                      <div className="relative">
                        <input
                          id="publish-date"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          placeholder="DD/MM/YYYY"
                          className={`${fieldStyle} w-full pr-12`}
                          value={scheduledDateText}
                          onChange={(event) => {
                            const value = event.target.value;
                            setScheduledDateText(value);
                            setScheduledDate(parseIndianDate(value));
                          }}
                        />

                        <button
                          type="button"
                          aria-label="Choose date from calendar"
                          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                          onClick={() => {
                            if (datePickerRef.current?.showPicker) {
                              datePickerRef.current.showPicker();
                            } else {
                              datePickerRef.current?.click();
                            }
                          }}
                        >
                          <CalendarDays size={18} />
                        </button>

                        <input
                          ref={datePickerRef}
                          type="date"
                          tabIndex={-1}
                          aria-hidden="true"
                          className="pointer-events-none absolute h-px w-px opacity-0"
                          min={todayISO()}
                          value={scheduledDate}
                          onChange={(event) => {
                            setScheduledDate(event.target.value);
                            setScheduledDateText(
                              formatIndianDate(event.target.value)
                            );
                          }}
                        />
                      </div>

                      <p className="text-xs text-slate-400">
                        Format: DD/MM/YYYY
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="publish-time"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Publishing time
                      </label>
                      <input
                        id="publish-time"
                        type="time"
                        className={`${fieldStyle} w-full`}
                        value={scheduledTime}
                        onChange={(event) =>
                          setScheduledTime(event.target.value)
                        }
                      />
                      <p className="text-xs text-slate-400">
                        Your device's local time
                      </p>
                    </div>
                  </div>

                  {isPastDate && (
                    <div className="mt-4">
                      <Alert tone="warning">
                        Selected time is in the past. Pick a future date/time.
                      </Alert>
                    </div>
                  )}
                </div>
              )}

              {/* Recurrence */}
              {mode === 'manual' && (
                <div className="rounded-xl border border-slate-200 p-4 transition-colors duration-200 hover:border-indigo-200 sm:p-5">
                  <SectionHeading
                    icon={Repeat2}
                    title="Recurring schedule"
                    subtitle="Automate your content publishing."
                  />

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label
                        htmlFor="recurrence-type"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Publishing frequency
                      </label>
                      <select
                        id="recurrence-type"
                        className={`${fieldStyle} w-full`}
                        value={recurrenceType}
                        onChange={(event) =>
                          setRecurrenceType(event.target.value)
                        }
                      >
                        <option value="ONE_TIME">One time</option>
                        <option value="EVERY_X_DAYS">Every X days</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                        <option value="CRON">Custom schedule</option>
                      </select>
                    </div>

                    {recurrenceType === 'EVERY_X_DAYS' && (
                      <div className="space-y-2">
                        <label
                          htmlFor="interval-days"
                          className="block text-sm font-semibold text-slate-700"
                        >
                          Interval (days)
                        </label>
                        <input
                          id="interval-days"
                          type="number"
                          min="1"
                          step="1"
                          className={`${fieldStyle} w-full`}
                          value={intervalDays}
                          onChange={(event) =>
                            setIntervalDays(event.target.value)
                          }
                        />
                      </div>
                    )}

                    {recurrenceType === 'CRON' && (
                      <div className="space-y-2">
                        <label
                          htmlFor="cron-expression"
                          className="block text-sm font-semibold text-slate-700"
                        >
                          Schedule pattern
                        </label>
                        <input
                          id="cron-expression"
                          type="text"
                          className={`${fieldStyle} w-full`}
                          value={cronExpression}
                          onChange={(event) =>
                            setCronExpression(event.target.value)
                          }
                          placeholder="0 9 * * 1"
                        />
                        <p className="text-xs leading-5 text-slate-500">
                          Example: <strong>0 9 * * 1</strong> repeats every
                          Monday at 9:00 AM.
                        </p>
                      </div>
                    )}

                    {recurrenceType !== 'ONE_TIME' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <label
                            htmlFor="recurrence-end-date"
                            className="block text-sm font-semibold text-slate-700"
                          >
                            End date
                            <span className="ml-1 font-normal text-slate-400">
                              Optional
                            </span>
                          </label>
                          <input
                            id="recurrence-end-date"
                            type="date"
                            min={scheduledDate}
                            className={`${fieldStyle} w-full`}
                            value={endDate}
                            onChange={(event) =>
                              setEndDate(event.target.value)
                            }
                          />
                        </div>

                        <div className="space-y-2">
                          <label
                            htmlFor="max-occurrences"
                            className="block text-sm font-semibold text-slate-700"
                          >
                            Post limit
                            <span className="ml-1 font-normal text-slate-400">
                              Optional
                            </span>
                          </label>
                          <input
                            id="max-occurrences"
                            type="number"
                            min="1"
                            step="1"
                            className={`${fieldStyle} w-full`}
                            value={maxOccurrences}
                            onChange={(event) =>
                              setMaxOccurrences(event.target.value)
                            }
                            placeholder="e.g. 10"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Schedule confirmation */}
              {publishMode === 'later' &&
                scheduledAtISO &&
                !isPastDate && (
                  <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
                      <CalendarClock size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-indigo-950">
                        Scheduled for{' '}
                        {format(
                          new Date(scheduledAtISO),
                          'EEEE, d MMMM yyyy'
                        )}
                      </p>
                      <p className="mt-1 text-xs text-indigo-700">
                        {format(new Date(scheduledAtISO), 'h:mm a')}
                        {' · '}
                        {DEVICE_TIMEZONE}
                      </p>
                    </div>
                  </div>
                )}
            </div>
          </Card>

          {/* ACTIONS */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(PATHS.posts)}
              disabled={isBusy}
            >
              Cancel
            </Button>

            <div className="sm:ml-auto">
              {mode === 'ai' ? (
                <Button
                  type="button"
                  loading={generating}
                  onClick={handleGenerateAI}
                  disabled={isBusy || !activeBrand}
                >
                  <Sparkles size={16} />
                  {generating ? 'Starting...' : 'Generate with AI'}
                  {!generating && <ArrowRight size={16} />}
                </Button>
              ) : (
                <Button
                  type="button"
                  loading={creating}
                  onClick={handleCreateManualPost}
                  disabled={isBusy || !activeBrand}
                >
                  <Check size={16} />
                  {creating ? 'Creating...' : 'Create post'}
                  {!creating && <ArrowRight size={16} />}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - PUBLISHING DESTINATIONS */}
        <div className="min-w-0 lg:sticky lg:top-5">
          <Card
            title="Publishing destination"
            subtitle={
              activeBrand
                ? `Choose where to publish for ${activeBrand.name}.`
                : 'Select a brand to continue.'
            }
            className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow duration-200 hover:shadow-lg hover:shadow-slate-200/40"
          >
            {/* Brand indicator */}
            {activeBrand && (
              <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Layers3 size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Active brand
                  </p>
                  <p className="mt-1 truncate text-sm font-bold text-slate-800">
                    {activeBrand.name}
                  </p>
                </div>
                <Badge tone="success">Active</Badge>
              </div>
            )}

            {!activeBrand && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                No active brand. Please select a brand first.
              </div>
            )}

            {activeBrand && accountsLoading && (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-16 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            )}

            {activeBrand && !accountsLoading && (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Connected accounts
                  </h4>
                  <span className="text-xs font-medium text-slate-400">
                    {selectedAccountIds.length} selected
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {accounts.map((account) => {
                    const isSelected =
                      account.accountId &&
                      selectedAccountIds.includes(account.accountId);

                    return (
                      <li
                        key={account.id}
                        onClick={() => toggleAccount(account)}
                        aria-disabled={!account.connected}
                        aria-checked={Boolean(isSelected)}
                        role="checkbox"
                        tabIndex={account.connected ? 0 : -1}
                        onKeyDown={(event) => {
                          if (
                            account.connected &&
                            (event.key === 'Enter' || event.key === ' ')
                          ) {
                            event.preventDefault();
                            toggleAccount(account);
                          }
                        }}
                        className={`group flex min-w-0 items-center justify-between gap-2 rounded-xl border p-3 transition-all duration-200 ${
                          account.connected
                            ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2'
                            : 'cursor-not-allowed bg-slate-50/70'
                        } ${
                          isSelected
                            ? 'border-indigo-400 bg-indigo-50/70 shadow-sm shadow-indigo-100'
                            : account.connected
                              ? 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-slate-50 hover:shadow-md'
                              : 'border-slate-200/80 text-slate-500'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                              isSelected
                                ? 'bg-white text-indigo-600 shadow-sm'
                                : account.connected
                                  ? 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                                  : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            <PlatformIcon platform={account.platform} />
                          </span>

                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-bold ${
                                account.connected
                                  ? 'text-slate-800'
                                  : 'text-slate-500'
                              }`}
                            >
                              {account.label}
                            </p>
                            <p className="mt-1 text-[11px] capitalize text-slate-400">
                              {account.platform}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isSelected && (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white">
                              <Check size={14} strokeWidth={3} />
                            </span>
                          )}

                          <Badge
                            tone={
                              account.connected
                                ? isSelected
                                  ? 'success'
                                  : 'neutral'
                                : 'neutral'
                            }
                          >
                            {account.connected
                              ? isSelected
                                ? 'Selected'
                                : 'Ready'
                              : 'Offline'}
                          </Badge>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Selection summary */}
                {selectedAccountIds.length > 0 ? (
                  <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm">
                        <Check size={15} />
                      </span>
                      <p className="text-sm font-bold text-emerald-800">
                        Ready to publish
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-emerald-700">
                      {selectedAccountIds.length} social account
                      {selectedAccountIds.length !== 1 ? 's' : ''} selected.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    Select at least one connected account to continue.
                  </div>
                )}

                {/* Manage accounts */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    className="group flex w-full items-center justify-between rounded-lg py-2 text-sm font-semibold text-indigo-600 transition-colors duration-200 hover:text-indigo-800"
                    onClick={() => navigate(PATHS.accounts)}
                  >
                    <span>Manage social accounts</span>
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </button>
                </div>
              </>
            )}
          </Card>

          {/* HELPFUL NOTE */}
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <WandSparkles size={18} />
            </span>
            <div>
              <p className="text-xs font-bold text-slate-800">
                SocialDesk tip
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Select multiple connected accounts to publish your content
                across platforms.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
