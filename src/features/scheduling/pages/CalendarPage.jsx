
import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  CalendarDays,
  CalendarCheck2,
  Clock3,
  RefreshCw,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';

import { CalendarMonth } from '../components/CalendarMonth.jsx';
import { ScheduleSidebar } from '../components/ScheduleSidebar.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useListPostsQuery } from '../../posts/api.js';
import { parseServerDate } from '../../../utils/date.js';
import { isPostOwnedByUser } from '../../posts/postOwnership.js';

export function CalendarPage() {
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role || '').toLowerCase();
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [view, setView] = useState('month');
  const [dateFilter, setDateFilter] = useState('month');

  // Update current time every minute.
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useListPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const allPosts = (data?.posts || []).filter(
    (post) => role !== 'user' || isPostOwnedByUser(post, user),
  );

  // Future scheduled posts only.
  const scheduledPosts = useMemo(() => {
    return allPosts.filter((post) => {
      if (!post?.scheduled_at) return false;

      const status = String(post.status || '').toLowerCase();

      if (status === 'draft') return false;

      const postDate = parseServerDate(post.scheduled_at);

      if (Number.isNaN(postDate.getTime())) return false;

      return postDate.getTime() > currentTime;
    });
  }, [allPosts, currentTime]);

  // Calendar visibility:
  // Past dates: all statuses.
  // Today: processed posts + upcoming non-drafts.
  // Future dates: upcoming non-drafts only.
  const calendarPosts = useMemo(() => {
    const now = new Date(currentTime);

    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    return allPosts.filter((post) => {
      if (!post?.scheduled_at) return false;

      const postDate = parseServerDate(post.scheduled_at);

      if (Number.isNaN(postDate.getTime())) return false;

      const status = String(post.status || '').toLowerCase();

      const postDay = new Date(
        postDate.getFullYear(),
        postDate.getMonth(),
        postDate.getDate()
      );

      // Historical posts: all statuses.
      if (postDay < today) {
        return true;
      }

      // Today's processed posts and upcoming non-drafts.
      if (postDay.getTime() === today.getTime()) {
        return (
          postDate.getTime() <= currentTime ||
          status !== 'draft'
        );
      }

      // Future posts: exclude drafts and expired timestamps.
      return (
        status !== 'draft' &&
        postDate.getTime() > currentTime
      );
    });
  }, [allPosts, currentTime]);

  // Selected date key.
  const selectedKey = [
    selectedDate.getFullYear(),
    selectedDate.getMonth(),
    selectedDate.getDate(),
  ].join('-');

  // Posts belonging to selected date.
  const selectedPosts = useMemo(() => {
    return calendarPosts
      .filter((post) => {
        const date = parseServerDate(post.scheduled_at);

        if (Number.isNaN(date.getTime())) return false;

        const key = [
          date.getFullYear(),
          date.getMonth(),
          date.getDate(),
        ].join('-');

        return key === selectedKey;
      })
      .sort(
        (a, b) =>
          parseServerDate(a.scheduled_at) -
          parseServerDate(b.scheduled_at)
      );
  }, [calendarPosts, selectedKey]);

  // Select date.
  const selectDate = (date) => {
    setSelectedDate(date);

    setMonth(
      new Date(date.getFullYear(), date.getMonth(), 1)
    );
  };

  // Go to today.
  const goToToday = () => {
    const today = new Date();

    selectDate(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      )
    );
  };

  const isToday =
    selectedDate.toDateString() === new Date().toDateString();

  return (
    <div className="w-full min-w-0 space-y-4 pb-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div className="flex min-w-0 items-center gap-3">

          <div className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition-all duration-300 hover:scale-110 hover:-rotate-6 hover:bg-brand-100 hover:shadow-md">
            <CalendarDays size={22} />
          </div>

          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Content Calendar
            </h1>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Manage and organize your social media publishing schedule.
            </p>
          </div>

        </div>

        {/* HEADER ACTIONS */}

        <div className="flex items-center gap-2">

          <button
            type="button"
            onClick={goToToday}
            disabled={isToday}
            className="group inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 hover:shadow-md active:scale-95 disabled:cursor-default disabled:opacity-50"
          >
            <CalendarCheck2
              size={16}
              className="transition-transform duration-200 group-hover:scale-110"
            />
            Today
          </button>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-700 hover:shadow-lg active:scale-95 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={`transition-transform duration-300 group-hover:rotate-90 ${
                isFetching ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>

        </div>
      </div>

      {/* STATISTICS */}

      {!isLoading && !isError && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          {/* UPCOMING POSTS */}

          <div className="group relative flex items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/50">

            <div className="absolute -right-5 -top-7 h-20 w-20 rounded-full bg-blue-50 opacity-0 transition-all duration-500 group-hover:scale-150 group-hover:opacity-100" />

            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-blue-100">
              <CalendarDays size={20} />
            </div>

            <div className="relative min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Upcoming Posts
              </p>

              <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                {scheduledPosts.length}
              </p>
            </div>

            <ArrowUpRight
              size={17}
              className="relative ml-auto text-slate-300 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-blue-600"
            />

          </div>

          {/* SELECTED DAY POSTS */}

          <div className="group relative flex items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-100/50">

            <div className="absolute -right-5 -top-7 h-20 w-20 rounded-full bg-emerald-50 opacity-0 transition-all duration-500 group-hover:scale-150 group-hover:opacity-100" />

            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-emerald-100">
              <Clock3 size={20} />
            </div>

            <div className="relative min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Selected Day Posts
              </p>

              <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                {selectedPosts.length}
              </p>
            </div>

            <ArrowUpRight
              size={17}
              className="relative ml-auto text-slate-300 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-emerald-600"
            />

          </div>

        </div>
      )}

      {/* ERROR STATE */}

      {isError && (
        <div className="rounded-xl border border-red-100 bg-white p-4 shadow-sm">

          <Alert
            tone="danger"
            title="Could not load calendar posts"
          >
            {error?.data?.detail ||
              error?.error ||
              'Network error. Please try again.'}
          </Alert>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-all hover:bg-red-100 hover:shadow-sm"
          >
            Try again
          </button>

        </div>
      )}

      {/* LOADING STATE */}

      {isLoading ? (

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <Skeleton rows={6} />
        </div>

      ) : !isError ? (

        /* MAIN CALENDAR LAYOUT */

        <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">

          {/* STICKY CALENDAR */}

          <section className="min-w-0 self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:border-slate-300 hover:shadow-md xl:sticky xl:top-4">

            {/* CALENDAR HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">

              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <CalendarDays size={19} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    Publishing Schedule
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-400">
                    Plan and manage your content
                  </p>
                </div>

              </div>

              <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-100">

                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />

                <span className="text-[11px] font-semibold text-emerald-700">
                  {scheduledPosts.length} Upcoming
                </span>

              </div>

            </div>

            {/* CALENDAR BODY */}

            <div className="min-w-0 p-2 sm:p-4 lg:p-5">

              <CalendarMonth
                posts={calendarPosts}
                selectedDate={selectedDate}
                onSelectDate={selectDate}
                month={month}
                onMonthChange={setMonth}
                view={view}
                onViewChange={setView}
                dateFilter={dateFilter}
                onDateFilterChange={setDateFilter}
                onToday={goToToday}
              />

            </div>

          </section>

          {/* DAILY SCHEDULE - INDEPENDENT SCROLL */}

          <aside className="min-w-0 self-start xl:sticky xl:top-4">

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:border-slate-300 hover:shadow-md xl:flex xl:max-h-[calc(100vh-2rem)] xl:flex-col">

              {/* FIXED SIDEBAR HEADER */}

              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-4">

                <div className="flex items-center gap-2.5">

                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <CalendarCheck2 size={18} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-800">
                      Daily Schedule
                    </h2>

                    <p className="text-[11px] text-slate-400">
                      Posts for selected date
                    </p>
                  </div>

                </div>

                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                  {selectedPosts.length}
                </span>

              </div>

              {/* INDEPENDENTLY SCROLLABLE POSTS */}

              <div className="min-h-0 p-3 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain xl:[scrollbar-color:#cbd5e1_transparent] xl:[scrollbar-width:thin]">

                <ScheduleSidebar
                  date={selectedDate}
                  posts={selectedPosts}
                />

              </div>

            </section>

            {/* INFORMATION FOOTER */}

            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">

              <Sparkles
                size={16}
                className="mt-0.5 shrink-0 text-indigo-500"
              />

              <p className="text-[11px] leading-relaxed text-indigo-700">
                Historical dates show all post statuses. Future dates show upcoming scheduled content.
              </p>

            </div>

          </aside>

        </div>

      ) : null}

    </div>
  );
}
