import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { useDeleteNotificationMutation, useListNotificationsQuery, useReadAllNotificationsMutation, useReadNotificationMutation } from '../api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { parseServerDate } from '../../../utils/date.js';

function getNotifications(response) {
  if (Array.isArray(response)) return response;
  if (response?.data && !Array.isArray(response.data)) return getNotifications(response.data);
  const list = response?.notifications || response?.items || response?.results || response?.data;
  return Array.isArray(list) ? list : [];
}

function isUnread(item) {
  if (typeof item.unread === 'boolean') return item.unread;
  if (typeof item.is_read === 'boolean') return !item.is_read;
  if (typeof item.read === 'boolean') return !item.read;
  if ('read_at' in item) return !item.read_at;
  if (String(item.status || '').toLowerCase() === 'unread') return true;
  return false;
}

function formatTimestamp(value) {
  if (!value) return '';
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function formatNotificationDetail(value) {
  if (!value || typeof value !== 'string') return '';
  const withoutDuplicateUtc = value.replace(/\s*\([^)]*\bUTC\b[^)]*\)/gi, '');
  return withoutDuplicateUtc.replace(
    /\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\s+at\s+(\d{1,2}:\d{2}\s*[AP]M)(?:\s+(?:IST|UTC))?/gi,
    (match, month, day, year, time) => {
      const monthIndex = new Date(`${month} 1, ${year}`).getMonth();
      if (Number.isNaN(monthIndex)) return match.replace(/\s+(?:IST|UTC)$/i, '');
      const date = new Date(Date.UTC(Number(year), monthIndex, Number(day)));
      const shortDate = new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date);
      return `${shortDate} at ${time}`;
    }
  ).replace(/\s+(?:IST|UTC)\b/gi, '');
}

export function OverviewNotificationBell() {
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState('');
  const containerRef = useRef(null);
  const { data, isLoading, isError, error } = useListNotificationsQuery(undefined, {
    pollingInterval: 30000,
    refetchOnFocus: true,
  });
  const [readAllNotifications, { isLoading: isMarkingRead }] = useReadAllNotificationsMutation();
  const [readNotification, { isLoading: isReading }] = useReadNotificationMutation();
  const [deleteNotification, { isLoading: isDeleting }] = useDeleteNotificationMutation();
  const notifications = useMemo(() => getNotifications(data)
    .filter((item) => item && typeof item === 'object')
    .sort((a, b) => parseServerDate(b.created_at || b.at || b.timestamp || 0) - parseServerDate(a.created_at || a.at || a.timestamp || 0)), [data]);
  const payload = data?.data && !Array.isArray(data.data) ? data.data : data;
  const unreadCount = Number(payload?.unread_count ?? payload?.unreadCount ?? notifications.filter(isUnread).length);
  const recent = notifications.slice(0, 5);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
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
      // If the deployed backend does not expose the bulk route yet, use the
      // individual PATCH route that is also provided by the notifications API.
      if (requestError?.status === 405) {
        const ids = notifications
          .filter(isUnread)
          .map((item) => item.id ?? item.notification_id)
          .filter((id) => id !== undefined && id !== null);
        if (ids.length > 0) {
          try {
            await Promise.all(ids.map((id) => readNotification(id).unwrap()));
            return;
          } catch (fallbackError) {
            setActionError(fallbackError?.data?.detail || fallbackError?.error || 'The bulk read action is unavailable and one or more notifications could not be marked read.');
            return;
          }
        }
      }
      setActionError(requestError?.data?.detail || requestError?.error || 'Could not mark notifications as read.');
    }
  };

  const handleReadOne = async (id) => {
    setActionError('');
    try {
      await readNotification(id).unwrap();
    } catch (requestError) {
      setActionError(requestError?.data?.detail || requestError?.error || 'Could not mark this notification as read.');
    }
  };

  const handleDelete = async (id) => {
    setActionError('');
    try {
      await deleteNotification(id).unwrap();
    } catch (requestError) {
      setActionError(requestError?.data?.detail || requestError?.error || 'Could not remove this notification.');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        className="relative grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls="overview-notifications-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-indigo-600 px-1 text-center text-[10px] leading-5 text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>

      {open && (
        <section id="overview-notifications-panel" role="dialog" aria-label="Notifications" className="absolute right-0 z-40 mt-3 w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 ring-1 ring-black/5">
          <header className="flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">Notifications</h2>
              <p className="mt-0.5 text-xs text-slate-500">Updates about your posts and workspace</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {unreadCount > 0 && <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{unreadCount} unread</span>}
              {unreadCount > 0 && <button type="button" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-50" disabled={isMarkingRead || isReading || isDeleting} onClick={handleMarkRead}>
                <CheckCheck size={14} aria-hidden="true" />{isMarkingRead ? 'Marking…' : 'Mark all read'}
              </button>}
            </div>
          </header>

          {isLoading && <div className="space-y-3 p-5" aria-label="Loading notifications"><div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" /><div className="h-3 w-full animate-pulse rounded bg-slate-100" /><div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" /></div>}
          {isError && <div className="p-3"><Alert tone="danger" title="Could not load notifications">{error?.data?.detail || error?.error || 'Network error'}</Alert></div>}
          {actionError && <div className="px-4 pt-3"><Alert tone="danger">{actionError}</Alert></div>}
          {!isLoading && !isError && recent.length === 0 && <div className="px-5 py-10 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-500"><Bell size={19} aria-hidden="true" /></span><p className="mt-3 text-sm font-semibold text-slate-800">You’re all caught up</p><p className="mt-1 text-xs text-slate-500">New workspace updates will appear here.</p></div>}
          {!isLoading && !isError && recent.length > 0 && <ul className="max-h-[min(28rem,65vh)] divide-y divide-slate-100 overflow-y-auto overscroll-contain">
            {recent.map((item, index) => {
              const title = item.title || item.subject || item.message || 'Workspace update';
              const detail = formatNotificationDetail(item.body || item.description || (item.message !== title ? item.message : '') || '');
              const timestamp = formatTimestamp(item.created_at || item.at || item.timestamp);
              const unread = isUnread(item);
              const notificationId = item.id ?? item.notification_id;
              return <li key={item.id ?? item.notification_id ?? `${title}-${index}`} className={`border-l-2 px-4 py-3 transition-colors ${unread ? 'border-indigo-500 bg-indigo-50/40' : 'border-transparent bg-white hover:bg-slate-50/80'}`}>
                <div className="flex items-start gap-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${unread ? 'bg-indigo-600 ring-4 ring-indigo-100' : 'bg-slate-200'}`} aria-label={unread ? 'Unread' : 'Read'} />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm leading-5 ${unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{title}</p>
                    {detail && <p className="mt-1 line-clamp-3 text-[13px] leading-5 text-slate-600">{detail}</p>}
                    {timestamp && <time dateTime={item.created_at || item.at || item.timestamp} className="mt-1.5 block text-xs text-slate-400">{timestamp}</time>}
                  </div>
                  {notificationId !== undefined && notificationId !== null && <div className="flex shrink-0 items-center gap-1">
                    {unread && <button type="button" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-indigo-100 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-50" aria-label={`Mark ${title} as read`} title="Mark as read" disabled={isReading || isMarkingRead || isDeleting} onClick={() => handleReadOne(notificationId)}><Check size={16} /></button>}
                    <button type="button" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-200 disabled:opacity-50" aria-label={`Delete notification: ${title}`} title="Delete notification" disabled={isReading || isMarkingRead || isDeleting} onClick={() => handleDelete(notificationId)}><Trash2 size={16} /></button>
                  </div>}
                </div>
              </li>;
            })}
          </ul>}
        </section>
      )}
    </div>
  );
}
