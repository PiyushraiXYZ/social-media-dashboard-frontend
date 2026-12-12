import { FileText } from 'lucide-react';

import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { parseServerDate } from '../../../utils/date.js';
import { useListAllPostsQuery } from '../api.js';

function getPosts(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.posts)) return data.posts;
  if (Array.isArray(data?.data?.posts)) return data.data.posts;
  return [];
}

function formatStatus(status) {
  return String(status || 'unknown')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function SuperAdminRecentPosts() {
  const { data, isLoading, isError, error } = useListAllPostsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  const recentPosts = getPosts(data)
    .slice()
    .sort((a, b) => {
      const dateA = Date.parse(a.updated_at || a.created_at || '') || 0;
      const dateB = Date.parse(b.updated_at || b.created_at || '') || 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  const columns = [
    {
      key: 'post',
      title: 'Post',
      minWidth: 280,
      render: (post) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
            <FileText size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800" title={post.content_text || post.title || undefined}>
              {post.title || post.generation_title || post.content_text || post.caption || 'Untitled post'}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {String(post.content_text || post.caption || post.text || 'No caption added').replace(/\s+/g, ' ')}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'author',
      title: 'Created by',
      render: (post) => (
        <span className="text-sm text-slate-600">
          {post.author_email || post.user_email || (post.user_id != null ? `User #${post.user_id}` : 'Organization user')}
        </span>
      ),
    },
    {
      key: 'platforms',
      title: 'Platforms',
      render: (post) => {
        const rawPlatforms = post.platforms || post.platform || [];
        const platforms = (Array.isArray(rawPlatforms) ? rawPlatforms : String(rawPlatforms).split(','))
          .map((platform) => typeof platform === 'string' ? platform.trim() : platform?.platform || platform?.name || '')
          .filter(Boolean);

        return platforms.length ? (
          <div className="flex items-center gap-1.5">
            {platforms.slice(0, 3).map((platform, index) => (
              <span key={`${platform}-${index}`} title={platform} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-600">
                <PlatformIcon platform={platform.toLowerCase()} size={15} />
              </span>
            ))}
            {platforms.length > 3 && <span className="text-xs text-slate-500">+{platforms.length - 3}</span>}
          </div>
        ) : <span className="text-xs text-slate-400">No platform</span>;
      },
    },
    {
      key: 'status',
      title: 'Status',
      render: (post) => <StatusBadge status={post.status || 'unknown'} label={formatStatus(post.status)} />,
    },
    {
      key: 'date',
      title: 'Updated',
      render: (post) => <span className="text-xs text-slate-500">{formatDate(post.updated_at || post.created_at)}</span>,
    },
  ];

  return (
    <Card title="Recent posts" subtitle="Latest posts created by users across your organizations">
      {isLoading ? (
        <Skeleton rows={4} />
      ) : isError ? (
        <Alert tone="danger" title="Could not load posts">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      ) : (
        <Table
          columns={columns}
          rows={recentPosts}
          empty="No user posts found across your organizations."
          tableClassName="w-full min-w-[820px]"
        />
      )}
    </Card>
  );
}
