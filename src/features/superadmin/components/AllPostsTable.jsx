
import { useState } from 'react';

import {
  FileText,
  Search,
  RefreshCw,
  CalendarDays,
  Layers3,
  Activity,
  Facebook,
  Instagram,
  Linkedin,
  ArrowUpRight,
  Filter,
  Clock3,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

import { useListAllPostsQuery } from '../api.js';

import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';

import { parseServerDate } from '../../../utils/date.js';

/* ─────────────────────────────────────
   HELPERS
───────────────────────────────────── */

function getPlatforms(post) {
  const raw = post?.platforms || post?.platform || [];
  const values = Array.isArray(raw) ? raw : String(raw).split(',');

  return values
    .map((value) =>
      typeof value === 'string'
        ? value.trim()
        : value?.platform || value?.name || ''
    )
    .filter(Boolean);
}

function platformName(value) {
  const names = {
    linkedin: 'LinkedIn',
    facebook: 'Facebook',
    instagram: 'Instagram',
  };

  const key = String(value).toLowerCase();

  return (
    names[key] ||
    String(value).charAt(0).toUpperCase() + String(value).slice(1)
  );
}

function platformConfig(value) {
  const key = String(value).toLowerCase();

  const configs = {
    facebook: {
      icon: Facebook,
      style: 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100',
    },
    instagram: {
      icon: Instagram,
      style: 'bg-pink-50 text-pink-600 border-pink-100 hover:bg-pink-100',
    },
    linkedin: {
      icon: Linkedin,
      style: 'bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100',
    },
  };

  return configs[key] || {
    icon: Layers3,
    style: 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100',
  };
}

function formatSchedule(value) {
  if (!value) return null;

  const date = parseServerDate(value);

  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function postTitle(post) {
  const title = [
    post?.title,
    post?.generation_title,
    post?.original_title,
    post?.topic,
  ].find(
    (value) => typeof value === 'string' && value.trim()
  );

  return title?.trim() || 'Untitled post';
}

function postPreview(post) {
  const caption = post?.content_text || post?.caption || post?.text;

  if (typeof caption !== 'string' || !caption.trim()) {
    return 'No caption added';
  }

  return caption.trim().replace(/\s+/g, ' ');
}

function statusToneFor(status) {
  const value = String(status || '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

  if (['published', 'posted'].includes(value)) return 'success';

  if (['failed', 'expired'].includes(value)) return 'danger';

  if (['cancelled', 'canceled', 'rejected'].includes(value)) {
    return 'warning';
  }

  if (
    [
      'scheduled',
      'approved',
      'awaiting approval',
      'awaiting hr approval',
      'awaiting admin approval',
    ].includes(value)
  ) {
    return 'info';
  }

  if (
    ['generating', 'publishing', 'in progress'].includes(value)
  ) {
    return 'progress';
  }

  return 'neutral';
}

function statusConfig(status) {
  const value = String(status || 'unknown')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

  if (['published', 'posted'].includes(value)) {
    return {
      dot: 'bg-emerald-500',
      background: 'bg-emerald-50 border-emerald-100 text-emerald-700',
      icon: CheckCircle2,
    };
  }

  if (['failed', 'expired'].includes(value)) {
    return {
      dot: 'bg-rose-500',
      background: 'bg-rose-50 border-rose-100 text-rose-700',
      icon: XCircle,
    };
  }

  if (['cancelled', 'canceled', 'rejected'].includes(value)) {
    return {
      dot: 'bg-amber-500',
      background: 'bg-amber-50 border-amber-100 text-amber-700',
      icon: XCircle,
    };
  }

  if (
    ['generating', 'publishing', 'in progress'].includes(value)
  ) {
    return {
      dot: 'bg-violet-500',
      background: 'bg-violet-50 border-violet-100 text-violet-700',
      icon: Activity,
    };
  }

  if (
    [
      'scheduled',
      'approved',
      'awaiting approval',
      'awaiting hr approval',
      'awaiting admin approval',
    ].includes(value)
  ) {
    return {
      dot: 'bg-blue-500',
      background: 'bg-blue-50 border-blue-100 text-blue-700',
      icon: Clock3,
    };
  }

  return {
    dot: 'bg-slate-400',
    background: 'bg-slate-50 border-slate-200 text-slate-600',
    icon: Activity,
  };
}

/* ─────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────── */

export function AllPostsTable() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useListAllPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton rows={5} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4">
        <Alert tone="danger" title="Could not load posts">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      </div>
    );
  }

  const posts = Array.isArray(data)
    ? data
    : Array.isArray(data?.posts)
      ? data.posts
      : Array.isArray(data?.data?.posts)
        ? data.data.posts
        : [];

  const totalPosts =
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    posts.length;

  const statuses = [
    ...new Set(
      posts.map((post) =>
        String(post.status || 'unknown').toLowerCase()
      )
    ),
  ].sort();

  const query = search.trim().toLowerCase();

  const filteredPosts = posts.filter((post) => {
    const platforms = getPlatforms(post);

    const matchesStatus =
      statusFilter === 'all' ||
      String(post.status || 'unknown').toLowerCase() === statusFilter;

    const searchable = [
      postTitle(post),
      postPreview(post),
      post.id,
      post.user_id,
      post.author_email,
      post.user_email,
      ...platforms,
    ]
      .join(' ')
      .toLowerCase();

    return matchesStatus && (!query || searchable.includes(query));
  });

  const publishedCount = posts.filter((post) =>
    ['published', 'posted'].includes(
      String(post.status || '').toLowerCase()
    )
  ).length;

  const scheduledCount = posts.filter((post) =>
    String(post.status || '').toLowerCase() === 'scheduled'
  ).length;

  const failedCount = posts.filter((post) =>
    ['failed', 'expired'].includes(
      String(post.status || '').toLowerCase()
    )
  ).length;

  /* TABLE COLUMNS */

  const columns = [
    {
      key: 'post',
      title: 'POST DETAILS',
      minWidth: 300,

      render: (post) => (
        <div className="post-identity group/post flex min-w-0 max-w-lg items-start gap-3 py-1">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 transition-all duration-300 group-hover/post:scale-110 group-hover/post:border-indigo-200 group-hover/post:shadow-md group-hover/post:shadow-indigo-100">
            <FileText size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <div
              className="truncate text-sm font-semibold text-slate-800 transition-colors duration-200 group-hover/post:text-indigo-700"
              title={postTitle(post)}
            >
              {postTitle(post)}
            </div>

            <p
              className="mt-1 truncate text-xs leading-relaxed text-slate-500"
              title={postPreview(post)}
            >
              {postPreview(post)}
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <span>Post #{post.id ?? '—'}</span>

              {(post.author_email || post.user_email) ? (
                <>
                  <span>·</span>
                  <span className="max-w-[180px] truncate">
                    {post.author_email || post.user_email}
                  </span>
                </>
              ) : post.user_id != null ? (
                <>
                  <span>·</span>
                  <span>Account #{post.user_id}</span>
                </>
              ) : null}
            </div>
          </div>

          <ArrowUpRight
            size={14}
            className="mt-1 shrink-0 text-slate-300 opacity-0 transition-all duration-200 group-hover/post:-translate-y-0.5 group-hover/post:translate-x-0.5 group-hover/post:text-indigo-500 group-hover/post:opacity-100"
          />
        </div>
      ),
    },

    {
      key: 'platforms',
      title: 'CHANNELS',
      minWidth: 170,

      render: (post) => {
        const platforms = getPlatforms(post);

        return platforms.length ? (
          <div className="flex flex-wrap gap-1.5">
            {platforms.slice(0, 3).map((platform) => {
              const config = platformConfig(platform);
              const Icon = config.icon;

              return (
                <span
                  key={platform}
                  title={platformName(platform)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${config.style}`}
                >
                  <Icon size={12} />
                  {platformName(platform)}
                </span>
              );
            })}

            {platforms.length > 3 && (
              <Badge tone="info">
                +{platforms.length - 3}
              </Badge>
            )}
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            No channels
          </span>
        );
      },
    },

    {
      key: 'status',
      title: 'STATUS',
      width: 160,

      render: (post) => {
        const status = String(post.status || 'unknown')
          .replace(/[_-]+/g, ' ');

        const label = status.replace(
          /\b\w/g,
          (letter) => letter.toUpperCase()
        );

        const config = statusConfig(post.status);
        const Icon = config.icon;

        return (
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${config.background}`}
          >
            <span className="relative flex h-1.5 w-1.5">
              {['generating', 'publishing', 'in progress'].includes(
                String(post.status || '').toLowerCase().replace(/[_-]+/g, ' ')
              ) && (
                <span className={`absolute h-full w-full animate-ping rounded-full opacity-40 ${config.dot}`} />
              )}
              <span className={`relative h-1.5 w-1.5 rounded-full ${config.dot}`} />
            </span>

            <Icon size={12} />
            {label}
          </span>
        );
      },
    },

    {
      key: 'scheduled_at',
      title: 'SCHEDULED FOR',
      width: 190,

      render: (post) => {
        const value =
          post.scheduled_at ||
          post.schedule_at ||
          post.scheduled_time;

        const formatted = formatSchedule(value);

        return formatted ? (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 transition-all duration-200 hover:scale-110 hover:bg-violet-100">
              <CalendarDays size={15} />
            </div>

            <time
              dateTime={value}
              className="text-xs font-medium text-slate-600"
            >
              {formatted}
            </time>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            Not scheduled
          </span>
        );
      },
    },
  ];

  return (
    <section
      className="all-posts-dashboard space-y-5"
      aria-label="Platform posts"
    >

      {/* ───── HEADER ───── */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 shadow-sm">
            <Layers3 size={21} />
          </div>

          <div>
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Platform Posts
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Monitor and manage content across all organizations.
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={refetch}
          loading={isFetching}
          disabled={isFetching}
          className="self-start sm:self-auto"
        >
          <RefreshCw
            size={14}
            className={`mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
          />
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* ───── SUMMARY CARDS ───── */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        <SummaryCard
          label="Total Posts"
          value={totalPosts}
          icon={FileText}
          color="indigo"
        />

        <SummaryCard
          label="Published"
          value={publishedCount}
          icon={CheckCircle2}
          color="emerald"
        />

        <SummaryCard
          label="Scheduled"
          value={scheduledCount}
          icon={CalendarDays}
          color="blue"
        />

        <SummaryCard
          label="Failed"
          value={failedCount}
          icon={XCircle}
          color="rose"
        />

      </div>

      {/* ───── FILTER SECTION ───── */}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:border-indigo-100 hover:shadow-md">

        <div className="mb-3 flex items-center gap-2">
          <Filter size={15} className="text-indigo-500" />

          <h4 className="text-sm font-bold text-slate-800">
            Search & Filters
          </h4>

          {(search || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              className="ml-auto text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-800"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">

          <div className="relative min-w-0">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400"
            />

            <div className="[&_input]:pl-10">
              <Input
                aria-label="Search platform posts"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title, caption, account, or channel"
              />
            </div>
          </div>

          <div className="relative">
            <select
              id="superadmin-post-status-filter"
              aria-label="Filter posts by status"
              className="input h-full min-h-[42px] w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-all duration-200 hover:border-indigo-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All statuses</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status
                    .replace(/[_-]+/g, ' ')
                    .replace(/\b\w/g, (letter) => letter.toUpperCase())}
                </option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* ───── TABLE HEADER ───── */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white px-4 py-3">

          <div>
            <h4 className="text-sm font-bold text-slate-800">
              All Platform Content
            </h4>

            <p className="mt-0.5 text-xs text-slate-500">
              Complete overview of posts and publishing activity.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs font-bold tabular-nums text-indigo-700">
              {filteredPosts.length} Records
            </span>
          </div>

        </div>

        {/* Result Count */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5"
          aria-live="polite"
        >
          <p className="text-xs text-slate-500">
            Showing{' '}
            <span className="font-bold text-slate-800">
              {filteredPosts.length}
            </span>{' '}
            of{' '}
            <span className="font-bold text-slate-800">
              {totalPosts}
            </span>{' '}
            posts
          </p>

          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Auto-sync every 30 seconds
          </p>
        </div>

        {/* Table */}
        <div className="posts-table-content min-w-0 overflow-x-auto">
          <Table
            columns={columns}
            rows={filteredPosts}
            compact
            empty={
              search || statusFilter !== 'all'
                ? 'No posts match these filters.'
                : 'No posts to show yet.'
            }
          />
        </div>
      </div>

      {/* ───── ANIMATIONS ───── */}

      <style>{`
        .all-posts-dashboard {
          animation: postsFadeIn 0.4s ease both;
        }

        .all-posts-dashboard .posts-table-content tbody tr {
          transition:
            background-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .all-posts-dashboard .posts-table-content tbody tr:hover {
          background-color: #f8faff;
          box-shadow: inset 3px 0 0 #6366f1;
        }

        .all-posts-dashboard .posts-table-content tbody tr td {
          transition: color 0.2s ease;
        }

        .all-posts-dashboard .posts-table-content button {
          transition: all 0.2s ease;
        }

        @keyframes postsFadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .all-posts-dashboard,
          .all-posts-dashboard * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

    </section>
  );
}

/* ─────────────────────────────────────
   SUMMARY CARD
───────────────────────────────────── */

function SummaryCard({ label, value, icon: Icon, color }) {
  const styles = {
    indigo: {
      icon: 'bg-indigo-50 text-indigo-600',
      hover: 'hover:border-indigo-200 hover:shadow-indigo-100/70',
    },
    emerald: {
      icon: 'bg-emerald-50 text-emerald-600',
      hover: 'hover:border-emerald-200 hover:shadow-emerald-100/70',
    },
    blue: {
      icon: 'bg-blue-50 text-blue-600',
      hover: 'hover:border-blue-200 hover:shadow-blue-100/70',
    },
    rose: {
      icon: 'bg-rose-50 text-rose-600',
      hover: 'hover:border-rose-200 hover:shadow-rose-100/70',
    },
  };

  const style = styles[color];

  return (
    <div className={`group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-4 ${style.hover}`}>

      <div className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-slate-50 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />

      <div className="relative flex items-center justify-between gap-2">

        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900 transition-colors duration-200 group-hover:text-indigo-700">
            {value}
          </p>
        </div>

        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:rotate-[-8deg] group-hover:scale-110 ${style.icon}`}>
          <Icon size={19} />
        </div>

      </div>
    </div>
  );
}
