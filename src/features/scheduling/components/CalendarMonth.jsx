import { useMemo } from 'react';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { fmtLocal } from '../../../utils/date.js';
import { parseServerDate } from '../../../utils/date.js';

const localKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

function scheduledDate(post) {
  if (!post?.scheduled_at || String(post.status || '').toLowerCase() === 'draft') return null;
  const date = parseServerDate(post.scheduled_at);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function CalendarMonth({ posts = [], selectedDate, onSelectDate, month, onMonthChange, view, onViewChange, dateFilter, onDateFilterChange, onToday }) {
  const filteredPosts = useMemo(() => {
    const now = new Date();
    const today = startOfDay(now);
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return posts.filter((post) => {
      const date = scheduledDate(post);
      if (!date) return false;
      if (dateFilter === 'today') return date >= today && date < tomorrow;
      if (dateFilter === 'week') return date >= weekStart && date < weekEnd;
      if (dateFilter === 'month') return date >= monthStart && date < monthEnd;
      return true;
    });
  }, [posts, dateFilter]);

  const byDate = useMemo(() => {
    const map = new Map();
    filteredPosts.forEach((post) => {
      const date = scheduledDate(post);
      if (!date) return;
      const key = localKey(date);
      map.set(key, [...(map.get(key) || []), post]);
    });
    return map;
  }, [filteredPosts]);

  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(1 - monthStart.getDay());
  const monthDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((monthStart.getDay() + monthDays) / 7);
  const weekStart = new Date(selectedDate);
  weekStart.setDate(selectedDate.getDate() - selectedDate.getDay());
  const visibleDates = view === 'week'
    ? Array.from({ length: 7 }, (_, index) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index))
    : Array.from({ length: weeks * 7 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index));
  const periodPosts = filteredPosts;
  const todayKey = localKey(new Date());
  const monthTitle = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const visibleTitle = view === 'week'
    ? `${visibleDates[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${visibleDates[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
    : monthTitle;

  const movePeriod = (direction) => {
    if (view === 'week') {
      const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + direction * 7);
      onSelectDate(next);
      onMonthChange(new Date(next.getFullYear(), next.getMonth(), 1));
    } else {
      onMonthChange(new Date(month.getFullYear(), month.getMonth() + direction, 1));
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="font-semibold text-slate-900">{visibleTitle}</h2>
          <p className="text-xs text-slate-500">{periodPosts.length} {dateFilter === 'today' ? 'today' : dateFilter === 'week' ? 'this week' : dateFilter === 'month' ? 'this month' : 'scheduled total'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: 'today', label: 'Today' },
            { value: 'week', label: 'This week' },
            { value: 'month', label: 'This month' },
            { value: 'all', label: 'All scheduled' },
          ].map((item) => <Button key={item.value} variant={dateFilter === item.value ? 'primary' : 'ghost'} size="sm" onClick={() => { onDateFilterChange(item.value); if (item.value === 'today') onToday(); }}>{item.label}</Button>)}
          <span className="mx-1 hidden h-6 border-l border-slate-200 sm:block" />
          {['month', 'week', 'list'].map((item) => (
            <Button key={item} variant={view === item ? 'primary' : 'ghost'} size="sm" onClick={() => onViewChange(item)}>
              {item[0].toUpperCase() + item.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 pt-4">
        <Button variant="ghost" size="sm" aria-label="Previous period" onClick={() => movePeriod(-1)}>‹</Button>
        <div className="text-sm font-medium text-slate-700">{view === 'week' ? 'Week view' : monthTitle}</div>
        <Button variant="ghost" size="sm" aria-label="Next period" onClick={() => movePeriod(1)}>›</Button>
      </div>

      {view !== 'list' ? (
        <div className="grid grid-cols-7 gap-1 p-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="py-2 text-center text-xs font-semibold text-slate-500">{day}</div>)}
          {visibleDates.map((date) => {
            const key = localKey(date);
            const count = byDate.get(key)?.length || 0;
            const inCurrentMonth = date.getMonth() === month.getMonth() || view === 'week';
            const selected = key === localKey(selectedDate);
            return (
              <button
                type="button"
                key={key}
                onClick={() => onSelectDate(startOfDay(date))}
                aria-label={`${date.toLocaleDateString()}${count ? `, ${count} scheduled ${count === 1 ? 'post' : 'posts'}` : ', no scheduled posts'}`}
                aria-pressed={selected}
                className={`min-h-20 rounded-lg border p-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50 ${selected ? 'border-indigo-500 bg-indigo-50' : 'border-transparent'} ${key === todayKey ? 'ring-1 ring-indigo-300' : ''} ${inCurrentMonth ? 'text-slate-800' : 'text-slate-400'}`}
              >
                <span className="text-sm">{date.getDate()}</span>
                {count > 0 && <span className="mt-1 block rounded-full bg-indigo-100 px-2 py-0.5 text-center text-xs font-medium text-indigo-700">{count} {count === 1 ? 'post' : 'posts'}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2 p-4">
          {periodPosts.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No posts match this date filter.</p>}
          {periodPosts.map((post) => {
            const date = scheduledDate(post);
            const platforms = [...new Set(
              (Array.isArray(post.platforms) ? post.platforms : [post.platform])
                .flat(Infinity)
                .filter((platform) => typeof platform === 'string' && platform.trim())
                .map((platform) => platform.trim().toLowerCase())
            )];
            return <button type="button" key={post.id} onClick={() => onSelectDate(startOfDay(date))} className={`flex w-full items-center justify-between gap-4 rounded-lg border p-3 text-left hover:bg-slate-50 ${localKey(date) === localKey(selectedDate) ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200'}`}>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-800">{post.title || post.content_text || `Post #${post.id}`}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  {platforms.length > 0
                    ? platforms.map((platform) => (
                      <span key={platform} className="inline-flex items-center gap-1">
                        <PlatformIcon platform={platform} />
                        <span>{platform[0].toUpperCase() + platform.slice(1)}</span>
                      </span>
                    ))
                    : 'No platform information'}
                </span>
              </span>
              <span className="shrink-0 text-xs text-slate-500">{fmtLocal(date)}</span>
            </button>;
          })}
        </div>
      )}
    </div>
  );
}
