import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useListOrganizationsQuery, useListSocialAccountsQuery } from '../api.js';

const fallback = '—';

const textOrFallback = (value) =>
  value == null || value === '' ? fallback : value;

function accountOwnerIsAdmin(row, organizations) {
  const owner = row.user || {};
  const explicitRole = String(owner.role || owner.user_role || '').trim().toLowerCase();
  if (explicitRole) return explicitRole === 'admin' || explicitRole === 'superadmin';

  const rowAdminId = row.organization?.admin?.id ?? row.admin?.id ?? row.admin_id ??
    owner.admin_id ?? row.organization_admin_id ?? owner.id ?? row.user_id;
  const organization = organizations.find((item) => {
    const adminId = item.admin_id ?? item.admin?.id ?? item.admin_user_id ?? item.id;
    return rowAdminId != null && String(adminId) === String(rowAdminId);
  });
  const adminId = organization?.admin_id ?? organization?.admin?.id ?? organization?.admin_user_id ??
    row.organization?.admin?.id ?? row.admin?.id ?? row.admin_id ?? row.organization_admin_id;
  const ownerId = owner.id ?? row.user_id;
  if (ownerId != null && adminId != null && String(ownerId) === String(adminId)) return true;

  const ownerEmail = owner.email;
  const adminEmail = organization?.admin_email ?? organization?.admin?.email ?? row.organization?.admin?.email ?? row.admin?.email ?? row.admin_email;
  if (ownerEmail && adminEmail && ownerEmail.trim().toLowerCase() === adminEmail.trim().toLowerCase()) return true;

  const ownerName = owner.name || owner.personal_name;
  const adminName = organization?.admin?.name || organization?.personal_name || row.organization?.admin?.name || row.admin?.name || row.admin?.personal_name;
  return Boolean(ownerName && adminName && ownerName.trim().toLowerCase() === adminName.trim().toLowerCase());
}

function accountOrganizationName(row, organizations) {
  const ownerId = row.user?.id ?? row.user_id;
  const adminId = row.organization?.admin?.id ?? row.admin?.id ?? row.admin_id ??
    row.user?.admin_id ?? row.organization_admin_id ?? ownerId;
  const mappedOrganization = organizations.find((organization) => {
    const organizationAdminId = organization.admin_id ?? organization.admin?.id ??
      organization.admin_user_id ?? organization.id;
    return adminId != null && String(organizationAdminId) === String(adminId);
  });

  return mappedOrganization?.org_name || mappedOrganization?.organization_name ||
    row.organization?.org_name || row.organization?.organization_name ||
    row.organization_name || row.org_name || row.user?.org_name ||
    row.user?.organization_name || row.brand?.org_name ||
    row.brand?.organization_name || row.organization?.name;
}

function accountAdminName(row, organizations) {
  const adminId = row.organization?.admin?.id ?? row.admin?.id ?? row.admin_id ??
    row.user?.admin_id ?? row.organization_admin_id ?? row.user?.id ?? row.user_id;
  const mappedOrganization = organizations.find((organization) => {
    const organizationAdminId = organization.admin_id ?? organization.admin?.id ??
      organization.admin_user_id ?? organization.id;
    return adminId != null && String(organizationAdminId) === String(adminId);
  });

  return mappedOrganization?.admin?.name || mappedOrganization?.admin?.personal_name ||
    mappedOrganization?.personal_name || row.organization?.admin?.name ||
    row.organization?.admin?.personal_name || row.admin?.name ||
    row.admin?.personal_name || row.user?.name || row.user?.personal_name;
}

const dateOrFallback = (value) => {
  if (!value) return fallback;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? fallback
    : date.toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
};

const platformStyles = {
  facebook: 'bg-blue-50 text-blue-700 ring-blue-600/10',
  instagram: 'bg-pink-50 text-pink-700 ring-pink-600/10',
  linkedin: 'bg-sky-50 text-sky-700 ring-sky-600/10',
};

function SocialPlatformMark({ platform }) {
  const normalized = String(platform || '').toLowerCase();
  const common = { viewBox: '0 0 24 24', 'aria-hidden': true, className: 'h-5 w-5 fill-current' };

  if (normalized === 'facebook') {
    return <svg {...common}><path d="M13.4 21v-8.2h2.8l.4-3.2h-3.2v-2c0-.9.3-1.5 1.6-1.5h1.7V3.2c-.8-.1-1.7-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.4H7.2v3.2H10V21h3.4Z" /></svg>;
  }

  if (normalized === 'instagram') {
    return <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" /><circle cx="12" cy="12" r="4.1" /><circle cx="17.7" cy="6.6" r="1" fill="currentColor" stroke="none" /></svg>;
  }

  if (normalized === 'linkedin') {
    return <img src="/linkedin-logo.avif" alt="LinkedIn" className="h-7 w-7 rounded-md bg-white object-contain" />;
  }

  return <span className="text-sm font-bold">?</span>;
}

export function SuperAdminSocialAccountsPage() {
  const [params, setParams] = useSearchParams();

  const page = Math.max(1, Number(params.get('page')) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(params.get('limit')) || 10)
  );

  const filters = {
    search: params.get('search') || '',
    platform: params.get('platform') || '',
  };

  const query = useListSocialAccountsQuery(
    { page, limit, ...filters, status: 'connected' },
    { refetchOnMountOrArgChange: true }
  );
  const organizationsQuery = useListOrganizationsQuery();

  const accounts = Array.isArray(query.data?.social_accounts)
    ? query.data.social_accounts
    : [];

  const total = Number(query.data?.total) || 0;
  const pageCount = Math.max(1, Math.ceil(total / limit));
  const organizationsData = organizationsQuery.data;
  const organizations = Array.isArray(organizationsData)
    ? organizationsData
    : Array.isArray(organizationsData?.organizations)
      ? organizationsData.organizations
      : Array.isArray(organizationsData?.data?.organizations)
        ? organizationsData.data.organizations
        : [];

  const update = (key, value) => {
    const next = new URLSearchParams(params);

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    if (key !== 'page' && key !== 'limit') {
      next.delete('page');
    }

    setParams(next);
  };

  const clear = () => setParams(new URLSearchParams());

  const columns = [
    {
      key: 'platform',
      title: 'Account',
      render: (row) => {
        const platform = String(row.platform || '').toLowerCase();

        return (
          <div className="flex items-center gap-3 py-1">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold capitalize ring-1 ${
                platformStyles[platform] ||
                'bg-slate-100 text-slate-600 ring-slate-200'
              }`}
            >
              <SocialPlatformMark platform={platform} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold capitalize text-slate-800">
                {textOrFallback(row.platform)}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {textOrFallback(row.account_name)}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => {
        const connected =
          String(row.status || '').toLowerCase() === 'connected';

        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              connected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                connected ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {row.status ? String(row.status).replace(/[_-]+/g, ' ') : 'Unknown'}
          </span>
        );
      },
    },
    {
      key: 'user',
      title: 'Owner',
      render: (row) => {
        const isAdmin = accountOwnerIsAdmin(row, organizations);
        const ownerName = isAdmin
          ? accountAdminName(row, organizations)
          : row.user?.name || row.user?.personal_name;
        return (
          <div className="min-w-0">
            {ownerName && <p className="truncate text-sm font-medium text-slate-800">{ownerName}</p>}
            <p className="mt-0.5 truncate text-xs text-slate-500">{textOrFallback(row.user?.email)}</p>
            <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${isAdmin ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
              {isAdmin ? 'Admin' : 'User'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'brand',
      title: 'Brand',
      render: (row) => (
        <span className="text-sm font-medium text-slate-700">
          {textOrFallback(row.brand?.name)}
        </span>
      ),
    },
    {
      key: 'organization',
        title: 'Organization / Admin',
        render: (row) => {
          const isAdmin = accountOwnerIsAdmin(row, organizations);
          const organizationName = accountOrganizationName(row, organizations);
          const adminName = isAdmin ? null : row.organization?.admin?.name || row.organization?.admin?.personal_name || row.admin?.name || row.admin?.personal_name || row.organization?.admin_name || row.admin_name;
          return (
            <div className="space-y-1 text-sm">
              <div>
                <span className="font-medium text-slate-700">{textOrFallback(organizationName)}</span>
              </div>
              {adminName && <div className="text-xs text-slate-500">Admin · {adminName}</div>}
            </div>
          );
        },
    },
    {
      key: 'connected_at',
      title: 'Connected On',
      render: (row) => (
        <span className="whitespace-nowrap text-sm text-slate-600">
          {dateOrFallback(row.connected_at)}
        </span>
      ),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">

      {/* Page Header */}
      <PageHeader
        eyebrow="SUPER ADMIN"
        title="Connected Social Accounts"
        subtitle="View connected social accounts across all organizations."
      />

      {/* Overview */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 8h10M7 12h10M7 16h6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"
                />
              </svg>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Social Connections
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Total accounts matching the current filters
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-2xl font-bold tracking-tight text-slate-900">
              {query.isLoading ? '—' : total.toLocaleString()}
            </p>
            <p className="text-xs text-slate-500">Total accounts</p>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <Card>
        <div className="space-y-4">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Filter Accounts
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Search by account or owner, then narrow by platform.
              </p>
            </div>

            <Button variant="ghost" size="sm" onClick={clear}>
              Clear filters
            </Button>
          </div>

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(220px,320px)]">

            <div>
              <Input
                aria-label="Search connected accounts"
                placeholder="Search account, user or email..."
                value={filters.search}
                onChange={(event) => update('search', event.target.value)}
              />
            </div>

            <label className="text-xs font-semibold text-slate-600">
              Platform
              <select
                aria-label="Filter by platform"
                className="input mt-1.5 w-full transition-all duration-200 hover:border-indigo-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                value={filters.platform}
                onChange={(event) =>
                  update('platform', event.target.value)
                }
              >
                <option value="">All platforms</option>
                <option value="facebook">Facebook</option>
                <option value="instagram">Instagram</option>
                <option value="linkedin">LinkedIn</option>
              </select>
            </label>

          </div>
        </div>
      </Card>

      {/* Accounts Table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Connected Accounts
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Accounts connected across all organizations.
            </p>
          </div>

          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            {total.toLocaleString()} {total === 1 ? 'account' : 'accounts'}
          </span>
        </div>

        {query.isLoading ? (
          <div className="p-4" aria-label="Loading connected accounts">
            <Skeleton rows={5} />
          </div>
        ) : query.isError ? (
          <div className="p-4">
            <Alert
              tone="danger"
              title="Unable to load social accounts"
            >
              {query.error?.data?.detail ||
                query.error?.error ||
                'Please try again.'}
            </Alert>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto [&_thead]:bg-slate-50 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-indigo-50/40">
              <Table
                columns={columns}
                rows={accounts}
                empty="No connected social accounts found. Try adjusting your filters."
              />
            </div>

            {/* Pagination */}
            <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center">

              <p
                className="text-xs text-slate-500"
                aria-live="polite"
              >
                {total
                  ? `Showing ${(page - 1) * limit + 1}–${Math.min(
                      page * limit,
                      total
                    )} of ${total} accounts`
                  : 'No accounts to display'}
              </p>

              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page <= 1 || query.isFetching}
                  onClick={() => update('page', String(page - 1))}
                >
                  Previous
                </Button>

                <span className="whitespace-nowrap text-xs font-medium text-slate-600">
                  Page {page} of {pageCount}
                </span>

                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page >= pageCount || query.isFetching}
                  onClick={() => update('page', String(page + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </main>
  );
}
