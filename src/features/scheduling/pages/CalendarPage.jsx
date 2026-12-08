import { useState } from 'react';
import { CalendarMonth } from '../components/CalendarMonth.jsx';
import { ScheduleSidebar } from '../components/ScheduleSidebar.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useListPostsQuery } from '../../posts/api.js';
import { parseServerDate } from '../../../utils/date.js';

export function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [view, setView] = useState('month');
  const [dateFilter, setDateFilter] = useState('month');
  const { data, isLoading, isError, error } = useListPostsQuery(undefined, { refetchOnMountOrArgChange: true });
  const allPosts = data?.posts || [];
  const isCalendarPost = (post) => Boolean(post?.scheduled_at && String(post.status || '').toLowerCase() !== 'draft');
  const scheduledPosts = allPosts.filter(isCalendarPost);
  const selectedKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const selectedPosts = scheduledPosts.filter((post) => {
    const date = parseServerDate(post.scheduled_at);
    return !Number.isNaN(date.getTime()) && `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` === selectedKey;
  }).sort((a, b) => parseServerDate(a.scheduled_at) - parseServerDate(b.scheduled_at));

  const selectDate = (date) => {
    setSelectedDate(date);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };
  const goToToday = () => {
    const today = new Date();
    selectDate(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  };

  return (
    <>
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-600">Calendar</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Content calendar</h1>
        <p className="mt-1 text-sm text-slate-500">Plan and review your scheduled posts.</p>
      </div>
      {isError && <Alert tone="danger" title="Could not load calendar posts">{error?.data?.detail || error?.error || 'Network error'}</Alert>}
      {isLoading ? <Skeleton rows={6} /> : <div className="-mt-1 grid items-start gap-3 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <CalendarMonth posts={scheduledPosts} selectedDate={selectedDate} onSelectDate={selectDate} month={month} onMonthChange={setMonth} view={view} onViewChange={setView} dateFilter={dateFilter} onDateFilterChange={setDateFilter} onToday={goToToday} />
        </div>
        <ScheduleSidebar date={selectedDate} posts={selectedPosts} />
      </div>}
    </>
  );
}
