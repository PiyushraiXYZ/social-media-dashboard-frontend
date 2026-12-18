
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Inbox,
  Sparkles,
  X,
} from 'lucide-react';

import {
  useDeleteNotificationMutation,
  useListNotificationsQuery,
  useReadAllNotificationsMutation,
  useReadNotificationMutation,
} from '../api.js';

import { useListPostsQuery } from '../../posts/api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';
import { parseServerDate } from '../../../utils/date.js';
import { PATHS } from '../../../routes/routePaths.js';


function getNotifications(response) {
  if (Array.isArray(response)) return response;

  if (response?.data && !Array.isArray(response.data)) {
    return getNotifications(response.data);
  }

  const list =
    response?.notifications ||
    response?.items ||
    response?.results ||
    response?.data;

  return Array.isArray(list) ? list : [];
}


function isUnread(item) {
  if (typeof item.unread === 'boolean') return item.unread;
  if (typeof item.is_read === 'boolean') return !item.is_read;
  if (typeof item.read === 'boolean') return !item.read;
  if ('read_at' in item) return !item.read_at;

  if (String(item.status || '').toLowerCase() === 'unread') {
    return true;
  }

  return false;
}


const postStatusStyles = {
  published: {
    label: 'Published',
    row: 'bg-emerald-50/50 hover:bg-emerald-50 border-emerald-400',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700',
  },
  failed: {
    label: 'Failed',
    row: 'bg-rose-50/50 hover:bg-rose-50 border-rose-400',
    dot: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-700',
  },
  scheduled: {
    label: 'Scheduled',
    row: 'bg-sky-50/50 hover:bg-sky-50 border-sky-400',
    dot: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-700',
  },
  approval: {
    label: 'Approval',
    row: 'bg-amber-50/50 hover:bg-amber-50 border-amber-400',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-700',
  },
  draft: {
    label: 'Draft',
    row: 'bg-slate-50/70 hover:bg-slate-100 border-slate-300',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600',
  },
  processing: {
    label: 'Processing',
    row: 'bg-violet-50/50 hover:bg-violet-50 border-violet-400',
    dot: 'bg-violet-500',
    badge: 'bg-violet-100 text-violet-700',
  },
};


const statusGroups = {
  published: new Set(['published', 'posted', 'live', 'publication_success']),
  failed: new Set(['failed', 'publication_failed']),
  scheduled: new Set(['scheduled']),
  approval: new Set([
    'pending',
    'pending_approval',
    'awaiting_approval',
    'pending_hr_approval',
    'awaiting_hr_approval',
    'pending_admin_approval',
    'awaiting_admin_approval',
  ]),
  draft: new Set(['draft']),
  processing: new Set([
    'processing',
    'posting',
    'publishing',
    'queued',
    'in_progress',
  ]),
};


function getPostStatusStyle(item, postsById) {
  const candidates = [
    item.post_status,
    item.postStatus,
    item.related_post_status,
    item.relatedPostStatus,
    item.post?.status,
    item.related_post?.status,
    item.metadata?.post_status,
    item.metadata?.postStatus,
    item.metadata?.status,
    item.data?.post_status,
    item.data?.postStatus,
    item.data?.post?.status,
    item.data?.status,
    item.status,
  ];

  const isPostEntity = /post/i.test(
    String(item.entity_type || item.resource_type || item.object_type || '')
  );

  const postId =
    item.post_id ??
    item.postId ??
    item.related_post_id ??
    item.relatedPostId ??
    item.post?.id ??
    item.related_post?.id ??
    item.data?.post_id ??
    item.data?.postId ??
    item.data?.post?.id ??
    item.metadata?.post_id ??
    item.metadata?.postId ??
    (isPostEntity ? item.entity_id ?? item.resource_id : undefined);

  if (postId !== undefined && postId !== null) {
    candidates.unshift(postsById.get(String(postId))?.status);
  }

  for (const candidate of candidates) {
    const status = String(candidate || '')
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_');

    const group = Object.keys(statusGroups).find(
      (key) => statusGroups[key].has(status)
    );

    if (group) return postStatusStyles[group];
  }

  return null;
}


function formatTimestamp(value) {
  if (!value) return '';

  const date = parseServerDate(value);

  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
}


function formatNotificationDetail(value) {
  if (!value || typeof value !== 'string') return '';

  const withoutDuplicateUtc = value.replace(
    /\s*\([^)]*\bUTC\b[^)]*\)/gi,
    ''
  );

  return withoutDuplicateUtc
    .replace(
      /\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\s+at\s+(\d{1,2}:\d{2}\s*[AP]M)(?:\s+(IST|UTC))?/gi,
      (match, month, day, year, time, timezone) => {
        const monthIndex = new Date(`${month} 1, ${year}`).getMonth();

        if (Number.isNaN(monthIndex)) {
          return match.replace(/\s+(?:IST|UTC)$/i, '');
        }

        const timeParts = time.match(/(\d{1,2}):(\d{2})\s*([AP]M)/i);
        if (!timeParts) return match;

        let hour = Number(timeParts[1]) % 12;
        if (timeParts[3].toUpperCase() === 'PM') hour += 12;
        const date = new Date(Date.UTC(
          Number(year),
          monthIndex,
          Number(day),
          hour,
          Number(timeParts[2]),
        ));

        const preserveWrittenTime = timezone?.toUpperCase() === 'IST';
        const shortDate = new Intl.DateTimeFormat(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          ...(preserveWrittenTime ? { timeZone: 'UTC' } : {}),
        }).format(date);
        const localTime = preserveWrittenTime
          ? time
          : new Intl.DateTimeFormat(undefined, {
              hour: 'numeric',
              minute: '2-digit',
            }).format(date);

        return `${shortDate} at ${localTime}`;
      }
    )
    .replace(/\s+(?:IST|UTC)\b/gi, '');
}


export function OverviewNotificationBell() {
  const navigate = useNavigate();
  const role = String(useSelector((state) => state.auth.user?.role || '')).toLowerCase();
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState('');

  const containerRef = useRef(null);

  const {
    data,
    isLoading,
    isError,
    error,
  } = useListNotificationsQuery(undefined, {
    pollingInterval: 30000,
    refetchOnFocus: true,
  });

  const { data: postsData } = useListPostsQuery(undefined, {
    skip: !open,
  });

  const [
    readAllNotifications,
    { isLoading: isMarkingRead },
  ] = useReadAllNotificationsMutation();

  const [
    readNotification,
    {
      isLoading: isReading,
      originalArgs: readingNotificationId,
    },
  ] = useReadNotificationMutation();

  const [
    deleteNotification,
    {
      isLoading: isDeleting,
      originalArgs: deletingNotificationId,
    },
  ] = useDeleteNotificationMutation();

  const notifications = useMemo(
    () =>
      getNotifications(data)
        .filter((item) => item && typeof item === 'object')
        .sort(
          (a, b) =>
            parseServerDate(
              b.created_at || b.at || b.timestamp || 0
            ) -
            parseServerDate(
              a.created_at || a.at || a.timestamp || 0
            )
        ),
    [data]
  );

  const payload =
    data?.data && !Array.isArray(data.data) ? data.data : data;

  const unreadCount = Number(
    payload?.unread_count ??
      payload?.unreadCount ??
      notifications.filter(isUnread).length
  );

  const recent = notifications.slice(0, 5);

  const posts = Array.isArray(postsData?.posts)
    ? postsData.posts
    : Array.isArray(postsData)
      ? postsData
      : [];

  const postsById = new Map(
    posts.map((post) => [String(post.id ?? post.post_id), post])
  );


  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);


  const handleMarkRead = async () => {
    setActionError('');

    try {
      await readAllNotifications().unwrap();
    } catch (requestError) {
      if (requestError?.status === 405) {
        const ids = notifications
          .filter(isUnread)
          .map((item) => item.id ?? item.notification_id)
          .filter((id) => id !== undefined && id !== null);

        if (ids.length > 0) {
          try {
            await Promise.all(
              ids.map((id) => readNotification(id).unwrap())
            );
            return;
          } catch (fallbackError) {
            setActionError(
              fallbackError?.data?.detail ||
                fallbackError?.error ||
                'One or more notifications could not be marked read.'
            );
            return;
          }
        }
      }

      setActionError(
        requestError?.data?.detail ||
          requestError?.error ||
          'Could not mark notifications as read.'
      );
    }
  };


  const handleReadOne = async (id) => {
    setActionError('');

    try {
      await readNotification(id).unwrap();
    } catch (requestError) {
      setActionError(
        requestError?.data?.detail ||
          requestError?.error ||
          'Could not mark this notification as read.'
      );
    }
  };


  const handleDelete = async (id) => {
    setActionError('');

    try {
      await deleteNotification(id).unwrap();
    } catch (requestError) {
      setActionError(
        requestError?.data?.detail ||
          requestError?.error ||
          'Could not remove this notification.'
      );
    }
  };

  const getNotificationDestination = (item) => {
    const isPostEntity = /post/i.test(
      String(item.entity_type || item.resource_type || item.object_type || '')
    );
    const postId =
      item.post_id ?? item.postId ?? item.related_post_id ?? item.relatedPostId ??
      item.post?.id ?? item.related_post?.id ?? item.data?.post_id ??
      item.data?.postId ?? item.data?.post?.id ?? item.metadata?.post_id ??
      item.metadata?.postId ??
      (isPostEntity ? item.entity_id ?? item.resource_id : undefined);

    if (postId !== undefined && postId !== null) {
      return role === 'admin'
        ? PATHS.adminPostView(postId)
        : PATHS.postView(postId);
    }

    const context = `${item.title || ''} ${item.subject || ''} ${item.message || ''} ${item.type || ''} ${item.notification_type || ''}`.toLowerCase();
    if (/approv|review|reject/.test(context)) {
      return role === 'admin' ? PATHS.approval : PATHS.posts;
    }
    if (/schedule|calendar/.test(context)) return PATHS.calendar;
    if (/account|connect|social platform/.test(context)) return PATHS.accounts;
    if (/brand/.test(context)) return PATHS.brands;
    if (/post|publish|publication/.test(context)) return PATHS.posts;
    return PATHS.overview;
  };

  const handleOpenNotification = (item, notificationId) => {
    if (isUnread(item) && notificationId !== undefined && notificationId !== null) {
      handleReadOne(notificationId);
    }
    setOpen(false);
    navigate(getNotificationDestination(item));
  };


  return (
    <div ref={containerRef} className="relative">

      {/* Notification Trigger */}

      <button
        type="button"
        className={`
          group relative grid h-10 w-10 sm:h-11 sm:w-11
          place-items-center rounded-xl
          border border-slate-200/80 bg-white
          text-slate-600 shadow-sm
          transition-all duration-300 ease-out
          hover:-translate-y-0.5
          hover:border-indigo-200
          hover:bg-indigo-50
          hover:text-indigo-700
          hover:shadow-md hover:shadow-indigo-100/70
          active:scale-95
          focus:outline-none focus:ring-4 focus:ring-indigo-100
          ${open ? 'border-indigo-200 bg-indigo-50 text-indigo-700 shadow-md' : ''}
        `}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : 'Notifications'
        }
        aria-expanded={open}
        aria-controls="overview-notifications-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell
          size={19}
          strokeWidth={1.9}
          className="transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
          aria-hidden="true"
        />

        {unreadCount > 0 && (
          <span className="
            absolute -right-1 -top-1
            flex min-w-[19px] h-[19px]
            items-center justify-center
            rounded-full border-2 border-white
            bg-indigo-600 px-1
            text-[9px] font-bold text-white
            shadow-sm
            animate-[notification-badge_2s_ease-in-out_infinite]
          ">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>


      {/* Notification Dropdown */}

      {open && (
        <section
          id="overview-notifications-panel"
          role="dialog"
          aria-label="Notifications"
          className="
            absolute right-0 top-full z-50 mt-3
            flex max-h-[min(36rem,calc(100dvh-5rem))]
            w-[min(25rem,calc(100vw-1.5rem))]
            flex-col overflow-hidden
            rounded-2xl border border-slate-200/80
            bg-white
            shadow-2xl shadow-slate-900/10
            ring-1 ring-black/[0.03]
            animate-[notification-dropdown-in_180ms_ease-out]
          "
        >

          {/* Header */}

          <header className="
            relative flex shrink-0 items-center justify-between
            gap-3 border-b border-slate-100
            bg-gradient-to-r from-white via-white to-indigo-50/40
            px-4 py-4 sm:px-5
          ">
            <div className="flex min-w-0 items-center gap-3">

              <div className="
                grid h-10 w-10 shrink-0 place-items-center
                rounded-xl border border-indigo-100
                bg-indigo-50 text-indigo-600
              ">
                <Bell size={19} strokeWidth={1.9} />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                    Notifications
                  </h2>

                  <Sparkles
                    size={14}
                    className="text-indigo-400"
                    aria-hidden="true"
                  />
                </div>

                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Your latest workspace updates
                </p>
              </div>
            </div>


            <div className="flex shrink-0 items-center gap-1.5">

              {unreadCount > 0 && (
                <span className="
                  rounded-full border border-indigo-100
                  bg-indigo-50 px-2.5 py-1
                  text-[10px] font-bold text-indigo-700
                ">
                  {unreadCount} unread
                </span>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="
                  grid h-8 w-8 place-items-center
                  rounded-lg text-slate-400
                  transition-all duration-200
                  hover:bg-slate-100 hover:text-slate-700
                  active:scale-95
                  focus:outline-none focus:ring-2 focus:ring-indigo-200
                "
              >
                <X size={16} />
              </button>

            </div>
          </header>


          {/* Mark All Read */}

          {unreadCount > 0 && (
            <div className="
              flex shrink-0 items-center justify-between
              border-b border-slate-100
              bg-slate-50/60 px-5 py-2.5
            ">
              <p className="text-[11px] font-medium text-slate-500">
                Stay on top of your updates
              </p>

              <button
                type="button"
                disabled={isMarkingRead || isReading || isDeleting}
                onClick={handleMarkRead}
                className="
                  inline-flex items-center gap-1.5
                  rounded-lg px-2.5 py-1.5
                  text-[11px] font-semibold text-indigo-600
                  transition-all duration-200
                  hover:bg-indigo-100/70 hover:text-indigo-800
                  active:scale-95
                  focus:outline-none focus:ring-2 focus:ring-indigo-200
                  disabled:cursor-not-allowed disabled:opacity-50
                "
              >
                {isMarkingRead ? (
                  <Spinner size={13} />
                ) : (
                  <CheckCheck size={14} />
                )}

                {isMarkingRead ? 'Marking...' : 'Mark all as read'}
              </button>
            </div>
          )}


          {/* Notification Content */}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain custom-notification-scroll">

            {isLoading && (
              <div className="space-y-3 p-5" aria-label="Loading notifications">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Spinner size={14} />
                  Loading notifications...
                </div>
                <div className="h-4 w-2/3 animate-pulse rounded-md bg-slate-100" />
                <div className="h-3 w-full animate-pulse rounded-md bg-slate-100" />
                <div className="h-3 w-1/2 animate-pulse rounded-md bg-slate-100" />
              </div>
            )}


            {isError && (
              <div className="p-4">
                <Alert tone="danger" title="Could not load notifications">
                  {error?.data?.detail || error?.error || 'Network error'}
                </Alert>
              </div>
            )}


            {actionError && (
              <div className="px-4 pt-3">
                <Alert tone="danger">{actionError}</Alert>
              </div>
            )}


            {!isLoading && !isError && recent.length === 0 && (
              <div className="px-5 py-12 text-center">

                <div className="
                  mx-auto grid h-14 w-14 place-items-center
                  rounded-2xl border border-slate-100
                  bg-gradient-to-br from-slate-50 to-indigo-50
                  text-slate-400
                ">
                  <Inbox size={24} strokeWidth={1.6} />
                </div>

                <p className="mt-4 text-sm font-bold text-slate-800">
                  You're all caught up!
                </p>

                <p className="mx-auto mt-1 max-w-[220px] text-xs leading-5 text-slate-500">
                  No new notifications right now. We'll keep you updated.
                </p>

              </div>
            )}


            {!isLoading && !isError && recent.length > 0 && (
              <ul className="divide-y divide-slate-100/80">

                {recent.map((item, index) => {
                  const title =
                    item.title ||
                    item.subject ||
                    item.message ||
                    'Workspace update';

                  const detail = formatNotificationDetail(
                    item.body ||
                    item.description ||
                    (item.message !== title ? item.message : '') ||
                    ''
                  );

                  const timestamp = formatTimestamp(
                    item.created_at || item.at || item.timestamp
                  );

                  const unread = isUnread(item);

                  const notificationId =
                    item.id ?? item.notification_id;

                  const statusStyle = getPostStatusStyle(
                    item,
                    postsById
                  );

                  const rowStyle = statusStyle
                    ? statusStyle.row
                    : unread
                      ? 'bg-indigo-50/40 hover:bg-indigo-50/80 border-indigo-500'
                      : 'bg-white hover:bg-slate-50/80 border-transparent';

                  const dotStyle = statusStyle
                    ? statusStyle.dot
                    : unread
                      ? 'bg-indigo-600'
                      : 'bg-slate-300';

                  return (
                    <li
                      key={
                        item.id ??
                        item.notification_id ??
                        `${title}-${index}`
                      }
                      className={`
                        group relative border-l-[3px]
                        px-4 py-3.5 sm:px-5
                        transition-all duration-200 ease-out
                        cursor-pointer focus-within:outline-none focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-300
                        ${rowStyle}
                      `}
                      role="link"
                      tabIndex={0}
                      aria-label={`Open notification: ${title}`}
                      onClick={() => handleOpenNotification(item, notificationId)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          handleOpenNotification(item, notificationId);
                        }
                      }}
                    >

                      <div className="flex items-start gap-3">

                        {/* Status Indicator */}

                        <div className="relative mt-1.5 shrink-0">
                          <span
                            className={`
                              block h-2.5 w-2.5 rounded-full
                              ${dotStyle}
                              ${unread ? 'ring-[3px] ring-indigo-100' : ''}
                              transition-transform duration-200
                              group-hover:scale-125
                            `}
                            aria-label={
                              statusStyle
                                ? 'Post status'
                                : unread
                                  ? 'Unread'
                                  : 'Read'
                            }
                          />
                        </div>


                        {/* Notification Details */}

                        <div className="min-w-0 flex-1">

                          <div className="flex flex-wrap items-center gap-2">

                            <p className={`
                              min-w-0 flex-1 text-[13px] leading-5
                              ${unread
                                ? 'font-bold text-slate-900'
                                : 'font-semibold text-slate-700'
                              }
                            `}>
                              {title}
                            </p>

                            {unread && (
                              <span className="
                                h-1.5 w-1.5 shrink-0
                                rounded-full bg-indigo-500
                              " />
                            )}

                          </div>


                          {detail && (
                            <p className="
                              mt-1.5 line-clamp-3
                              text-[12px] leading-[1.65]
                              text-slate-500
                            ">
                              {detail}
                            </p>
                          )}


                          <div className="
                            mt-2.5 flex flex-wrap
                            items-center gap-2
                          ">

                            {timestamp && (
                              <time
                                dateTime={
                                  item.created_at ||
                                  item.at ||
                                  item.timestamp
                                }
                                className="
                                  text-[10px] font-medium
                                  text-slate-400
                                "
                              >
                                {timestamp}
                              </time>
                            )}

                            {statusStyle && (
                              <span className={`
                                inline-flex items-center gap-1
                                rounded-full px-2 py-0.5
                                text-[9px] font-bold
                                ${statusStyle.badge}
                              `}>
                                <span className={`
                                  h-1 w-1 rounded-full
                                  ${statusStyle.dot}
                                `} />
                                {statusStyle.label}
                              </span>
                            )}

                          </div>

                        </div>


                        {/* Action Buttons */}

                        {notificationId !== undefined &&
                          notificationId !== null && (
                            <div className="
                              flex shrink-0 items-center gap-0.5
                              opacity-100 transition-all duration-200
                              sm:opacity-60 sm:group-hover:opacity-100
                            ">

                              {unread && (
                                <button
                                  type="button"
                                  aria-label={`Mark ${title} as read`}
                                  title="Mark as read"
                                  disabled={
                                    isReading ||
                                    isMarkingRead ||
                                    isDeleting
                                  }
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleReadOne(notificationId);
                                  }}
                                  className="
                                    grid h-8 w-8 place-items-center
                                    rounded-lg text-slate-400
                                    transition-all duration-200
                                    hover:bg-indigo-100
                                    hover:text-indigo-700
                                    hover:shadow-sm
                                    active:scale-90
                                    focus:outline-none focus:ring-2
                                    focus:ring-indigo-200
                                    disabled:opacity-40
                                  "
                                >
                                  {isReading &&
                                  String(readingNotificationId) ===
                                    String(notificationId) ? (
                                    <Spinner size={14} />
                                  ) : (
                                    <Check size={16} />
                                  )}
                                </button>
                              )}


                              <button
                                type="button"
                                aria-label={`Delete notification: ${title}`}
                                title="Delete notification"
                                disabled={
                                  isReading ||
                                  isMarkingRead ||
                                  isDeleting
                                }
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleDelete(notificationId);
                                }}
                                className="
                                  grid h-8 w-8 place-items-center
                                  rounded-lg text-slate-400
                                  transition-all duration-200
                                  hover:bg-rose-100
                                  hover:text-rose-600
                                  hover:shadow-sm
                                  active:scale-90
                                  focus:outline-none focus:ring-2
                                  focus:ring-rose-200
                                  disabled:opacity-40
                                "
                              >
                                {isDeleting &&
                                String(deletingNotificationId) ===
                                  String(notificationId) ? (
                                  <Spinner size={14} />
                                ) : (
                                  <Trash2 size={15} />
                                )}
                              </button>

                            </div>
                          )}

                      </div>
                    </li>
                  );
                })}

              </ul>
            )}

          </div>


          {/* Footer */}

          {!isLoading && !isError && recent.length > 0 && (
            <footer className="
              flex shrink-0 items-center justify-between
              border-t border-slate-100
              bg-slate-50/70 px-5 py-3
            ">
              <span className="text-[10px] font-medium text-slate-400">
                Showing {recent.length} recent notifications
              </span>

              <span className="
                inline-flex items-center gap-1
                text-[10px] font-semibold text-emerald-600
              ">
                <span className="
                  h-1.5 w-1.5 rounded-full bg-emerald-500
                " />
                Live updates
              </span>
            </footer>
          )}

        </section>
      )}

    </div>
  );
}
