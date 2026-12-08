import { useState } from 'react';
import { useListAllPostsQuery } from '../api.js';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { parseServerDate } from '../../../utils/date.js';

function getPlatforms(post) {
  const raw = post?.platforms || post?.platform || [];
  const values = Array.isArray(raw) ? raw : String(raw).split(',');
  return values
    .map((value) => typeof value === 'string' ? value.trim() : value?.platform || value?.name || '')
    .filter(Boolean);
}

function platformName(value) {
  const names = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram' };
  const key = String(value).toLowerCase();
  return names[key] || String(value).charAt(0).toUpperCase() + String(value).slice(1);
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
  const title = [post?.title, post?.generation_title, post?.original_title, post?.topic]
    .find((value) => typeof value === 'string' && value.trim());
  return title?.trim() || 'Untitled post';
}

function postPreview(post) {
  const caption = post?.content_text || post?.caption || post?.text;
  if (typeof caption !== 'string' || !caption.trim()) return 'No caption added';
  return caption.trim().replace(/\s+/g, ' ');
}

function statusToneFor(status) {
  const value = String(status || '').toLowerCase().replace(/[_-]+/g, ' ');
  if (['published', 'posted'].includes(value)) return 'success';
  if (['failed', 'expired'].includes(value)) return 'danger';
  if (['cancelled', 'canceled', 'rejected'].includes(value)) return 'warning';
  if (['scheduled', 'approved', 'awaiting approval', 'awaiting hr approval', 'awaiting admin approval'].includes(value)) return 'info';
  if (['generating', 'publishing', 'in progress'].includes(value)) return 'progress';
  return 'neutral';
}

export function AllPostsTable() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { data, isLoading, isFetching, isError, error, refetch } = useListAllPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  if (isLoading) return <Skeleton rows={5} />;

  if (isError) {
    return (
      <Alert tone="danger" title="Could not load posts">
        {error?.data?.detail || error?.error || 'Network error'}
      </Alert>
    );
  }

  const posts = Array.isArray(data)
    ? data
    : Array.isArray(data?.posts)
      ? data.posts
      : Array.isArray(data?.data?.posts)
        ? data.data.posts
        : [];
  const totalPosts = data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? posts.length;
  const statuses = [...new Set(posts.map((post) => String(post.status || 'unknown').toLowerCase()))].sort();
  const query = search.trim().toLowerCase();
  const filteredPosts = posts.filter((post) => {
    const platforms = getPlatforms(post);
    const matchesStatus = statusFilter === 'all' || String(post.status || 'unknown').toLowerCase() === statusFilter;
    const searchable = [
      postTitle(post), postPreview(post), post.id, post.user_id,
      post.author_email, post.user_email, ...platforms,
    ].join(' ').toLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  });

  const columns = [
    {
      key: 'post',
      title: 'Post',
      minWidth: 300,
      render: (post) => (
        <div className="min-w-0 max-w-lg">
          <div className="truncate font-medium text-slate-900" title={postTitle(post)}>{postTitle(post)}</div>
          <p className="mt-1 truncate text-xs text-slate-500" title={postPreview(post)}>{postPreview(post)}</p>
          <div className="mt-1 text-[11px] text-slate-400">
            Post #{post.id ?? '—'}{(post.author_email || post.user_email) ? ` · ${post.author_email || post.user_email}` : post.user_id != null ? ` · Account #${post.user_id}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'platforms',
      title: 'Channels',
      minWidth: 170,
      render: (post) => {
        const platforms = getPlatforms(post);
        return platforms.length ? (
          <div className="flex flex-wrap gap-1.5">
            {platforms.slice(0, 3).map((platform) => <Badge key={platform} tone="neutral">{platformName(platform)}</Badge>)}
            {platforms.length > 3 && <Badge tone="info">+{platforms.length - 3}</Badge>}
          </div>
        ) : <span className="text-sm text-slate-400">No channels</span>;
      },
    },
    {
      key: 'status',
      title: 'Status',
      width: 150,
      render: (post) => {
        const status = String(post.status || 'unknown').replace(/[_-]+/g, ' ');
        const label = status.replace(/\b\w/g, (letter) => letter.toUpperCase());
        return <Badge tone={statusToneFor(post.status)}>{label}</Badge>;
      },
    },
    {
      key: 'scheduled_at',
      title: 'Scheduled for',
      width: 190,
      render: (post) => {
        const value = post.scheduled_at || post.schedule_at || post.scheduled_time;
        const formatted = formatSchedule(value);
        return formatted
          ? <time dateTime={value} className="text-sm text-slate-600">{formatted}</time>
          : <span className="text-sm text-slate-400">Not scheduled</span>;
      },
    },
  ];

  return (
    <section className="space-y-4" aria-label="Platform posts">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">{totalPosts} platform posts</p>
          <p className="mt-0.5 text-xs text-slate-500">Post data refreshes automatically every 30 seconds.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={refetch} disabled={isFetching}>
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <Input
          aria-label="Search platform posts"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search title, caption, account, or channel"
        />
        <label className="sr-only" htmlFor="superadmin-post-status-filter">Filter posts by status</label>
        <select
          id="superadmin-post-status-filter"
          aria-label="Filter posts by status"
          className="input"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}</option>)}
        </select>
      </div>

      <p className="text-xs text-slate-500" aria-live="polite">Showing {filteredPosts.length} of {totalPosts} posts</p>
      <Table
        columns={columns}
        rows={filteredPosts}
        compact
        empty={search || statusFilter !== 'all' ? 'No posts match these filters.' : 'No posts to show yet.'}
      />
    </section>
  );
}
