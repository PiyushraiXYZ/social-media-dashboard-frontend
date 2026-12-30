import { useMemo } from 'react';
import { format } from 'date-fns';
import { CalendarDays, Clock3, History, Layers3, X } from 'lucide-react';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { getPostDisplayTitle } from '../../posts/generationUtils.js';
import { getPostCalendarDate } from '../scheduleDate.js';

const localKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

function scheduledDate(post) {
  if (String(post.status || '').toLowerCase() === 'draft') return null;
  const date = getPostCalendarDate(post);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function CalendarMonth({ posts = [], selectedDate, onSelectDate, month, onMonthChange, view, onViewChange, dateFilter, onDateFilterChange, onToday }) {
  const filteredPosts = useMemo(() => {
    const now = new Date();
    const today = startOfDay(now);
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const sevenDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return posts.filter((post) => {
      const date = scheduledDate(post);
      if (!date) return false;
      if (dateFilter === 'today') return date >= today && date < tomorrow;
      if (dateFilter === 'week') return date >= sevenDaysAgo && date < tomorrow;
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
          <h2 className="font-semibold text-slate-900">Schedule</h2>
          <p className="text-xs text-slate-500">{periodPosts.length} {dateFilter === 'today' ? 'scheduled today' : dateFilter === 'week' ? 'scheduled in the past 7 days' : dateFilter === 'month' ? 'scheduled this month' : 'scheduled posts'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: 'today', label: 'Today', Icon: CalendarDays },
            { value: 'week', label: 'Past 7 days', Icon: Clock3 },
            { value: 'month', label: 'This month', Icon: History },
          ].map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={dateFilter === value}
              onClick={() => { onDateFilterChange(value); if (value === 'today') onToday(); }}
              className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${dateFilter === value ? 'bg-blue-700 text-white shadow-blue-700/20 hover:bg-blue-800' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              <Icon size={14} aria-hidden="true" />
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onDateFilterChange('all')}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          >
            <X size={14} aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4">
        <Button variant="ghost" size="sm" aria-label="Previous period" onClick={() => movePeriod(-1)}>‹</Button>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="text-sm font-semibold text-slate-800">{visibleTitle}</div>
          <div className="flex items-center gap-1.5">
            <Button variant={view !== 'list' ? 'primary' : 'ghost'} size="sm" onClick={() => onViewChange('month')}>
              Calendar
            </Button>
            <Button variant={view === 'list' ? 'primary' : 'ghost'} size="sm" onClick={() => onViewChange('list')}>
              List
            </Button>
          </div>
        </div>
        <Button variant="ghost" size="sm" aria-label="Next period" onClick={() => movePeriod(1)}>›</Button>
      </div>

      {view !== 'list' ? (
        <div className="grid grid-cols-7 gap-1.5 p-3 sm:gap-2 sm:p-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="rounded-lg bg-slate-50 py-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:py-2.5 sm:text-xs">{day}</div>)}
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
                className={`group/day flex min-h-[4.75rem] flex-col items-start rounded-xl border p-2 text-left transition duration-150 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/60 hover:shadow-sm sm:min-h-24 sm:p-2.5 ${selected ? 'border-indigo-500 bg-indigo-50 shadow-sm ring-1 ring-indigo-100' : count > 0 ? 'border-indigo-100 bg-white' : 'border-slate-100 bg-white'} ${inCurrentMonth ? 'text-slate-800' : 'bg-slate-50/60 text-slate-400'}`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs font-semibold sm:text-sm ${key === todayKey ? 'bg-indigo-600 text-white' : selected ? 'text-indigo-700' : ''}`}>{date.getDate()}</span>
                  {count > 0 && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 sm:h-2 sm:w-2" aria-hidden="true" />}
                </span>
                {count > 0 && (
                  <span className={`mt-auto inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold sm:px-2 sm:text-xs ${selected ? 'bg-indigo-100 text-indigo-800' : 'bg-indigo-50 text-indigo-700'}`}>
                    <Layers3 size={12} aria-hidden="true" />
                    <span>{count} {count === 1 ? 'post' : 'posts'}</span>
                  </span>
                )}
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
                <span className="block truncate text-sm font-medium text-slate-800">{getPostDisplayTitle(post)}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  {platforms.length > 0
                    ? platforms.map((platform) => (
                      <span key={platform} className="inline-flex items-center gap-1">
                        <PlatformIcon platform={platform} />
                        <span>{platform.toLowerCase() === 'linkedin' ? 'LinkedIn' : platform[0].toUpperCase() + platform.slice(1)}</span>
                      </span>
                    ))
                    : 'No platform information'}
                </span>
              </span>
              <time dateTime={date.toISOString()} className="shrink-0 text-xs text-slate-500">
                {format(date, 'EEE, d MMM · h:mm a')}
              </time>
            </button>;
          })}
        </div>
      )}
    </div>
  );
}
