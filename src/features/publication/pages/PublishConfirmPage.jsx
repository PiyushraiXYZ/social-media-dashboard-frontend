
import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';

import { useGetPostQuery } from '../../posts/api.js';
import { useSubmitPostForApprovalMutation } from '../../posts/api.js';
import { PublishedTargetLinks } from '../../posts/components/PublishedTargetLinks.jsx';
import { usePublishPostMutation } from '../api.js';
import { isPostOwnedByUser } from '../../posts/postOwnership.js';

import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';
import { getPostGenerationTitle } from '../../posts/generationUtils.js';

import {
  Check,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileText,
  Globe2,
  Image as ImageIcon,
  LoaderCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';

function getDisplayTitle(post, postId) {
  const title = [
    post?.title,
    post?.generation_title,
    post?.original_title,
    post?.topic,
  ].find(
    (value) =>
      typeof value === 'string' &&
      value.trim() &&
      value.trim().toLowerCase() !== 'untitled'
  );

  if (title) return title.trim();

  try {
    const savedTitle = localStorage.getItem(
      `post-generation-title:${postId}`
    );

    if (savedTitle?.trim()) return savedTitle.trim();
  } catch {
    // Continue with title fields returned by the API.
  }

  const generatedTitle = getPostGenerationTitle(post);

  return generatedTitle &&
    generatedTitle.toLowerCase() !== 'untitled'
    ? generatedTitle
    : 'Your post';
}

function getFriendlyStatus(status) {
  const value = String(status || '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  if (['failed', 'failure'].includes(value)) return 'Previous attempt failed';
  if (['posted', 'published', 'publication_success'].includes(value)) return 'Published';
  if (['posting', 'publishing', 'in_progress'].includes(value)) return 'Publishing';
  if (value.includes('approval')) return 'Awaiting admin approval';
  if (value === 'draft') return 'Draft';
  if (value === 'scheduled') return 'Scheduled';

  return 'Ready to publish';
}

function formatSchedule(value) {
  const date = parseServerDate(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function platformName(platform) {
  const names = {
    linkedin: 'LinkedIn',
    instagram: 'Instagram',
    facebook: 'Facebook',
  };

  const value = String(platform || '').toLowerCase();

  return (
    names[value] ||
    (value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Social channel')
  );
}

const panelClass =
  'rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-100/30';

const detailLabelClass =
  'text-[11px] font-semibold uppercase tracking-wider text-slate-400';

export function PublishConfirmPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useSelector((state) => state.auth?.user);

  const [serverError, setServerError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const cancelPublishing = () => {
    navigate(
      PATHS.posts,
      location.state?.returnToDrafts
        ? { state: { filter: 'draft' } }
        : undefined
    );
  };

  const {
    data: post,
    isLoading,
    isError,
    error,
  } = useGetPostQuery(postId);

  const [submitPost, { isLoading: publishing }] = useSubmitPostForApprovalMutation();
  const [publishNow, { isLoading: publishingNow }] = usePublishPostMutation();
  const isPublishing = publishing || publishingNow;
  const postCreatorRole = String(post?.creator_role || post?.creator?.role || post?.created_by?.role || '').toLowerCase();
  const isAdminCreator = postCreatorRole
    ? postCreatorRole === 'admin'
    : String(currentUser?.role || '').toLowerCase() === 'admin'
      && isPostOwnedByUser(post, currentUser);

  const handlePublish = async () => {
    setServerError('');

    try {
      if (isAdminCreator) {
        await publishNow(postId).unwrap();
        navigate(`/publish/${postId}/progress`, { replace: true });
      } else {
        await submitPost({ id: postId, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }).unwrap();
        setSubmitted(true);
      }
    } catch (err) {
      let message = isAdminCreator ? 'Could not publish this post.' : 'Could not submit this post for admin approval.';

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
          eyebrow="06 / Publication"
          title="Preparing your post"
          subtitle="Loading your final publication details."
        />

        <Card className={panelClass}>
          <Skeleton rows={4} />
        </Card>
      </>
    );
  }

  if (isError) {
    return (
      <>
        <PageHeader
          eyebrow="06 / Publication"
          title="Confirm publishing"
          subtitle="We couldn't retrieve your post details."
        />

        <Alert tone="danger" title="Could not load post">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>

        <div className="mt-4">
          <Button variant="ghost" onClick={cancelPublishing}>
            <ArrowLeft size={15} className="mr-2" />
            Back to posts
          </Button>
        </div>
      </>
    );
  }

  const platforms = post?.platforms || [];
  const displayTitle = getDisplayTitle(post, postId);

  const failedPreviously = ['failed', 'failure'].includes(
    String(post?.status || '').toLowerCase()
  );
  const alreadyPublished = ['posted', 'published', 'publication_success'].includes(
    String(post?.status || '').toLowerCase()
  );

  const statusLabel = getFriendlyStatus(post?.status);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="06 / Publication"
          title="Review & submit"
          subtitle="An admin will review this post before it goes live."
      />

      {/* HORIZONTAL WORKFLOW */}

      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:px-5">
        <div className="flex items-center justify-between gap-2">
          {[
            { label: 'Create', step: 1, icon: FileText },
            { label: 'Review', step: 2, icon: CheckCircle2 },
            { label: 'Publish', step: 3, icon: Send },
          ].map(({ label, step, icon: Icon }, index) => (
            <div
              key={label}
              className="flex min-w-0 flex-1 items-center"
            >
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-all duration-200 ${
                    step <= 2
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {step === 1 ? (
                    <Check size={15} strokeWidth={2.5} />
                  ) : (
                    <Icon size={15} />
                  )}
                </div>

                <div className="min-w-0">
                  <p
                    className={`truncate text-xs font-semibold sm:text-sm ${
                      step === 2
                        ? 'text-indigo-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {label}
                  </p>
                  <p className="hidden text-[10px] text-slate-400 sm:block">
                    {step === 1
                      ? 'Completed'
                      : step === 2
                        ? 'Current step'
                        : 'Next step'}
                  </p>
                </div>
              </div>

              {index !== 2 && (
                <div className="mx-2 h-px min-w-3 flex-1 bg-slate-200 sm:mx-4" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ERROR */}

      {serverError && (
        <div className="animate-in fade-in duration-200">
          <Alert tone="danger" title={isAdminCreator ? 'Could not publish post' : 'Could not submit post'}>
            {serverError}
          </Alert>
        </div>
      )}

      {submitted && !isAdminCreator && (
        <Alert tone="success" title="Submitted for admin approval">
          This post will publish as soon as an admin approves it.
        </Alert>
      )}

      {/* MAIN CONTENT */}

      <div className="grid items-start gap-4 lg:grid-cols-3">

        {/* POST PREVIEW */}

        <div className="min-w-0 lg:col-span-2">
          <Card
            title="Post preview"
            subtitle="This is how your content will appear before publishing."
            className={panelClass}
          >
            <div className="space-y-4">

              {/* POST TITLE AND STATUS */}

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <FileText size={17} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-5 text-slate-900">
                      {displayTitle}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Generated content
                    </p>
                  </div>
                </div>

                <Badge
                  tone={failedPreviously ? 'danger' : 'info'}
                >
                  {statusLabel}
                </Badge>
              </div>

              {/* MEDIA */}

              {post?.media_url ? (
                <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={post.media_url}
                    alt="Publication media"
                    className="mx-auto max-h-[440px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/[0.02]" />
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 transition-colors duration-200 hover:border-indigo-200 hover:bg-indigo-50/30">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-400 shadow-sm">
                    <ImageIcon size={18} />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Text-only post
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      No media attached to this publication.
                    </p>
                  </div>
                </div>
              )}

              {/* CAPTION */}

              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 transition-colors duration-200 hover:border-indigo-100 hover:bg-indigo-50/20">
                <div className="mb-2 flex items-center gap-2">
                  <FileText size={14} className="text-slate-400" />
                  <span className={detailLabelClass}>
                    Post caption
                  </span>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                  {post?.content_text || 'No caption available.'}
                </p>
              </div>

              {/* PREVIEW FOOTER */}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  Content ready for review
                </div>

                <span className="text-[11px] font-medium text-slate-400">
                  Preview only
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* PUBLISH SETTINGS */}

        <div className="min-w-0 space-y-4">

          <Card
            title="Publishing details"
            subtitle="Confirm your destination and status."
            className={panelClass}
          >
            <div className="space-y-4">

              {/* CHANNELS */}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={detailLabelClass}>
                    Publishing channels
                  </span>

                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {platforms.length} selected
                  </span>
                </div>

                {platforms.length > 0 ? (
                  <div className="space-y-2">
                    {platforms.map((platform) => (
                      <div
                        key={platform}
                        className="group flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/30 hover:shadow-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 transition-colors group-hover:bg-white">
                            <PlatformIcon platform={platform} />
                          </div>

                          <span className="text-sm font-medium text-slate-700">
                            {platformName(platform)}
                          </span>
                        </div>

                        <CheckCircle2
                          size={16}
                          className="text-emerald-500"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs text-amber-700">
                    No publishing channel has been selected.
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100" />

              {/* STATUS */}

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500">
                    <Clock3 size={15} />
                  </div>

                  <span className="text-sm text-slate-600">
                    Post status
                  </span>
                </div>

                <Badge
                  tone={failedPreviously ? 'danger' : 'info'}
                >
                  {statusLabel}
                </Badge>
              </div>

              <PublishedTargetLinks targets={post?.targets} />

              {/* SCHEDULE */}

              {post?.scheduled_at && (
                <>
                  <div className="border-t border-slate-100" />

                  <div className="flex items-start gap-2.5">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                      <CalendarClock size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className={detailLabelClass}>
                        {failedPreviously ? 'Last scheduled' : 'Scheduled for'}
                      </p>

                      <time
                        dateTime={post.scheduled_at}
                        className="mt-1 block text-sm font-semibold text-slate-800"
                      >
                        {formatSchedule(post.scheduled_at)}
                      </time>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Card>

          {/* PUBLISH ACTIONS */}

          <Card className={panelClass}>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Zap size={16} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {alreadyPublished ? 'This post is already published' : submitted ? 'Awaiting admin approval' : isAdminCreator ? 'Ready to publish now?' : 'Ready to submit?'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {alreadyPublished ? 'Publishing is complete.' : submitted ? 'An admin will review this post before it goes live.' : isAdminCreator ? 'This admin-created post will publish immediately.' : 'An admin must approve this post before it goes live.'}
                  </p>
                </div>
              </div>

              {!alreadyPublished && !submitted && <Button
                onClick={handlePublish}
                loading={isPublishing}
                disabled={isPublishing || platforms.length === 0}
              >
                {isPublishing ? (
                  <>
                    <LoaderCircle
                      size={15}
                      className="mr-2 animate-spin"
                    />
                    Starting...
                  </>
                ) : (
                  <>
                    <Send size={15} className="mr-2" />
                    {isAdminCreator ? 'Publish now' : 'Submit for admin approval'}
                  </>
                )}
              </Button>}

              <Button
                variant="ghost"
                onClick={cancelPublishing}
                disabled={isPublishing}
              >
                <ArrowLeft size={15} className="mr-2" />
                Back to posts
              </Button>

              {!alreadyPublished && !isAdminCreator && <p className="text-center text-[11px] leading-5 text-slate-400">
                After approval, this post will publish immediately.
              </p>}
            </div>
          </Card>

          {/* SMALL TRUST NOTE */}

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100/80 bg-emerald-50/50 px-3 py-3">
            <ShieldCheck
              size={16}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            <p className="text-xs leading-5 text-emerald-800">
              {isAdminCreator
                ? 'This post was created by an admin and will publish immediately after confirmation.'
                : 'Your post will be sent to the selected social channels after admin approval.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
