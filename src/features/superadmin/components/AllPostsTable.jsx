import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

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
  Clock3,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  SearchX,
  Inbox,
} from 'lucide-react';

import { useListAllPostsQuery, useListAllUsersQuery, useListOrganizationsQuery } from '../api.js';

import { Table } from '../../../components/ui/Table/Table.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';

import { parseServerDate } from '../../../utils/date.js';
import { PATHS } from '../../../routes/routePaths.js';
import { PostThumbnailPreview } from '../../posts/components/PostThumbnailPreview.jsx';

/* ─────────────────────────────────────
   HELPERS
───────────────────────────────────── */

const normalizeStatus = (status) =>
  String(status || 'unknown')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

const titleCase = (text) =>
  String(text).replace(/\b\w/g, (letter) => letter.toUpperCase());

function statusLabel(status) {
  const value = normalizeStatus(status);
  if (['awaiting hr approval', 'pending hr approval', 'hr approval pending', 'awaiting hr'].includes(value)) {
    return 'Awaiting admin approval';
  }
  if (['awaiting admin approval', 'pending admin approval', 'admin approval pending', 'awaiting admin'].includes(value)) {
    return 'Admin Review';
  }
  return titleCase(value);
}

function isRejectedPost(post) {
  const status = normalizeStatus(post.status).replace(/\s+/g, '_');
  const adminStatus = String(post.admin_status || '').toLowerCase().replace(/[\s-]+/g, '_');
  return status === 'rejected' || adminStatus === 'rejected' || Boolean(
    post.admin_rejection_reason ||
    post.admin_reject_reason ||
    post.admin_rejection_message ||
    post.rejection_reason ||
    post.rejected_reason
  );
}

function normalizedPostStatus(post) {
  return isRejectedPost(post) ? 'rejected' : String(post.status || 'unknown').toLowerCase();
}

function postOwnerRole(post, organizations, scopedAdminId, scopedAdminEmail) {
  const role = String(post.user?.role ?? post.user?.user_role ?? post.author?.role ?? post.owner?.role ?? post.role ?? '').trim().toLowerCase();
  if (role === 'admin' || role === 'superadmin') return 'admin';
  if (role === 'user') return 'user';

  const ownerId = post.user?.id ?? post.user_id ?? post.author?.id ?? post.owner?.id;
  const ownerEmail = String(post.user?.email ?? post.author?.email ?? post.owner?.email ?? post.author_email ?? post.user_email ?? '').trim().toLowerCase();
  if (scopedAdminId != null && ownerId != null && String(ownerId) === String(scopedAdminId)) return 'admin';
  if (scopedAdminEmail && ownerEmail && ownerEmail === String(scopedAdminEmail).trim().toLowerCase()) return 'admin';
  const isAdmin = organizations.some((organization) => {
    const adminId = organization.admin_id ?? organization.admin?.id ?? organization.admin_user_id ?? organization.id;
    const adminEmail = String(organization.admin_email ?? organization.admin?.email ?? '').trim().toLowerCase();
    return (ownerId != null && adminId != null && String(ownerId) === String(adminId))
      || Boolean(ownerEmail && adminEmail && ownerEmail === adminEmail);
  });
  return isAdmin ? 'admin' : 'user';
}

const PUBLISHED = ['published', 'posted'];
const FAILED = ['failed', 'expired'];
const IN_PROGRESS = ['generating', 'publishing', 'in progress'];

// A card/chip value may stand for a group of raw statuses
const STATUS_GROUPS = {
  published: PUBLISHED,
  failed: FAILED,
};

function matchesStatusFilter(post, filter) {
  if (filter === 'all') return true;
  const status = normalizedPostStatus(post);
  const group = STATUS_GROUPS[filter];
  return group ? group.includes(status) : status === filter;
}

function getPlatforms(post) {
  const raw = post?.platforms || post?.platform || [];
  const values = Array.isArray(raw) ? raw.flat(Infinity) : String(raw).split(',');
  const seen = new Set();

  return values.reduce((platforms, value) => {
    const name = typeof value === 'string'
      ? value.trim()
      : value?.platform || value?.name || '';
    const key = String(name).trim().toLowerCase();

    // API data can contain the same destination in different casing, such as
    // `LinkedIn` and `linkedin`. Show one badge per platform.
    if (!key || seen.has(key)) return platforms;
    seen.add(key);
    platforms.push(key);
    return platforms;
  }, []);
}

function platformName(value) {
  const names = {
    linkedin: 'LinkedIn',
    facebook: 'Facebook',
    instagram: 'Instagram',
  };
  const key = String(value).toLowerCase();
  return names[key] || String(value).charAt(0).toUpperCase() + String(value).slice(1);
}

function PlatformFilterIcon({ platform }) {
  const key = String(platform || '').toLowerCase();
  const Icon = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin }[key] || Layers3;
  const color = {
    facebook: 'bg-[#1877F2]',
    instagram: 'bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600',
    linkedin: 'bg-[#0A66C2]',
  }[key] || 'bg-slate-500';

  return (
    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white shadow-sm ${color}`} aria-hidden="true">
      <Icon size={16} />
    </span>
  );
}

function platformConfig(value) {
  const key = String(value).toLowerCase();

  const configs = {
    facebook: { icon: Facebook, style: 'bg-blue-50 text-blue-600 ring-blue-100 hover:bg-blue-600 hover:text-white' },
    instagram: { icon: Instagram, style: 'bg-pink-50 text-pink-600 ring-pink-100 hover:bg-pink-600 hover:text-white' },
    linkedin: { icon: Linkedin, style: 'bg-sky-50 text-sky-600 ring-sky-100 hover:bg-sky-600 hover:text-white' },
  };

  return (
    configs[key] || {
      icon: Layers3,
      style: 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-600 hover:text-white',
    }
  );
}

function formatSchedule(value) {
  if (!value) return null;
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return null;

  return {
    day: new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date),
    time: new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date),
  };
}

function postTitle(post) {
  const title = [post?.title, post?.generation_title, post?.original_title, post?.topic].find(
    (value) => typeof value === 'string' && value.trim()
  );
  return title?.trim() || 'Untitled post';
}

function postPreview(post) {
  const caption = post?.content_text || post?.caption || post?.text;
  if (typeof caption !== 'string' || !caption.trim()) return 'No caption added';
  return caption.trim().replace(/\s+/g, ' ');
}

function postBrandName(brand) {
  return typeof brand === 'string' ? brand : brand?.name ?? brand?.brand_name ?? brand?.brandName;
}

function postBrands(post) {
  if (Array.isArray(post?.brands)) return post.brands;
  return post?.brand ? [post.brand] : [];
}

function postBrandKey(brand) {
  const name = postBrandName(brand)?.trim();
  if (name) return `name:${name.toLowerCase()}`;
  const id = brand?.id ?? brand?.brand_id;
  return id != null ? `id:${id}` : null;
}

function responseUsers(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data?.users)) return data.data.users;
  return [];
}

function statusConfig(status) {
  const value = normalizeStatus(status);

  if (PUBLISHED.includes(value)) {
    return { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70', chip: 'emerald', icon: CheckCircle2 };
  }
  if (FAILED.includes(value)) {
    return { dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 ring-rose-200/70', chip: 'rose', icon: XCircle };
  }
  if (['cancelled', 'canceled', 'rejected'].includes(value)) {
    return { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-200/70', chip: 'amber', icon: XCircle };
  }
  if (IN_PROGRESS.includes(value)) {
    return { dot: 'bg-violet-500', pill: 'bg-violet-50 text-violet-700 ring-violet-200/70', chip: 'violet', icon: Activity };
  }
  if (
    ['scheduled', 'approved', 'awaiting approval', 'awaiting hr approval', 'awaiting admin approval'].includes(value)
  ) {
    return { dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 ring-blue-200/70', chip: 'blue', icon: Clock3 };
  }
  return { dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600 ring-slate-200', chip: 'slate', icon: Activity };
}

function initialsOf(email) {
  if (!email) return '';
  return String(email).trim().slice(0, 2).toUpperCase();
}

/* ─────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────── */

export function AllPostsTable({ adminId = null, adminEmail = null } = {}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [ownerRoleFilter, setOwnerRoleFilter] = useState('all');

  const { data, isLoading, isFetching, isError, error, refetch } = useListAllPostsQuery(
    adminId == null ? undefined : { adminId },
    {
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
      pollingInterval: 30_000,
    }
  );
  const managedUsersQuery = useListAllUsersQuery(
    { page: 1, limit: 1000, role: 'USER', adminId },
    { skip: adminId == null, refetchOnMountOrArgChange: true }
  );
  const organizationsQuery = useListOrganizationsQuery(undefined, { skip: adminId != null });
  const organizationData = organizationsQuery.data;
  const organizations = Array.isArray(organizationData)
    ? organizationData
    : Array.isArray(organizationData?.organizations)
      ? organizationData.organizations
      : Array.isArray(organizationData?.data?.organizations)
        ? organizationData.data.organizations
        : [];

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <Skeleton rows={6} />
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

  const responsePosts = Array.isArray(data)
    ? data
    : Array.isArray(data?.posts)
      ? data.posts
      : Array.isArray(data?.data?.posts)
        ? data.data.posts
        : [];

  const posts = adminId == null
    ? responsePosts
    : responsePosts.filter((post) => {
        const postAdminId = post.admin_id ?? post.admin?.id ?? post.owner_admin_id ??
          post.user?.admin_id ?? post.user?.admin?.id ?? post.managed_by?.id;
        const postAdminEmail = post.admin?.email ?? post.admin_email ?? post.user?.admin?.email ??
          post.user?.email ?? post.author_email ?? post.user_email;
        const matchesAdminId = postAdminId != null && String(postAdminId) === String(adminId);
        const matchesAdminEmail = adminEmail && postAdminEmail &&
          String(postAdminEmail).trim().toLowerCase() === String(adminEmail).trim().toLowerCase();
        return Boolean(matchesAdminId || matchesAdminEmail);
      });

  const totalPosts =
    adminId == null
      ? data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? posts.length
      : posts.length;

  // Counts per raw status (for chips)
  const statusCounts = posts.reduce((acc, post) => {
    const key = normalizedPostStatus(post);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const statuses = Object.keys(statusCounts).sort();

  const brandOptionsMap = new Map();
  responseUsers(managedUsersQuery.data).forEach((user) => {
    const brands = Array.isArray(user.brands) ? user.brands : user.brand ? [user.brand] : [];
    brands.forEach((brand) => {
      const key = postBrandKey(brand);
      const name = postBrandName(brand)?.trim();
      if (key && name && !brandOptionsMap.has(key)) brandOptionsMap.set(key, { key, name, count: 0 });
    });
  });
  posts.forEach((post) => {
    postBrands(post).forEach((brand) => {
      const key = postBrandKey(brand);
      const name = postBrandName(brand)?.trim();
      if (!key || !name) return;
      const option = brandOptionsMap.get(key) || { key, name, count: 0 };
      option.count += 1;
      brandOptionsMap.set(key, option);
    });
  });
  const brandOptions = [...brandOptionsMap.values()].sort((a, b) => a.name.localeCompare(b.name));

  const platformOptionsMap = new Map();
  posts.forEach((post) => {
    getPlatforms(post).forEach((platform) => {
      const option = platformOptionsMap.get(platform) || { value: platform, count: 0 };
      option.count += 1;
      platformOptionsMap.set(platform, option);
    });
  });
  const platformOptions = [...platformOptionsMap.values()].sort((a, b) =>
    platformName(a.value).localeCompare(platformName(b.value))
  );

  const query = search.trim().toLowerCase();

  const filteredPosts = posts.filter((post) => {
    const platforms = getPlatforms(post);

    const searchable = [
      postTitle(post),
      postPreview(post),
      post.id,
      post.user_id,
      post.author_email,
      post.user_email,
      ...platforms,
      ...postBrands(post).map(postBrandName),
    ]
      .join(' ')
      .toLowerCase();

    const matchesBrand = brandFilter === 'all' || postBrands(post).some((brand) => postBrandKey(brand) === brandFilter);
    const matchesPlatform = platformFilter === 'all' || platforms.includes(platformFilter);
    const matchesOwnerRole = ownerRoleFilter === 'all' || postOwnerRole(post, organizations, adminId, adminEmail) === ownerRoleFilter;
    return matchesStatusFilter(post, statusFilter) && matchesBrand && matchesPlatform && matchesOwnerRole && (!query || searchable.includes(query));
  });

  const countGroup = (list) =>
    posts.filter((post) => list.includes(String(post.status || '').toLowerCase())).length;

  const publishedCount = countGroup(PUBLISHED);
  const scheduledCount = countGroup(['scheduled']);
  const failedCount = countGroup(FAILED);

  const hasFilters = !!search || statusFilter !== 'all' || brandFilter !== 'all' || platformFilter !== 'all' || ownerRoleFilter !== 'all';
  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setBrandFilter('all');
    setPlatformFilter('all');
    setOwnerRoleFilter('all');
  };

  /* TABLE COLUMNS */

  const columns = [
    {
      key: 'post',
      title: 'POST',
      width: '45%',
      cellClassName: 'max-w-0',
      render: (post) => {
        const owner = post.author_email || post.user_email;
        const postAdminEmail = post.admin?.email ?? post.admin_email ?? post.user?.admin?.email ??
          post.user?.email ?? post.author_email ?? post.user_email;

        return (
          <div className="group/post flex min-w-0 items-center gap-3 py-1">
            <PostThumbnailPreview post={post} />

            <div className="min-w-0 flex-1">
              <p
                className="truncate text-sm font-semibold text-slate-900 transition-colors duration-200 group-hover/post:text-blue-700"
                title={postTitle(post)}
              >
                {postTitle(post)}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500" title={postPreview(post)}>
                {postPreview(post)}
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-500">
                  #{post.id ?? '-'}
                </span>
                {owner ? (
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[8px] font-bold text-slate-600">
                      {initialsOf(owner)}
                    </span>
                    <span className="max-w-[170px] truncate">{owner}</span>
                  </span>
                ) : post.user_id != null ? (
                  <span>Account #{post.user_id}</span>
                ) : null}
              </div>
              <div className="mt-1 space-y-1 text-[10px] leading-4 text-slate-500">
                <p>
                  <span className="font-semibold text-slate-600">Admin:</span>{' '}
                  {post.admin ? (
                    <>
                      {post.admin.name || 'Name unavailable'}
                      {post.admin.email && <span>{post.admin.name ? ` · ${post.admin.email}` : ` (${post.admin.email})`}</span>}
                    </>
                  ) : postAdminEmail ? postAdminEmail : post.admin === null ? 'Unassigned' : 'Admin data unavailable'}
                </p>
                <div className="flex flex-wrap items-start gap-x-1 gap-y-0.5">
                  <span className="shrink-0 font-semibold text-slate-600">Brand:</span>
                  {Array.isArray(post.brands) ? (
                    post.brands.length ? (
                      <ul aria-label={`Brands for post ${post.id ?? ''}`} className="flex flex-wrap gap-1">
                        {post.brands.map((brand, index) => {
                          const name = postBrandName(brand);
                          return name ? (
                            <li key={brand?.id ?? `${name}-${index}`} className="break-words rounded bg-indigo-50 px-1.5 text-indigo-700">
                              {name}
                            </li>
                          ) : null;
                        })}
                      </ul>
                    ) : <span>No brands</span>
                  ) : <span>Brand data unavailable</span>}
                </div>
              </div>
            </div>
          </div>
        );
      },
    },

    {
      key: 'platforms',
      title: 'CHANNELS',
      width: 96,
      headerClassName: 'hidden sm:table-cell',
      cellClassName: 'hidden sm:table-cell',
      render: (post) => {
        const platforms = getPlatforms(post);

        if (!platforms.length) {
          return <span className="text-xs font-medium text-slate-400">No channels</span>;
        }

        return (
          <div className="flex items-center -space-x-1.5">
            {platforms.slice(0, 4).map((platform) => {
              const config = platformConfig(platform);
              const Icon = config.icon;

              return (
                <span
                  key={platform}
                  title={platformName(platform)}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-full ring-2 transition-all duration-200 hover:z-10 hover:-translate-y-1 hover:scale-110 hover:shadow-md ${config.style}`}
                >
                  <Icon size={14} />
                </span>
              );
            })}

            {platforms.length > 4 && (
              <span className="relative flex h-8 min-w-8 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[11px] font-bold text-slate-600 ring-2 ring-white">
                +{platforms.length - 4}
              </span>
            )}
          </div>
        );
      },
    },

    {
      key: 'status',
      title: 'STATUS',
      width: 135,
      render: (post) => {
        const displayStatus = normalizedPostStatus(post);
        const config = statusConfig(displayStatus);
        const Icon = config.icon;
        const running = IN_PROGRESS.includes(normalizeStatus(displayStatus));

        return (
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${config.pill}`}
          >
            <span className="relative flex h-1.5 w-1.5">
              {running && (
                <span className={`absolute h-full w-full animate-ping rounded-full opacity-50 ${config.dot}`} />
              )}
              <span className={`relative h-1.5 w-1.5 rounded-full ${config.dot}`} />
            </span>
            <Icon size={12} />
            {statusLabel(displayStatus)}
          </span>
        );
      },
    },

    {
      key: 'scheduled_at',
      title: 'SCHEDULED FOR',
      width: 145,
      headerClassName: 'hidden lg:table-cell',
      cellClassName: 'hidden lg:table-cell',
      render: (post) => {
        const value = post.scheduled_at || post.schedule_at || post.scheduled_time;
        const formatted = formatSchedule(value);

        return formatted ? (
          <div className="group/date flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-all duration-200 group-hover/date:scale-110 group-hover/date:bg-indigo-600 group-hover/date:text-white">
              <CalendarDays size={15} />
            </div>
            <time dateTime={value} className="leading-tight">
              <span className="block text-xs font-semibold text-slate-700">{formatted.day}</span>
              <span className="block text-[11px] text-slate-400">{formatted.time}</span>
            </time>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400">Not scheduled</span>
        );
      },
    },

    {
      key: 'view',
      title: 'ACTION',
      width: 52,
      render: (post) => (
        <button
          type="button"
          disabled={post.id == null}
          onClick={() => navigate(PATHS.postView(post.id), { state: { post } })}
          aria-label={`View post ${post.id ?? ''}`}
          title="View post"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-600 hover:bg-blue-600 hover:text-white hover:shadow-md hover:shadow-blue-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600 disabled:hover:shadow-sm"
        >
          <Eye size={16} />
        </button>
      ),
    },
  ];

  return (
    <section className="all-posts space-y-5" aria-label="Platform posts">
      {/* ───── HEADER ───── */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 transition-transform duration-300 hover:rotate-3 hover:scale-105">
            <Layers3 size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">{adminId == null ? 'Platform Posts' : 'Admin Posts'}</h3>
            <p className="mt-0.5 text-sm text-slate-500">
              Monitor content and publishing activity across all organizations.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="group inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 sm:self-auto"
        >
          <RefreshCw
            size={15}
            className={isFetching ? 'animate-spin' : 'transition-transform duration-500 group-hover:rotate-180'}
          />
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* ───── SUMMARY CARDS (click to filter) ───── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Total posts"
          value={totalPosts}
          total={totalPosts}
          icon={FileText}
          color="blue"
          active={statusFilter === 'all'}
          onClick={() => setStatusFilter('all')}
        />
        <SummaryCard
          label="Published"
          value={publishedCount}
          total={totalPosts}
          icon={CheckCircle2}
          color="emerald"
          active={statusFilter === 'published'}
          onClick={() => setStatusFilter(statusFilter === 'published' ? 'all' : 'published')}
        />
        <SummaryCard
          label="Scheduled"
          value={scheduledCount}
          total={totalPosts}
          icon={CalendarDays}
          color="indigo"
          active={statusFilter === 'scheduled'}
          onClick={() => setStatusFilter(statusFilter === 'scheduled' ? 'all' : 'scheduled')}
        />
        <SummaryCard
          label="Failed"
          value={failedCount}
          total={totalPosts}
          icon={XCircle}
          color="rose"
          active={statusFilter === 'failed'}
          onClick={() => setStatusFilter(statusFilter === 'failed' ? 'all' : 'failed')}
        />
      </div>

      {/* ───── TABLE CARD ───── */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg hover:shadow-slate-900/5">
        {/* Fetching progress line */}
        {isFetching && (
          <div className="absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden bg-blue-100">
            <div className="posts-bar h-full w-1/3 bg-gradient-to-r from-blue-500 to-indigo-500" />
          </div>
        )}

        {/* Toolbar */}
        <div className="space-y-3 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="group relative min-w-0 flex-1">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600 group-hover:text-blue-500"
              />
              <input
                type="text"
                aria-label="Search platform posts"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title, caption, account or channel"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <select
              aria-label="Filter posts by brand"
              value={brandFilter}
              onChange={(event) => setBrandFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 sm:w-56"
            >
              <option value="all">All brands ({posts.length})</option>
              {brandOptions.map((brand) => (
                <option key={brand.key} value={brand.key}>{brand.name} ({brand.count})</option>
              ))}
            </select>

            <div className="flex w-full shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:w-auto" role="group" aria-label="Filter posts by platform">
              {[
                { value: 'all', label: 'All platforms', count: posts.length },
                ...platformOptions,
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={platformFilter === item.value}
                  aria-label={`${item.value === 'all' ? item.label : platformName(item.value)}: ${item.count} posts`}
                  title={item.value === 'all' ? item.label : platformName(item.value)}
                  onClick={() => setPlatformFilter(item.value)}
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 ${platformFilter === item.value ? ({
                    all: 'bg-indigo-600 shadow-sm ring-1 ring-indigo-600',
                    facebook: 'bg-[#1877F2] shadow-sm ring-1 ring-[#1877F2]',
                    instagram: 'bg-[#C13584] shadow-sm ring-1 ring-[#C13584]',
                    linkedin: 'bg-[#0A66C2] shadow-sm ring-1 ring-[#0A66C2]',
                  }[item.value] || 'bg-indigo-600 shadow-sm ring-1 ring-indigo-600') : 'hover:bg-white/80'}`}
                >
                  {item.value === 'all' ? (
                    <span className={`grid h-7 w-7 place-items-center rounded-lg ${platformFilter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'}`}><Layers3 size={17} /></span>
                  ) : <PlatformFilterIcon platform={item.value} />}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter posts by owner role"
              value={ownerRoleFilter}
              onChange={(event) => setOwnerRoleFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 sm:w-40"
            >
              <option value="all">All owners</option>
              <option value="admin">Admin posts</option>
              <option value="user">User posts</option>
            </select>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 font-bold tabular-nums text-blue-700 ring-1 ring-blue-100">
                {filteredPosts.length} of {totalPosts}
              </span>
              <span className="hidden items-center gap-1.5 font-medium text-slate-400 md:flex">
                <span className="relative flex h-2 w-2">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-emerald-500" />
                </span>
              </span>
            </div>
          </div>

          {/* Status chips */}
          <div className="flex w-full flex-wrap items-center gap-2 px-1 pb-1" role="group" aria-label="Filter posts by status">
            <FilterChip
              label="All"
              count={posts.length}
              active={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
            />
            {statuses.map((status) => (
              <FilterChip
                key={status}
                label={statusLabel(status)}
                count={statusCounts[status]}
                dot={statusConfig(status).dot}
                active={statusFilter === status}
                onClick={() => setStatusFilter(statusFilter === status ? 'all' : status)}
              />
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-blue-600 transition-all hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X size={13} />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Table or empty state */}
        <div aria-live="polite">
          {filteredPosts.length === 0 ? (
            <div className="posts-fade flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                {hasFilters ? <SearchX size={26} /> : <Inbox size={26} />}
              </div>
              <p className="text-sm font-bold text-slate-800">
                {hasFilters ? 'No posts match these filters' : 'No posts to show yet'}
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                {hasFilters
                  ? 'Try a different search term or clear the filters to see everything.'
                  : 'Posts created across organizations will appear here.'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/35 hover:brightness-110 active:translate-y-0 active:scale-95"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="posts-table min-w-0 overflow-hidden">
              <Table columns={columns} rows={filteredPosts} compact tableClassName="w-full table-fixed" empty="No posts to show yet." />
            </div>
          )}
        </div>
      </div>

      <style>{`
        .all-posts { animation: postsFade 0.4s ease both; }
        .posts-fade { animation: postsFade 0.3s ease both; }
        .posts-bar { animation: postsBar 1.1s ease-in-out infinite; }

        .all-posts .posts-table thead th {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: #64748b;
          background-color: #f8fafc;
        }

        .all-posts .posts-table tbody tr {
          transition: background-color 0.2s ease, box-shadow 0.2s ease;
        }

        .all-posts .posts-table tbody tr:hover {
          background-color: #f5f8ff;
          box-shadow: inset 3px 0 0 #2563eb;
        }

        @keyframes postsFade {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes postsBar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(400%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .all-posts, .all-posts * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </section>
  );
}

/* ─────────────────────────────────────
   FILTER CHIP
───────────────────────────────────── */

function FilterChip({ label, count, active, dot, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-95',
        active
          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25 ring-blue-600'
          : 'bg-white text-slate-600 ring-slate-200 hover:-translate-y-0.5 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200',
      ].join(' ')}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : dot}`} />}
      {label}
      <span
        className={[
          'rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums',
          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
        ].join(' ')}
      >
        {count}
      </span>
    </button>
  );
}

/* ─────────────────────────────────────
   SUMMARY CARD
───────────────────────────────────── */

const CARD_STYLES = {
  blue: { icon: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500', ring: 'ring-blue-500/40 border-blue-300', hover: 'hover:border-blue-200 hover:shadow-blue-900/10', iconHover: 'group-hover:bg-blue-600 group-hover:text-white' },
  emerald: { icon: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500', ring: 'ring-emerald-500/40 border-emerald-300', hover: 'hover:border-emerald-200 hover:shadow-emerald-900/10', iconHover: 'group-hover:bg-emerald-600 group-hover:text-white' },
  indigo: { icon: 'bg-indigo-50 text-indigo-600', bar: 'bg-indigo-500', ring: 'ring-indigo-500/40 border-indigo-300', hover: 'hover:border-indigo-200 hover:shadow-indigo-900/10', iconHover: 'group-hover:bg-indigo-600 group-hover:text-white' },
  rose: { icon: 'bg-rose-50 text-rose-600', bar: 'bg-rose-500', ring: 'ring-rose-500/40 border-rose-300', hover: 'hover:border-rose-200 hover:shadow-rose-900/10', iconHover: 'group-hover:bg-rose-600 group-hover:text-white' },
};

function SummaryCard({ label, value, total, icon: Icon, color, active, onClick }) {
  const style = CARD_STYLES[color];
  const percent = total > 0 ? Math.min(100, Math.round((Number(value) / total) * 100)) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        'group relative overflow-hidden rounded-2xl border bg-white p-4 text-left shadow-sm transition-all duration-300',
        'hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.99]',
        active ? `ring-2 ${style.ring}` : `border-slate-200 ${style.hover}`,
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 ${style.icon} ${style.iconHover}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-700 ${style.bar}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="text-[11px] font-semibold tabular-nums text-slate-400">{percent}%</span>
      </div>
    </button>
  );
}
