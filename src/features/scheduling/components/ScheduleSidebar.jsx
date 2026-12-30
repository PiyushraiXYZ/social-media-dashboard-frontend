
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Image as ImageIcon,
  Clock3,
  CalendarDays,
  Sparkles,
} from 'lucide-react';

import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import { getPostCalendarDate } from '../scheduleDate.js';

const getStatusConfig = (status) => {
  const rawStatus = String(status || 'scheduled')
    .toLowerCase()
    .replaceAll('_', ' ')
    .trim();

  if (
    rawStatus.includes('awaiting') ||
    rawStatus.includes('approval') ||
    rawStatus === 'pending'
  ) {
    return {
      label: 'Awaiting Approval',
      tone: 'warning',
    };
  }

  const statusMap = {
    published: {
      label: 'Published',
      tone: 'success',
    },
    failed: {
      label: 'Failed',
      tone: 'danger',
    },
    rejected: {
      label: 'Rejected',
      tone: 'danger',
    },
    approved: {
      label: 'Approved',
      tone: 'success',
    },
    scheduled: {
      label: 'Scheduled',
      tone: 'info',
    },
    publishing: {
      label: 'Publishing',
      tone: 'info',
    },
    processing: {
      label: 'Processing',
      tone: 'info',
    },
    cancelled: {
      label: 'Cancelled',
      tone: 'danger',
    },
    canceled: {
      label: 'Cancelled',
      tone: 'danger',
    },
    expired: {
      label: 'Expired',
      tone: 'info',
    },
    draft: {
      label: 'Draft',
      tone: 'info',
    },
  };

  return statusMap[rawStatus] || {
    label: rawStatus.replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    ),
    tone: 'info',
  };
};

export function ScheduleSidebar({ date, posts = [] }) {
  const title = date.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const formattedDate = date.toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  });

  const today = new Date();

  const selectedDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const todayDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const isPastDate = selectedDay < todayDate;

  return (
    <div className="min-w-0">

      {/* SELECTED DATE CARD */}

      <div className="mb-5 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/80 via-white to-indigo-50/70 p-4 shadow-sm">

        <div className="flex items-center gap-2 text-brand-600">

          <CalendarDays size={16} aria-hidden="true" />

          <span className="text-[11px] font-bold uppercase tracking-wider">
            Selected Date
          </span>

        </div>

        <h3 className="mt-2.5 text-lg font-bold tracking-tight text-slate-900">
          {title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

          <span className="text-xs font-medium text-slate-500">
            {formattedDate}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100">
            <Clock3 size={14} aria-hidden="true" />
            {posts.length} {posts.length === 1 ? 'post' : 'posts'}
          </span>

        </div>

      </div>

      {/* POSTS HEADER */}

      <div className="mb-3.5 flex items-center justify-between">

        <div>
          <h4 className="text-sm font-bold text-slate-900">
            {isPastDate ? 'Post History' : 'Upcoming Content'}
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            {isPastDate
              ? 'All posts and their statuses'
              : 'Scheduled for this day'}
          </p>
        </div>

        {posts.length > 0 && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            {posts.length} {posts.length === 1 ? 'Post' : 'Posts'}
          </span>
        )}

      </div>

      {/* EMPTY STATE */}

      {posts.length === 0 ? (

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
            <CalendarDays size={23} />
          </div>

          <h4 className="mt-3 text-sm font-semibold text-slate-700">
            No posts found
          </h4>

          <p className="mt-1 max-w-[190px] text-xs leading-relaxed text-slate-400">
            {isPastDate
              ? 'No post history is available for this date.'
              : 'There are no scheduled posts remaining for this date.'}
          </p>

        </div>

      ) : (

        /* POST TIMELINE */

        <div className="relative space-y-3">

          {posts.map((post, index) => {

            const platforms = (
              Array.isArray(post.platforms)
                ? post.platforms
                : [post.platform]
            )
              .flat(Infinity)
              .filter(Boolean);

            const postDate = getPostCalendarDate(post);

            const imageUrl =
              post.media_url ||
              post.image_url ||
              post.media?.url;

            const platformsLabel = platforms
              .map((platform) => {
                const name = String(platform);

                return name.toLowerCase() === 'linkedin'
                  ? 'LinkedIn'
                  : name.charAt(0).toUpperCase() + name.slice(1);
              })
              .join(', ');

            const status = getStatusConfig(post.status);
            const isPublished = ['posted', 'published', 'publication_success', 'success', 'succeeded']
              .includes(String(post.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_'));

            const timeLabel = Number.isNaN(postDate.getTime())
              ? 'Time unavailable'
              : postDate.toLocaleTimeString(undefined, {
                  hour: 'numeric',
                  minute: '2-digit',
                });

            return (
              <div
                key={post.id}
                className="group relative pl-5"
              >

                {/* TIMELINE CONNECTOR */}

                {index !== posts.length - 1 && (
                  <div className="absolute bottom-[-18px] left-[4px] top-3 w-px bg-slate-200" />
                )}

                <span className="absolute left-0 top-3 z-10 h-2.5 w-2.5 rounded-full border-2 border-brand-500 bg-white ring-2 ring-brand-50" />

                {/* POST TIME */}

                <div className="mb-2 flex items-center gap-1.5 pl-1">

                  <Clock3
                    size={13}
                    className="text-brand-500"
                  />

                  <span className="text-xs font-semibold text-slate-600">
                    {timeLabel}
                  </span>

                </div>

                {/* POST CARD */}

                <Link
                  to={isPublished ? PATHS.postView(post.id) : PATHS.postEditor(post.id)}
                  aria-label={isPublished
                    ? `View published ${post.title || 'post'}`
                    : `Open ${post.title || 'post'} in the post editor`}
                  className="relative flex min-h-[6.5rem] min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                >

                  {/* POST IMAGE */}

                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">

                    {imageUrl ? (

                      <img
                        src={imageUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />

                    ) : (

                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 to-indigo-100 text-brand-500">
                      <ImageIcon size={22} aria-hidden="true" />
                      </div>

                    )}

                  </div>

                  {/* POST DETAILS */}

                  <div className="min-w-0 flex-1">

                    <h5 className="line-clamp-2 text-sm font-semibold leading-5 text-slate-900 transition-colors group-hover:text-brand-700">
                      {post.title || post.content_text || 'Untitled post'}
                    </h5>

                    {platformsLabel && (
                      <p className="mt-1 truncate text-xs font-medium text-slate-500">
                        {platformsLabel}
                      </p>
                    )}

                    <div className="mt-2 flex min-w-0">
                      <Badge tone={status.tone}>
                        {status.label}
                      </Badge>
                    </div>

                  </div>

                  {/* OPEN POST ICON */}

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400 transition-colors group-hover:bg-brand-100 group-hover:text-brand-700">
                    <ArrowUpRight size={16} />
                  </div>

                </Link>

              </div>
            );
          })}

        </div>

      )}

      {/* FOOTER */}

      {posts.length > 0 && (
        <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">

          <Sparkles
            size={12}
            className="text-brand-400"
          />

          {isPastDate
            ? 'Showing historical post records'
            : 'Showing scheduled content'}

        </div>
      )}

    </div>
  );
}
