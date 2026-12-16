import { useEffect, useState } from 'react';

import {
  Building2,
  Users,
  FileText,
  Facebook,
  Instagram,
  Linkedin,
  Eye,
  RefreshCw,
  ArrowUpRight,
  Globe2,
  Mail,
  MapPin,
  ShieldCheck,
  Activity,
  Layers3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import {
  useListOrganizationsQuery,
  useListAllUsersQuery,
  useGetOrganizationDetailQuery,
  useGetManagedUserQuery,
} from '../api.js';

import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { getDeletedAdminIds } from '../deletedAccounts.js';
import { AllPostsTable } from './AllPostsTable.jsx';
import { ProfileAvatar } from '../../../components/ui/Avatar/ProfileAvatar.jsx';

const getOrganizationName = (organization) =>
  organization.org_name ||
  organization.organization_name ||
  organization.name ||
  'Unnamed organization';

const getOrganizationEmail = (organization) =>
  organization.admin_email ||
  organization.email ||
  organization.admin?.email ||
  'No email available';

const getUserCount = (organization) =>
  organization.user_count ??
  organization.total_users ??
  organization.users_count ??
  organization.metrics?.users ??
  organization.users?.length;

const getPostCount = (organization) =>
  organization.post_count ??
  organization.total_posts ??
  organization.posts_count ??
  organization.metrics?.posts ??
  organization.posts?.length;

export function OrganizationsTable() {
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useListOrganizationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  const [selectedOrganization, setSelectedOrganization] = useState(null);
  const [selectedUsersOrganization, setSelectedUsersOrganization] = useState(null);
  const [selectedPostsOrganization, setSelectedPostsOrganization] = useState(null);

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-6 w-48 animate-pulse rounded-lg bg-slate-100" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <Skeleton rows={5} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-white p-5">
        <Alert tone="danger" title="Unable to load organizations">
          {error?.data?.detail || error?.error || 'A network error occurred. Please try again.'}
        </Alert>
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={refetch}>
            <RefreshCw size={14} className="mr-2" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const listedOrganizations = Array.isArray(data)
    ? data
    : Array.isArray(data?.organizations)
      ? data.organizations
      : Array.isArray(data?.data?.organizations)
        ? data.data.organizations
        : [];
  const deletedAdminIds = new Set(getDeletedAdminIds());
  const orgs = listedOrganizations.filter((organization) => {
    const adminId = organization.admin_id ?? organization.admin?.id ?? organization.id;
    return !organization.admin?.is_deleted &&
      !organization.admin?.deleted_at &&
      (adminId == null || !deletedAdminIds.has(String(adminId)));
  });

  const totalOrganizations =
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    orgs.length;

  const socialTotals = data?.social_totals || data?.data?.social_totals;
  const socialAccountTotal = socialTotals
    ? Object.values(socialTotals).reduce(
        (sum, value) => sum + (Number(value) || 0),
        0,
      )
    : null;

  const columns = [
    {
      key: 'org',
      title: 'ADMIN',
      render: (organization) => (
        <div className="flex min-w-[230px] items-center gap-3 py-1">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            {organization.profile_image || organization.admin?.profile_image ? (
              <ProfileAvatar
                user={{
                  profile_image: organization.profile_image || organization.admin?.profile_image,
                  name: getOrganizationName(organization),
                }}
                alt={`${getOrganizationName(organization)} profile picture`}
              />
            ) : (
              <Building2 size={19} strokeWidth={1.8} />
            )}
          </div>
          <div className="min-w-0">
            <p className="max-w-[240px] truncate text-sm font-semibold text-slate-800">
              {getOrganizationName(organization)}
            </p>
            <p className="mt-1 flex max-w-[240px] items-center gap-1.5 truncate text-xs text-slate-500">
              <Mail size={12} className="shrink-0 text-slate-400" />
              <span className="truncate">{getOrganizationEmail(organization)}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'users',
      title: 'USERS',
      render: (organization) => (
        <UserCountButton organization={organization} onClick={() => setSelectedUsersOrganization(organization)} />
      ),
    },
    {
      key: 'posts',
      title: 'POSTS',
      render: (organization) => <PostsCountButton organization={organization} onClick={() => setSelectedPostsOrganization(organization)} />,
    },
    {
      key: 'social',
      title: 'CONNECTED CHANNELS',
      render: (organization) => {
        const accounts = organization.social_accounts || {};
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <SocialCount icon={Facebook} value={accounts.facebook} color="blue" label="Facebook" />
            <SocialCount icon={Instagram} value={accounts.instagram} color="pink" label="Instagram" />
            <SocialCount icon={Linkedin} value={accounts.linkedin} color="sky" label="LinkedIn" />
          </div>
        );
      },
    },
    {
      key: 'action',
      title: '',
      render: (organization) => {
        const adminId =
          organization.admin_id ?? organization.admin?.id ?? organization.id;
        return (
          <button
            type="button"
            disabled={adminId == null}
            onClick={() => setSelectedOrganization(organization)}
            aria-label={`View ${getOrganizationName(organization)}`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Eye size={14} />
            View details
            <ArrowUpRight size={13} />
          </button>
        );
      },
    },
  ];

  return (
    <section className="org-management space-y-5">
      {/* Page introduction */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <Layers3 size={14} />
            Workspace overview
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Admin Management
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Monitor admin accounts, manage access permissions, oversee user activities and track platform content.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={refetch}
          loading={isFetching}
          disabled={isFetching}
        >
          <RefreshCw
            size={14}
            className={`mr-2 ${isFetching ? 'animate-spin' : ''}`}
          />
          {isFetching ? 'Refreshing' : 'Refresh data'}
        </Button>
      </div>

      {/* Overview metrics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <OverviewCard
          icon={Building2}
          label="Total Admins"
          value={totalOrganizations}
          helper="Registered workspaces"
          tone="indigo"
        />
        <OverviewCard
          icon={Globe2}
          label="Connected social accounts"
          value={socialAccountTotal ?? '—'}
          helper="Across all organizations"
          tone="emerald"
        />
        <OverviewCard
          icon={Activity}
          label="Data synchronization"
          value={isFetching ? 'Updating' : 'Up to date'}
          helper={isFetching ? 'Fetching latest information' : 'Last available data loaded'}
          tone={isFetching ? 'amber' : 'blue'}
          indicator={!isFetching}
        />
      </div>

      {/* Social channel summary */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Social channel overview</h3>
            <p className="mt-0.5 text-xs text-slate-500">Connected accounts by platform</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SocialSummary icon={Facebook} label="Facebook" value={socialTotals?.facebook} color="blue" />
          <SocialSummary icon={Instagram} label="Instagram" value={socialTotals?.instagram} color="pink" />
          <SocialSummary icon={Linkedin} label="LinkedIn" value={socialTotals?.linkedin} color="sky" />
        </div>
      </div>

      {/* Organization list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">All admins</h3>
            <p className="mt-1 text-xs text-slate-500">
              A complete list of admins registered on the platform.
            </p>
          </div>
          <Badge tone="info">{orgs.length} records</Badge>
        </div>

        {orgs.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Building2 size={21} />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">No organizations found</h4>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Organizations will appear here once they have been registered.
            </p>
          </div>
        ) : (
          <div className="org-table-content min-w-0 overflow-x-auto">
            <Table columns={columns} rows={orgs} empty="No organizations yet." />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{orgs.length}</span> organizations
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-500" aria-live="polite">
            <span className={`h-1.5 w-1.5 rounded-full ${isFetching ? 'animate-pulse bg-amber-500' : 'bg-emerald-500'}`} />
            {isFetching ? 'Sync in progress' : 'Automatically syncs every 30 seconds'}
          </p>
        </div>
      </div>

      {selectedOrganization && (
        <OrgDetailModal
          organization={selectedOrganization}
          adminId={
            selectedOrganization.admin_id ??
            selectedOrganization.admin?.id ??
            selectedOrganization.id
          }
          onClose={() => setSelectedOrganization(null)}
        />
      )}

      <ManagedUsersModal
        organization={selectedUsersOrganization}
        onClose={() => setSelectedUsersOrganization(null)}
      />

      {selectedPostsOrganization && (
        <Modal
          open
          onClose={() => setSelectedPostsOrganization(null)}
          title={`Posts for ${getOrganizationName(selectedPostsOrganization)}`}
          panelClassName="max-w-6xl"
          contentClassName="px-3 py-3 sm:px-5"
          footer={<Button variant="outline" onClick={() => setSelectedPostsOrganization(null)}>Close</Button>}
        >
          <AllPostsTable
            adminId={selectedPostsOrganization.admin_id ?? selectedPostsOrganization.admin?.id ?? selectedPostsOrganization.id}
            adminEmail={selectedPostsOrganization.admin_email ?? selectedPostsOrganization.email ?? selectedPostsOrganization.admin?.email}
          />
        </Modal>
      )}

      <style>{`
        .org-management {
          animation: orgManagementEnter 260ms ease-out both;
        }

        .org-table-content thead th {
          background: #f8fafc;
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .08em;
          white-space: nowrap;
        }

        .org-table-content tbody tr {
          transition: background-color 160ms ease;
        }

        .org-table-content tbody tr:hover {
          background: #f8faff;
        }

        @keyframes orgManagementEnter {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .org-management,
          .org-management * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </section>
  );
}

function OverviewCard({ icon: Icon, label, value, helper, tone, indicator }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
          <Icon size={18} strokeWidth={1.8} />
        </div>
        {indicator && (
          <span className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        )}
      </div>
      <p className="mt-4 text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{helper}</p>
    </div>
  );
}

function MetricValue({ icon: Icon, value, tone }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <div className="inline-flex items-center gap-2">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon size={15} />
      </span>
      <span className="text-sm font-semibold tabular-nums text-slate-700">
        {value ?? '—'}
      </span>
    </div>
  );
}

function UserCountButton({ organization, onClick }) {
  const count = getUserCount(organization);
  const adminId = organization.admin_id ?? organization.admin?.id ?? organization.id;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={adminId == null}
      aria-label={`View ${count ?? 'managed'} users for ${getOrganizationName(organization)}`}
      className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-left transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Users size={15} /></span>
      <span className="text-sm font-semibold tabular-nums text-slate-700">{count ?? '—'}</span>
    </button>
  );
}

function PostsCountButton({ organization, onClick }) {
  const count = getPostCount(organization);
  const adminId = organization.admin_id ?? organization.admin?.id ?? organization.id;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={adminId == null}
      aria-label={`View ${count ?? 'admin'} posts for ${getOrganizationName(organization)}`}
      className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-left transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><FileText size={15} /></span>
      <span className="text-sm font-semibold tabular-nums text-slate-700">{count ?? '—'}</span>
    </button>
  );
}

function unwrapUsers(data) {
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data?.users)) return data.data.users;
  return Array.isArray(data) ? data : [];
}

function defaultBrandLabel(user) {
  const brands = Array.isArray(user?.brands) ? user.brands : [];
  const brand = user?.default_brand || user?.defaultBrand ||
    brands.find((item) => item && typeof item === 'object' && item.is_default) ||
    brands[0];
  const name = typeof brand === 'string' ? brand : brand?.name;
  return name || user?.default_brand_name || 'No default brand';
}

export function ManagedUsersModal({ organization, onClose }) {
  const adminId = organization?.admin_id ?? organization?.admin?.id ?? organization?.id;
  const [page, setPage] = useState(1);
  const pageSize = 10;
  useEffect(() => setPage(1), [adminId]);
  const list = useListAllUsersQuery(
    { page, limit: pageSize, role: 'USER', adminId },
    { skip: !organization || adminId == null },
  );
  const users = unwrapUsers(list.data).filter((user) => user && typeof user === 'object' && (() => {
    const managedBy = user.admin_id ?? user.admin?.id ?? user.managed_by?.id ?? user.organization_admin_id;
    return managedBy != null && String(managedBy) === String(adminId);
  })());
  const [selectedId, setSelectedId] = useState(null);
  const detailQuery = useGetManagedUserQuery(selectedId, { skip: selectedId == null });
  const selectedUser = detailQuery.data?.user || detailQuery.data?.data?.user || detailQuery.data?.data || detailQuery.data;
  const detailFields = selectedUser && typeof selectedUser === 'object' ? [
    ['Organization', selectedUser.org_name],
    ['Address', selectedUser.address],
    ['Persona', selectedUser.persona],
    ['Industry', selectedUser.industry],
    ['Default brand', defaultBrandLabel(selectedUser)],
    ['Connected platforms', Array.isArray(selectedUser.connected_platforms) ? selectedUser.connected_platforms.join(', ') : selectedUser.connected_platforms],
    ['Posts', selectedUser.total_posts],
    ['Templates', selectedUser.total_templates],
    ['Joined', formatUserDate(selectedUser.created_at)],
    ['Last active', formatUserDate(selectedUser.last_login_at || selectedUser.last_login)],
  ].filter(([, value]) => value != null && value !== '') : [];
  const totalUsers = Number(list.data?.total ?? list.data?.data?.total ?? users.length);
  const pageCount = Math.max(1, Math.ceil(totalUsers / pageSize));
  const columns = [
    { key: 'email', title: 'EMAIL', render: (user) => <span className="break-all text-xs font-medium text-slate-700 sm:text-sm">{user.email || 'No email available'}</span> },
    { key: 'default_brand', title: 'DEFAULT BRAND', render: (user) => <span className="inline-flex rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">{defaultBrandLabel(user)}</span> },
    { key: 'action', title: '', render: (user) => <Button variant="ghost" size="sm" onClick={() => setSelectedId(user.id)}>View details</Button> },
  ];

  return <>
    {organization && <Modal open onClose={onClose} title={`Users managed by ${getOrganizationName(organization)}`} panelClassName="max-w-3xl" contentClassName="px-3 py-3 sm:px-4" footer={<Button variant="outline" size="sm" onClick={onClose}>Close</Button>}>
      {list.isLoading ? <Skeleton rows={4} /> : list.isError ? <Alert tone="danger" title="Could not load managed users">{list.error?.data?.detail || list.error?.error || 'Please try again.'}</Alert> : users.length ? <>
        <div className="mb-2 flex items-center justify-between gap-3 px-1">
          <p className="text-xs text-slate-500">{totalUsers.toLocaleString()} {totalUsers === 1 ? 'user' : 'users'}</p>
          <p className="text-[11px] text-slate-400">Default brand</p>
        </div>
        <div className="max-h-[48vh] overflow-y-auto rounded-lg border border-slate-100">
          <Table columns={columns} rows={users} compact tableClassName="min-w-[540px] w-full" />
        </div>
        {pageCount > 1 && <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">Page {page} of {pageCount}</p>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" disabled={page <= 1 || list.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={15} />Previous</Button>
            <Button variant="ghost" size="sm" disabled={page >= pageCount || list.isFetching} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next<ChevronRight size={15} /></Button>
          </div>
        </div>}
      </> : <p className="py-8 text-center text-sm text-slate-500">No users found for this admin.</p>}
    </Modal>}
    {selectedId != null && <Modal open onClose={() => setSelectedId(null)} title="User details" panelClassName="max-w-xl" contentClassName="px-3 py-3 sm:px-4" footer={<Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>Back to users</Button>}>
      {detailQuery.isLoading ? <Skeleton rows={3} /> : detailQuery.isError ? <Alert tone="danger" title="Could not load user details">{detailQuery.error?.data?.detail || detailQuery.error?.error || 'Please try again.'}</Alert> : selectedUser && typeof selectedUser === 'object' && <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-indigo-600 shadow-sm"><Users size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{selectedUser.personal_name || selectedUser.name || selectedUser.full_name || selectedUser.email || 'User account'}</p>
            <p className="truncate text-xs text-slate-500">{selectedUser.email || 'No email available'}</p>
          </div>
          <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${selectedUser.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{selectedUser.is_active ? 'Active' : 'Inactive'}</span>
        </div>
        <dl className="grid grid-cols-2 gap-2">
          <CompactDetail label="Role" value={selectedUser.role} />
          {detailFields.map(([label, value]) => <CompactDetail key={label} label={label} value={value} />)}
        </dl>
      </div>}
    </Modal>}
  </>;
}

function formatUserDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function CompactDetail({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2">
      <dt className="text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">{label}</dt>
      <dd className="mt-1 break-words text-xs font-medium text-slate-700">{String(value)}</dd>
    </div>
  );
}

function SocialCount({ icon: Icon, value, color, label }) {
  const colors = {
    blue: 'border-blue-100 bg-blue-50 text-blue-700',
    pink: 'border-pink-100 bg-pink-50 text-pink-700',
    sky: 'border-sky-100 bg-sky-50 text-sky-700',
  };

  return (
    <span
      title={`${label}: ${value ?? '—'}`}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${colors[color]}`}
    >
      <Icon size={12} />
      <span>{value ?? '—'}</span>
    </span>
  );
}

function SocialSummary({ icon: Icon, label, value, color }) {
  const styles = {
    blue: {
      icon: 'bg-blue-50 text-blue-600',
      border: 'hover:border-blue-200',
    },
    pink: {
      icon: 'bg-pink-50 text-pink-600',
      border: 'hover:border-pink-200',
    },
    sky: {
      icon: 'bg-sky-50 text-sky-600',
      border: 'hover:border-sky-200',
    },
  };

  const style = styles[color];

  return (
    <div className={`flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition ${style.border} hover:shadow-md`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${style.icon}`}>
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{value ?? '—'}</p>
        </div>
      </div>
      <ArrowUpRight size={16} className="text-slate-300" />
    </div>
  );
}

function unwrapOrganization(response) {
  const body = response?.data ?? response;
  const organization =
    body?.organization ||
    body?.organization_detail ||
    body?.data?.organization ||
    body?.data ||
    body ||
    {};

  return {
    ...body,
    ...organization,
    admin: organization.admin || body?.admin,
    metrics: organization.metrics || body?.metrics,
    stats: organization.stats || body?.stats,
  };
}

function OrgDetailModal({ adminId, organization: listedOrganization, onClose }) {
  const { data, isLoading, isError, error } = useGetOrganizationDetailQuery(adminId, {
    skip: adminId == null,
    refetchOnMountOrArgChange: true,
  });

  const detail = unwrapOrganization(data);

  const organizationName =
    detail.org_name ||
    detail.organization_name ||
    detail.name ||
    detail.organization?.org_name ||
    detail.organization?.name ||
    getOrganizationName(listedOrganization);

  const adminEmail =
    detail.admin_email ||
    detail.email ||
    detail.admin?.email ||
    listedOrganization.admin_email ||
    listedOrganization.email ||
    listedOrganization.admin?.email;

  const address =
    detail.address ||
    detail.org_address ||
    detail.organization_address ||
    detail.organization?.address ||
    detail.admin?.address ||
    listedOrganization.address ||
    listedOrganization.org_address ||
    listedOrganization.organization_address;

  const userCount =
    getUserCount(detail) ??
    detail.stats?.user_count ??
    detail.stats?.users ??
    getUserCount(listedOrganization);

  const postCount =
    getPostCount(detail) ??
    detail.stats?.post_count ??
    detail.stats?.posts ??
    getPostCount(listedOrganization);

  return (
    <Modal
      open
      onClose={onClose}
      title="Organization details"
      panelClassName="max-w-2xl"
      contentClassName="px-3 py-3 sm:px-4"
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        {isLoading && (
          <div className="space-y-3">
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            <Skeleton rows={1} />
          </div>
        )}

        {isError && (
          <Alert tone="danger" title="Could not load the latest details">
            {error?.data?.detail || error?.error || 'Showing the organization information available in the list.'}
          </Alert>
        )}

        <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-violet-50/60 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100">
            <Building2 size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-slate-900">
              {organizationName}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-indigo-700">
              <ShieldCheck size={13} />
              Organization administrator
            </p>
          </div>
          <span className="hidden rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 sm:inline-flex">
            Organization
          </span>
        </div>

        <div>
          <SectionHeading title="Contact information" subtitle="Admin and organization" />
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <DetailItem icon={Mail} label="Admin email" value={adminEmail} />
            <DetailItem icon={MapPin} label="Address" value={address} />
          </div>
        </div>

        <div>
          <SectionHeading title="Organization activity" subtitle="Current usage" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <DetailMetric icon={Users} label="Total users" value={userCount} color="blue" />
            <DetailMetric icon={FileText} label="Total posts" value={postCount} color="emerald" />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function SectionHeading({ title, subtitle }) {
  return (
    <div>
      <h4 className="text-xs font-bold text-slate-800">{title}</h4>
      <p className="mt-0.5 text-[10px] text-slate-500">{subtitle}</p>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3">
      <div className="mb-1.5 flex items-center gap-2 text-slate-400">
        <Icon size={13} />
        <span className="text-[9px] font-bold uppercase tracking-[0.1em]">{label}</span>
      </div>
      <p className="break-words text-sm font-semibold text-slate-800">{value || '—'}</p>
    </div>
  );
}

function DetailMetric({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${colors[color]}`}>
        <Icon size={15} />
      </div>
      <p className="text-xl font-bold tabular-nums tracking-tight text-slate-900">
        {value ?? '—'}
      </p>
      <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}
