import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Sparkles, Upload, X, Check, CalendarClock, CalendarDays, Zap } from 'lucide-react';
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
} from '../api.js';

import { setGeneration } from '../postsSlice.js';
import { PATHS } from '../../../routes/routePaths.js';
import { CaptionEditor } from '../components/CaptionEditor.jsx';
import { MAX_CAPTION_LENGTH, countCaptionCharacters } from '../captionUtils.js';
import { MAX_GENERATION_TITLE_LENGTH } from '../generationUtils.js';


const PLATFORMS = ['facebook', 'instagram', 'linkedin'];
const DEVICE_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';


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
  if (date.getFullYear() !== Number(year) || date.getMonth() !== Number(month) - 1 || date.getDate() !== Number(day)) return '';
  return `${year}-${month}-${day}`;
}


function defaultTime() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}


export function CreatePostPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // =========================================================
  // ACTIVE BRAND
  // =========================================================

  const activeBrand = useSelector(selectActiveBrand);

  // =========================================================
  // MODE
  // =========================================================

  const [mode, setMode] = useState('ai');

  // =========================================================
  // CONTENT
  // =========================================================

  const [title, setTitle] = useState('');
  const titleCharacterCount = countCaptionCharacters(title.trim());
  const [direction, setDirection] = useState('');
  const [caption, setCaption] = useState('');
  const [generateImage, setGenerateImage] = useState(true);

  // ⭐ User-selected social account IDs (for social_account_ids payload)
  const [selectedAccountIds, setSelectedAccountIds] = useState([]);

  // =========================================================
  // SCHEDULING
  // =========================================================

  const [publishMode, setPublishMode] = useState('now');
  const [scheduledDate, setScheduledDate] = useState(todayISO());
  const [scheduledDateText, setScheduledDateText] = useState(() => formatIndianDate(todayISO()));
  const [scheduledTime, setScheduledTime] = useState(defaultTime());
  const datePickerRef = useRef(null);
  const [recurrenceType, setRecurrenceType] = useState('ONE_TIME');
  const [intervalDays, setIntervalDays] = useState('1');
  const [cronExpression, setCronExpression] = useState('');
  const [endDate, setEndDate] = useState('');
  const [maxOccurrences, setMaxOccurrences] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  // =========================================================
  // MANUAL POST
  // =========================================================

  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedMedia, setUploadedMedia] = useState(null);
  const [manualTitle, setManualTitle] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // =========================================================
  // ERROR
  // =========================================================

  const [serverError, setServerError] = useState('');

  // =========================================================
  // SOCIAL ACCOUNTS (brand-scoped)
  // =========================================================

  const {
    data: accountsData,
    isLoading: accountsLoading,
  } = useGetBrandSocialAccountsQuery(activeBrand?.id, {
    skip: !activeBrand?.id,
  });

  // =========================================================
  // API
  // =========================================================

  const [
    generatePost,
    { isLoading: generating },
  ] = useGeneratePostMutation();

  const [uploadPostMedia] = useUploadPostMediaMutation();

  const [
    createPost,
    { isLoading: creating },
  ] = useCreatePostMutation();

  const isBusy = generating || creating || isUploading;

  // =========================================================
  // ACCOUNT LIST (backend returns arrays per platform)
  // =========================================================

  const accounts = useMemo(() => {
    const result = [];

    PLATFORMS.forEach((platform) => {
      const accountList = accountsData?.accounts?.[platform] || [];

      if (accountList.length === 0) {
        // Platform not connected — show disabled entry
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
        // Each account becomes a separate row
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

  // =========================================================
  // DERIVED selectedPlatforms (from selectedAccountIds)
  // =========================================================

  const selectedPlatforms = useMemo(() => {
    const platforms = new Set();

    accounts.forEach((acc) => {
      if (selectedAccountIds.includes(acc.accountId)) {
        platforms.add(acc.platform);
      }
    });

    return [...platforms];
  }, [accounts, selectedAccountIds]);

  // =========================================================
  // SCHEDULED DATE/TIME
  // =========================================================

  const scheduledAtISO = useMemo(() => {
    if (publishMode === 'now') {
      return new Date().toISOString();
    }

    if (!scheduledDate || !scheduledTime) return null;

    try {
      // Date/time inputs represent device-local time; convert that instant to UTC for the API.
      const localDate = new Date(`${scheduledDate}T${scheduledTime}:00`);

      if (Number.isNaN(localDate.getTime())) return null;
      return localDate.toISOString();
    } catch {
      return null;
    }
  }, [publishMode, scheduledDate, scheduledTime]);

  // =========================================================
  // CHECK PAST DATE
  // =========================================================

  const isPastDate = useMemo(() => {
    if (publishMode !== 'later' || !scheduledAtISO) return false;

    return new Date(scheduledAtISO).getTime() < Date.now();
  }, [publishMode, scheduledAtISO]);

  // =========================================================
  // TOGGLE ACCOUNT
  // =========================================================

  const toggleAccount = (account) => {
    if (!account.connected || !account.accountId) return;

    setSelectedAccountIds((current) =>
      current.includes(account.accountId)
        ? current.filter((id) => id !== account.accountId)
        : [...current, account.accountId]
    );

    setServerError('');
  };

  // =========================================================
  // VALIDATE
  // =========================================================

  const validatePlatforms = () => {
    if (!activeBrand?.id) {
      setServerError('No active brand. Please select a brand first.');
      return false;
    }

    if (selectedAccountIds.length === 0) {
      setServerError('Select at least one social account.');
      return false;
    }

    return true;
  };

  // =========================================================
  // UPLOAD MEDIA
  // =========================================================

  const handleFileUpload = async (file) => {
    setUploadError('');
    setUploadedFile(file);
    setIsUploading(true);

    try {
      const response = await uploadPostMedia(file).unwrap();

      console.log('[upload] success:', response);
      setUploadedMedia(response);
    } catch (error) {
      console.error('[upload] error:', error);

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

  // =========================================================
  // REMOVE MEDIA
  // =========================================================

  const handleRemoveMedia = () => {
    setUploadedFile(null);
    setUploadedMedia(null);
    setUploadError('');
  };

  // =========================================================
  // AI GENERATION
  // =========================================================

  const handleGenerateAI = async () => {
    setServerError('');

    if (!title.trim()) {
      setServerError('Please enter a topic / title.');
      return;
    }

    if (titleCharacterCount > MAX_GENERATION_TITLE_LENGTH) {
      setServerError(`Topic / title must be ${MAX_GENERATION_TITLE_LENGTH} characters or fewer.`);
      return;
    }

    if (!validatePlatforms()) return;

    if (publishMode === 'later' && !scheduledAtISO) {
      setServerError('Please select a valid publish date and time.');
      return;
    }

    if (publishMode === 'later' && isPastDate) {
      setServerError('Selected time is in the past. Pick a future date/time.');
      return;
    }

    const requestBody = {
      title: title.trim(),
      creative_direction: direction,
      platforms: [...selectedPlatforms],
      generate_image: Boolean(generateImage),
    };
    const generationRequest = {
      ...requestBody,
      direction: direction.trim(),
      publishMode,
      scheduledAt: publishMode === 'later' ? scheduledAtISO : null,
      timezone: DEVICE_TIMEZONE,
    };

    console.log(
      '[generate] request body:',
      JSON.stringify(requestBody, null, 2)
    );

    try {
      const response = await generatePost(requestBody).unwrap();

      console.log('[generate] success:', response);

      if (!response?.task_id) {
        throw new Error('Backend did not return a task_id.');
      }

      localStorage.setItem(`post-generation-title:${response.task_id}`, title.trim());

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
      console.error('[generate] error:', error);

      let message = 'Failed to start AI generation.';

      if (error?.data?.detail) {
        message = Array.isArray(error.data.detail)
          ? error.data.detail
              .map((detail) => `${detail.loc?.join('.')}: ${detail.msg}`)
              .join(' | ')
          : error.data.detail;
      } else if (error?.message) {
        message = error.message;
      }

      setServerError(message);
    }
  };

  // =========================================================
  // MANUAL CREATE POST
  // =========================================================

  const handleCreateManualPost = async () => {
    setServerError('');
    setCreateSuccess('');

    if (!uploadedMedia?.url) {
      setServerError('Please upload an image or video first.');
      return;
    }

    if (countCaptionCharacters(caption.trim()) > MAX_CAPTION_LENGTH) {
      setServerError(`Caption must be ${MAX_CAPTION_LENGTH} characters or fewer.`);
      return;
    }

    if (countCaptionCharacters(manualTitle.trim()) > MAX_GENERATION_TITLE_LENGTH) {
      setServerError(`Post title must be ${MAX_GENERATION_TITLE_LENGTH} characters or fewer.`);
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

    if (recurrenceType === 'EVERY_X_DAYS' && (!Number.isInteger(Number(intervalDays)) || Number(intervalDays) < 1)) {
      setServerError('Interval must be a whole number of at least 1 day.');
      return;
    }
    if (recurrenceType === 'CRON' && !cronExpression.trim()) {
      setServerError('Enter a schedule pattern to continue.');
      return;
    }
    if (recurrenceType !== 'ONE_TIME' && endDate && endDate < scheduledDate) {
      setServerError('End date must be on or after the start date.');
      return;
    }
    if (recurrenceType !== 'ONE_TIME' && maxOccurrences && (!Number.isInteger(Number(maxOccurrences)) || Number(maxOccurrences) < 1)) {
      setServerError('The post limit must be a whole number of at least 1.');
      return;
    }

    const payload = {
      ...(manualTitle.trim() ? { title: manualTitle.trim() } : {}),
      ...(caption.trim() ? { content_text: caption.trim() } : {}),
      media_url: uploadedMedia.url,
      platforms: [...selectedPlatforms],
      start_date: scheduledAtISO,
      end_date: recurrenceType !== 'ONE_TIME' && endDate ? new Date(`${endDate}T23:59:59`).toISOString() : null,
      recurrence_type: recurrenceType,
      timezone: DEVICE_TIMEZONE,

      // ⭐ Brand context
      brand_id: activeBrand.id,
      social_account_ids: selectedAccountIds,
      ...(recurrenceType === 'EVERY_X_DAYS' ? { interval_days: Number(intervalDays) } : {}),
      ...(recurrenceType === 'CRON' ? { cron_expression: cronExpression.trim() } : {}),
      ...(recurrenceType !== 'ONE_TIME' && maxOccurrences ? { max_occurrences: Number(maxOccurrences) } : {}),
    };

    console.log(
      '[manual post] request body:',
      JSON.stringify(payload, null, 2)
    );

    try {
      const response = await createPost(payload).unwrap();

      console.log('[manual post] created:', response);

      const firstPostId = response?.upcoming_posts?.[0]?.post_id;

      if (manualTitle.trim()) {
        response?.upcoming_posts?.forEach((post) => {
          const postId = post?.post_id ?? post?.id;
          if (postId) {
            try {
              localStorage.setItem(`post-generation-title:${postId}`, manualTitle.trim());
            } catch {
              // The API payload still carries the title if browser storage is unavailable.
            }
          }
        });
      }

      if (recurrenceType !== 'ONE_TIME') {
        setCreateSuccess('Recurring post automation created successfully.');
      } else if (firstPostId) {
        navigate(`/posts/${firstPostId}/edit`, { replace: true });
      } else {
        navigate(PATHS.posts, { replace: true });
      }
    } catch (error) {
      console.error('[manual post] error:', error);

      let message = 'Failed to create post.';

      if (error?.data?.detail) {
        message = Array.isArray(error.data.detail)
          ? error.data.detail
              .map((detail) => `${detail.loc?.join('.')}: ${detail.msg}`)
              .join(' | ')
          : error.data.detail;
      } else if (error?.message) {
        message = error.message;
      }

      setServerError(message);
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <>
      <PageHeader
        eyebrow="03 / Content creation"
        title="Create a new post."
        subtitle={
          activeBrand
            ? `Creating for ${activeBrand.name}`
            : 'Use AI to generate content, or upload your own media.'
        }
      />

      {serverError && (
        <div className="mb-4">
          <Alert tone="danger" title="Could not create post">
            {serverError}
          </Alert>
        </div>
      )}
      {createSuccess && <div className="mb-4"><Alert tone="success" title="Automation created">{createSuccess}</Alert></div>}

      <div className="grid items-start gap-5 lg:grid-cols-3">

        {/* =====================================================
            LEFT SIDE
        ====================================================== */}

        <div className="space-y-4 lg:col-span-2">

          {/* MODE SELECTOR */}

          <Card>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setMode('ai');
                  setServerError('');
                }}
                className={`flex flex-1 items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${
                  mode === 'ai'
                    ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200'
                    : 'border-slate-200 bg-white hover:border-brand-300'
                }`}
              >
                <Sparkles
                  size={20}
                  className={
                    mode === 'ai' ? 'text-brand-600' : 'text-slate-400'
                  }
                />
                <div>
                  <div
                    className={`text-sm font-semibold ${
                      mode === 'ai' ? 'text-brand-900' : 'text-slate-800'
                    }`}
                  >
                    AI Generation
                  </div>
                  <div className="text-xs text-slate-500">
                    AI creates image + caption
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('manual');
                  setServerError('');
                }}
                className={`flex flex-1 items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${
                  mode === 'manual'
                    ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200'
                    : 'border-slate-200 bg-white hover:border-brand-300'
                }`}
              >
                <Upload
                  size={20}
                  className={
                    mode === 'manual' ? 'text-brand-600' : 'text-slate-400'
                  }
                />
                <div>
                  <div
                    className={`text-sm font-semibold ${
                      mode === 'manual' ? 'text-brand-900' : 'text-slate-800'
                    }`}
                  >
                    Upload My Media
                  </div>
                  <div className="text-xs text-slate-500">
                    Your own image or video
                  </div>
                </div>
              </button>
            </div>
          </Card>

          {/* AI MODE */}

          {mode === 'ai' && (
            <Card title="Post details">
              <div className="space-y-4">
                <Input
                  label="Topic / title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Enter a topic or title"
                  error={titleCharacterCount > MAX_GENERATION_TITLE_LENGTH
                    ? `Must be ${MAX_GENERATION_TITLE_LENGTH} characters or fewer.`
                    : undefined}
                />
                <p className="-mt-3 text-xs text-slate-500">
                  {titleCharacterCount} / {MAX_GENERATION_TITLE_LENGTH} characters
                </p>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">
                    Creative direction — optional
                  </label>
                  <textarea
                    rows={3}
                    className="input"
                    placeholder="Make AI approachable for curious professionals…"
                    maxLength={1000}
                    value={direction}
                    onChange={(event) => setDirection(event.target.value)}
                  />
                  <p className="text-xs text-slate-500" aria-live="polite">
                    {direction.length} / 1000 characters
                  </p>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={generateImage}
                    onChange={(event) => setGenerateImage(event.target.checked)}
                  />
                  Generate an image with AI
                </label>
              </div>
            </Card>
          )}

          {/* MANUAL MODE - UPLOAD */}

          {mode === 'manual' && (
            <Card title="Upload your media">
              <div className="space-y-4">
                {!uploadedMedia ? (
                  <>
                    <FileUpload
                      label={isUploading ? 'Uploading…' : 'Click or drag to upload'}
                      onFile={handleFileUpload}
                      accept={{
                        'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
                        'video/*': ['.mp4', '.mov', '.avi', '.mkv'],
                      }}
                      maxSize={650 * 1024 * 1024}
                    />

                    <div className="text-xs text-slate-500">
                      Supported: JPEG, PNG, GIF, WebP, MP4, MOV
                    </div>

                    {uploadError && <Alert tone="danger">{uploadError}</Alert>}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="relative overflow-hidden rounded-xl border border-slate-200">
                      {uploadedMedia.resource_type === 'video' ? (
                        <video
                          src={uploadedMedia.url}
                          controls
                          className="w-full"
                        />
                      ) : (
                        <img
                          src={uploadedMedia.url}
                          alt="uploaded"
                          className="w-full"
                        />
                      )}

                      <button
                        type="button"
                        onClick={handleRemoveMedia}
                        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-red-600 text-white shadow-lg hover:bg-red-700"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="text-xs text-slate-500">
                      Uploaded: {uploadedMedia.format?.toUpperCase()}
                      {' · '}
                      {uploadedMedia.width}×{uploadedMedia.height}
                      {uploadedMedia.duration && ` · ${uploadedMedia.duration}s`}
                    </div>

                    <Button variant="ghost" size="sm" onClick={handleRemoveMedia}>
                      Replace media
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* MANUAL MODE - CAPTION */}

          {mode === 'manual' && uploadedMedia && (
            <Card title="Post details">
              <div className="mb-5">
                <Input
                  label="Post title (optional)"
                  value={manualTitle}
                  onChange={(event) => setManualTitle(event.target.value)}
                  placeholder="e.g. Machine learning internship"
                  maxLength={MAX_GENERATION_TITLE_LENGTH}
                />
                <p className="mt-1 text-xs text-slate-500">
                  {countCaptionCharacters(manualTitle.trim())} / {MAX_GENERATION_TITLE_LENGTH} characters
                </p>
              </div>
              <h3 className="mb-3 text-sm font-medium text-slate-700">Caption <span className="font-normal text-slate-500">(optional)</span></h3>
              <p className="mb-3 text-sm text-slate-500">
                Add a caption if you want. You can create the post without one.
              </p>
              <CaptionEditor
                rows={8}
                placeholder="Write a caption (optional)..."
                value={caption}
                onChange={setCaption}
              />
            </Card>
          )}

          {/* SCHEDULING */}

          <Card
            title={mode === 'ai' ? 'Publishing time' : 'Schedule your post'}
            subtitle={mode === 'ai'
              ? 'Choose when your AI-generated post should be published.'
              : 'Publish once or set a recurring schedule for this post.'}
          >
            <div className="space-y-4">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Choose when to publish</legend>
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-4 transition ${
                    publishMode === 'now'
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="publishMode"
                    value="now"
                    checked={publishMode === 'now'}
                    className="h-4 w-4 shrink-0 accent-indigo-600"
                    onChange={() => setPublishMode('now')}
                  />
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm">
                    <Zap size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {mode === 'ai' ? 'As soon as it’s ready' : 'Publish now'}
                    </div>
                    <div className="mt-0.5 text-xs leading-5 text-slate-500">
                      {mode === 'ai' ? 'Publish after generation finishes' : 'Start publishing immediately'}
                    </div>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-4 transition ${
                    publishMode === 'later'
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="publishMode"
                    value="later"
                    checked={publishMode === 'later'}
                    className="h-4 w-4 shrink-0 accent-indigo-600"
                    onChange={() => setPublishMode('later')}
                  />
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm">
                    <CalendarClock size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      Choose a date and time
                    </div>
                    <div className="mt-0.5 text-xs leading-5 text-slate-500">
                      Set a future time to publish
                    </div>
                  </div>
                </label>
              </fieldset>

              {publishMode === 'later' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">Schedule details</h4>
                      <p className="mt-0.5 text-xs text-slate-500">Times are shown in your local timezone.</p>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">{DEVICE_TIMEZONE}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="publish-date" className="block text-sm font-medium text-slate-700">
                      Date
                    </label>
                    <div className="relative">
                      <input
                        id="publish-date"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="DD/MM/YYYY"
                        aria-describedby="publish-date-format"
                        className="input pr-12"
                        value={scheduledDateText}
                        onChange={(event) => {
                          const value = event.target.value;
                          setScheduledDateText(value);
                          setScheduledDate(parseIndianDate(value));
                        }}
                      />
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                        aria-label="Choose date from calendar"
                        onClick={() => {
                          if (datePickerRef.current?.showPicker) datePickerRef.current.showPicker();
                          else datePickerRef.current?.click();
                        }}
                      >
                        <CalendarDays size={17} aria-hidden="true" />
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
                          setScheduledDateText(formatIndianDate(event.target.value));
                        }}
                      />
                    </div>
                    <p id="publish-date-format" className="text-xs text-slate-500">Enter date as DD/MM/YYYY</p>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="publish-time" className="block text-sm font-medium text-slate-700">
                      Time
                    </label>
                    <input
                      id="publish-time"
                      type="time"
                      className="input"
                      value={scheduledTime}
                      onChange={(event) => setScheduledTime(event.target.value)}
                    />
                  </div>

                  {isPastDate && (
                    <div className="sm:col-span-2">
                      <Alert tone="warning">
                        Selected time is in the past. Pick a future date/time.
                      </Alert>
                    </div>
                  )}
                  </div>
                </div>
              )}

              {mode === 'manual' && (
                <div className="space-y-4 rounded-lg border border-slate-200 p-4">
                  <div className="space-y-1">
                    <label htmlFor="recurrence-type" className="block text-sm font-medium text-slate-700">Recurrence</label>
                    <select id="recurrence-type" className="input" value={recurrenceType} onChange={(event) => setRecurrenceType(event.target.value)}>
                      <option value="ONE_TIME">One time</option>
                      <option value="EVERY_X_DAYS">Every X days</option>
                      <option value="WEEKLY">Weekly</option>
                      <option value="MONTHLY">Monthly</option>
                      <option value="CRON">Custom schedule</option>
                    </select>
                  </div>
                  {recurrenceType === 'EVERY_X_DAYS' && (
                    <div className="space-y-1">
                      <label htmlFor="interval-days" className="block text-sm font-medium text-slate-700">Interval (days)</label>
                      <input id="interval-days" type="number" min="1" step="1" className="input" value={intervalDays} onChange={(event) => setIntervalDays(event.target.value)} />
                    </div>
                  )}
                  {recurrenceType === 'CRON' && (
                    <div className="space-y-1">
                      <label htmlFor="cron-expression" className="block text-sm font-medium text-slate-700">Schedule pattern</label>
                      <input id="cron-expression" type="text" className="input" value={cronExpression} onChange={(event) => setCronExpression(event.target.value)} placeholder="0 9 * * 1" />
                      <p className="text-xs text-slate-500">Enter minute, hour, day, month, and weekday. For example, <span className="font-medium text-slate-600">0 9 * * 1</span> repeats every Monday at 9:00 AM.</p>
                    </div>
                  )}
                  {recurrenceType !== 'ONE_TIME' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label htmlFor="recurrence-end-date" className="block text-sm font-medium text-slate-700">End date (optional)</label>
                        <input id="recurrence-end-date" type="date" min={scheduledDate} className="input" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="max-occurrences" className="block text-sm font-medium text-slate-700">Post limit (optional)</label>
                        <input id="max-occurrences" type="number" min="1" step="1" className="input" value={maxOccurrences} onChange={(event) => setMaxOccurrences(event.target.value)} placeholder="For example, 10" />
                        <p className="text-xs text-slate-500">Leave blank if you don’t want to set a post limit.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {publishMode === 'later' && scheduledAtISO && !isPastDate && (
                <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3">
                  <CalendarClock size={18} className="mt-0.5 shrink-0 text-indigo-600" aria-hidden="true" />
                  <div className="text-sm">
                    <p className="font-semibold text-indigo-950">Scheduled for {format(new Date(scheduledAtISO), 'EEEE, d MMMM yyyy')}</p>
                    <p className="mt-0.5 text-indigo-800">{format(new Date(scheduledAtISO), 'h:mm a')} <span className="text-indigo-600">· {DEVICE_TIMEZONE}</span></p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* ACTIONS */}

          <div className="flex gap-2">
            {mode === 'ai' ? (
              <Button
                type="button"
                onClick={handleGenerateAI}
                disabled={isBusy || !activeBrand}
              >
                {generating ? 'Starting…' : 'Generate with AI'}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleCreateManualPost}
                disabled={isBusy || !activeBrand}
              >
                {creating ? 'Creating…' : 'Create post'}
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(PATHS.posts)}
              disabled={isBusy}
            >
              Cancel
            </Button>
          </div>

        </div>

        {/* =====================================================
            RIGHT SIDE - DESTINATIONS
        ====================================================== */}

        <div>
          <Card
            title="Publishing destination"
            className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/40 lg:sticky lg:top-6"
            subtitle={
              activeBrand
                ? `Select accounts for ${activeBrand.name}`
                : 'Select accounts to publish to.'
            }
          >
            {!activeBrand && (
              <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                ⚠️ No active brand. Please select a brand first.
              </div>
            )}

            {activeBrand && accountsLoading && (
              <div className="text-sm text-slate-500">
                Loading accounts…
              </div>
            )}

            {activeBrand && !accountsLoading && (
              <>
                <ul className="space-y-3">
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
                          if (account.connected && (event.key === 'Enter' || event.key === ' ')) {
                            event.preventDefault();
                            toggleAccount(account);
                          }
                        }}
                        className={`group flex min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-all duration-200 ${
                          account.connected
                            ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2'
                            : 'cursor-not-allowed bg-slate-50/70'
                        } ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-50/80 shadow-sm shadow-indigo-100 ring-2 ring-indigo-100'
                            : account.connected
                              ? 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-slate-50/80 hover:shadow-md hover:shadow-slate-200/50'
                              : 'border-slate-200/80 text-slate-500'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isSelected ? 'bg-white text-indigo-600 shadow-sm' : account.connected ? 'bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                            <PlatformIcon platform={account.platform} />
                          </span>
                          <div className="min-w-0">
                            <div className={`font-semibold leading-5 ${account.connected ? 'text-slate-900' : 'text-slate-500'}`}>
                              {account.label}
                            </div>
                            <div className="mt-0.5 break-words text-xs leading-5 text-slate-500 capitalize">
                              {account.platform}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isSelected && (
                            <Check size={16} strokeWidth={2.5} className="text-indigo-600" />
                          )}
                          <Badge
                            tone={account.connected ? 'success' : 'neutral'}
                          >
                            {account.connected
                              ? isSelected
                                ? 'Selected'
                                : 'Ready'
                              : 'Disconnected'}
                          </Badge>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {selectedAccountIds.length > 0 && (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-4 py-3 text-sm font-medium text-indigo-700">
                    {selectedAccountIds.length} account
                    {selectedAccountIds.length !== 1 ? 's' : ''} selected
                    <span className="text-xs font-normal text-indigo-500">Ready to publish</span>
                  </div>
                )}

                {selectedAccountIds.length === 0 && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    ⚠️ Select at least one account
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4 text-sm text-slate-500">
                  Need to connect?{' '}
                  <button
                    type="button"
                    className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                    onClick={() => navigate(PATHS.accounts)}
                  >
                    Manage accounts →
                  </button>
                </div>
              </>
            )}
          </Card>
        </div>

      </div>
    </>
  );
}
