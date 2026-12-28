import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Search,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  Users,
  ShieldCheck,
  UserRound,
  UserCheck,
  UserX,
  Trash2,
  Mail,
  CalendarDays,
  Clock3,
  Building2,
  Activity,
  Filter,
  X,
} from 'lucide-react';

import {
  useDeleteManagedUserMutation,
  useGetManagedUserQuery,
  useGetUserAssignmentHistoryQuery,
  useLazyGetUserReassignmentOptionsQuery,
  useListAllUsersQuery,
  useReassignManagedUserMutation,
  useUpdateManagedUserRoleMutation,
  useUpdateManagedUserStatusMutation,
} from '../api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Toast } from '../../../components/ui/Toast/Toast.jsx';
import { ProfileAvatar } from '../../../components/ui/Avatar/ProfileAvatar.jsx';
import { fmtLocal, parseServerDate } from '../../../utils/date.js';
import { getDeletedAccountIds, rememberDeletedAccount } from '../deletedAccounts.js';

const PAGE_SIZE = 10;

function unwrapUsers(data) {
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data?.users)) return data.data.users;
  return Array.isArray(data) ? data : [];
}

function normalizeRole(value) {
  return String(value || '').toLowerCase().replace(/[\s_-]/g, '');
}

function accountName(user) {
  const organizationName = String(user.org_name || '').trim().toLowerCase();
  const personalName = [user.personal_name, user.name, user.full_name]
    .find((value) => value && String(value).trim().toLowerCase() !== organizationName);
  return personalName || user.email || '';
}

function userBrands(user) {
  return Array.isArray(user?.brands) ? user.brands : null;
}

function brandName(brand) {
  return typeof brand === 'string' ? brand : brand?.name;
}

function AdminIdentity({ admin }) {
  if (admin === null) return <span className="text-xs text-slate-500">Unassigned</span>;
  if (!admin) return <span className="text-xs text-slate-500">Admin details unavailable</span>;

  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-700">{admin.name || 'Name unavailable'}</p>
      <p className="mt-1 break-all text-xs text-slate-500">{admin.email || 'Email unavailable'}</p>
    </div>
  );
}

function BrandList({ brands }) {
  if (!Array.isArray(brands)) return <span className="text-xs text-slate-500">Brand data unavailable</span>;
  if (!brands.length) return <span className="text-xs text-slate-500">No brands</span>;

  return (
    <ul aria-label="Associated brands" className="flex min-w-0 flex-wrap gap-1.5">
      {brands.map((brand, index) => {
        const name = brandName(brand);
        return name ? (
          <li key={brand?.id ?? `${name}-${index}`} className="max-w-[180px] break-words rounded-md bg-indigo-50 px-2 py-1 text-xs text-indigo-700">
            {name}
          </li>
        ) : null;
      })}
    </ul>
  );
}

function formatDate(value, includeTime = false) {
  if (!value) return '—';
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(
    undefined,
    includeTime
      ? {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }
      : { month: 'short', day: 'numeric', year: 'numeric' },
  ).format(date);
}

function requestErrorMessage(error) {
  const status = error?.status;
  const detail = error?.data?.detail || error?.data?.message;
  const readableDetail = typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((item) => item?.msg || String(item)).join('; ') : detail && typeof detail === 'object' ? detail.msg || detail.message || '' : '';

  if (status === 400) {
    return readableDetail || 'The request was invalid. Review the account state and try again.';
  }
  if (status === 401) return 'Your session expired. Sign in again to continue.';
  if (status === 403) return readableDetail || 'You are not allowed to manage this account.';
  if (status === 404) return 'This account could not be found. Refresh the list and try again.';
  if (status === 409) return readableDetail || 'This change conflicts with the account’s current state.';
  return readableDetail || error?.error || 'The request failed. Please try again.';
}

function DetailField({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-2.5">
      <div className="mb-1 flex items-center gap-2 text-slate-400">
        {Icon && <Icon size={14} />}
        <dt className="text-[9px] font-bold uppercase tracking-[0.1em]">
          {label}
        </dt>
      </div>
      <dd className="break-words text-[13px] font-semibold text-slate-800">
        {value ?? '—'}
      </dd>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, helper, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
        <Icon size={18} strokeWidth={1.8} />
      </div>
      <p className="mt-4 text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-400">{helper}</p>
    </div>
  );
}

function StatusIndicator({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${
        active
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-slate-100 text-slate-600'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? 'bg-emerald-500' : 'bg-slate-400'
        }`}
      />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

export function AllUsersTable() {
  const currentUser = useSelector((state) => state.auth.user);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [adminId, setAdminId] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState(null);
  const [reassigningUser, setReassigningUser] = useState(null);
  const [destinationId, setDestinationId] = useState('');
  const [reassignmentConfirmationOpen, setReassignmentConfirmationOpen] = useState(false);
  const [loadReassignmentOptions, reassignmentQuery] = useLazyGetUserReassignmentOptionsQuery();
  const [reassignUser, reassignmentMutation] = useReassignManagedUserMutation();
  const assignmentHistoryQuery = useGetUserAssignmentHistoryQuery(selectedId, { skip: selectedId == null });

  const queryArgs = useMemo(
    () => ({ page: adminId === 'ALL' ? page : 1, limit: adminId === 'ALL' ? PAGE_SIZE : 100, role: 'USER', status, search, ...(adminId !== 'ALL' ? { adminId } : {}) }),
    [page, status, search, adminId],
  );

  const listQuery = useListAllUsersQuery(queryArgs, {
    refetchOnMountOrArgChange: true,
  });
  const adminsQuery = useListAllUsersQuery({ page: 1, limit: 100, role: 'ADMIN', status: 'ACTIVE' });
  const admins = unwrapUsers(adminsQuery.data).filter((user) => normalizeRole(user.role) === 'admin');
  const detailQuery = useGetManagedUserQuery(selectedId, {
    skip: selectedId == null,
  });

  const [updateStatus, statusMutation] = useUpdateManagedUserStatusMutation();
  const [updateRole, roleMutation] = useUpdateManagedUserRoleMutation();
  const [deleteUser, deleteMutation] = useDeleteManagedUserMutation();

  const busy =
    statusMutation.isLoading ||
    roleMutation.isLoading ||
    deleteMutation.isLoading;
  const reassignBusy = reassignmentMutation.isLoading;

  const users = unwrapUsers(listQuery.data).filter((user) =>
    normalizeRole(user.role) === 'user' &&
    !getDeletedAccountIds().includes(String(user.id)) &&
    !user.is_deleted && !user.deleted_at &&
    (adminId === 'ALL' || String(user.admin_id ?? user.admin?.id ?? user.managed_by?.id ?? user.organization_admin_id ?? '') === String(adminId)),
  );

  const total = adminId !== 'ALL' ? users.length : Number(
    listQuery.data?.total ??
      listQuery.data?.data?.total ??
      users.length,
  );
  const currentPage = Number(
    listQuery.data?.page ?? listQuery.data?.data?.page ?? page,
  );
  const pageLimit = Number(
    listQuery.data?.limit ?? listQuery.data?.data?.limit ?? PAGE_SIZE,
  );
  const pageCount = Math.max(1, Math.ceil(total / pageLimit));

  const selectedUser =
    detailQuery.data?.user ||
    detailQuery.data?.data?.user ||
    detailQuery.data?.data ||
    detailQuery.data;

  const isSelf = (user) =>
    user &&
    ((currentUser?.id != null &&
      user.id != null &&
      String(currentUser.id) === String(user.id)) ||
      (currentUser?.email &&
        user.email &&
        currentUser.email.toLowerCase() === user.email.toLowerCase()));

  const showError = (error) =>
    setNotice({ tone: 'danger', message: requestErrorMessage(error) });

  const closeAction = () => {
    if (!busy) setPendingAction(null);
  };

  const openReassignment = (user) => {
    setDestinationId('');
    setReassignmentConfirmationOpen(false);
    setReassigningUser(user);
    loadReassignmentOptions(user.id);
  };

  const confirmReassignment = async () => {
    if (!reassigningUser || !destinationId || reassignBusy) return;
    const options = reassignmentQuery.data?.data || reassignmentQuery.data || {};
    const current = options.current_admin;
    const admins = (options.eligible_admins || []).filter((admin) => String(admin.id) !== String(current?.id));
    const destination = admins.find((admin) => String(admin.id) === destinationId);
    if (!destination) return;
    try {
      await reassignUser({ userId: reassigningUser.id, newAdminId: Number(destinationId) }).unwrap();
      setReassigningUser(null);
      setSelectedId(null);
      setNotice({ tone: 'success', message: `${accountName(reassigningUser)} was reassigned to ${destination.personal_name || destination.name || destination.email}.` });
      listQuery.refetch();
    } catch (error) {
      showError(error);
    }
  };

  const runAction = async () => {
    if (!pendingAction || busy) return;

    const action = pendingAction;

    try {
      if (action.type === 'status') {
        await updateStatus({
          id: action.user.id,
          isActive: action.value,
        }).unwrap();

        setNotice({
          tone: 'success',
          message: `Account ${action.value ? 'activated' : 'deactivated'} successfully.`,
        });
      } else if (action.type === 'role') {
        await updateRole({
          id: action.user.id,
          role: action.value,
        }).unwrap();

        setNotice({
          tone: 'success',
          message: `Account role changed to ${action.value === 'ADMIN' ? 'Admin' : 'User'}.`,
        });
      } else {
        await deleteUser(action.user.id).unwrap();
        rememberDeletedAccount(action.user.id, action.user.role);
        setSelectedId(null);
        setNotice({
          tone: 'success',
          message: 'Account deleted from normal management views.',
        });
      }

      setPendingAction(null);
      listQuery.refetch();

      if (selectedId != null && action.type !== 'delete') {
        detailQuery.refetch();
      }
    } catch (error) {
      showError(error);
    }
  };

  if (listQuery.isLoading) {
    return (
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-100" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <Skeleton rows={6} />
      </section>
    );
  }

  if (listQuery.isError) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-white p-5">
        <Alert tone="danger" title="Could not load accounts">
          {requestErrorMessage(listQuery.error)}
        </Alert>
        <div className="mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => listQuery.refetch()}
          >
            <RefreshCw size={14} className="mr-2" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const selectedRole = normalizeRole(selectedUser?.role);
  const selfSelected = isSelf(selectedUser);

  const actionTitle =
    pendingAction?.type === 'status'
      ? `${pendingAction.value ? 'Activate' : 'Deactivate'} account?`
      : pendingAction?.type === 'role'
        ? `Change account role to ${pendingAction.value === 'ADMIN' ? 'Admin' : 'User'}?`
        : 'Delete account?';

  const clearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setAdminId('ALL');
    setPage(1);
  };

  const hasFilters = search || status !== 'ALL' || adminId !== 'ALL';

  return (
    <section
      className="account-management space-y-5"
      aria-labelledby="account-management-title"
    >
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <ShieldCheck size={14} />
            Access control
          </div>
          <h2
            id="account-management-title"
            className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
          >
            User Management
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Manage end-user accounts and review their organization, status and activity.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => listQuery.refetch()}
          loading={listQuery.isFetching}
          disabled={listQuery.isFetching}
        >
          <RefreshCw
            size={14}
            className={`mr-2 ${listQuery.isFetching ? 'animate-spin' : ''}`}
          />
          {listQuery.isFetching ? 'Refreshing' : 'Refresh accounts'}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          icon={Users}
          label="Accounts in results"
          value={total}
          helper="Matching current filters"
          tone="indigo"
        />
        <StatCard
          icon={ShieldCheck}
          label="Current view"
          value="Users"
          helper="End-user accounts only"
          tone="amber"
        />
        <StatCard
          icon={Activity}
          label="List status"
          value={listQuery.isFetching ? 'Updating' : 'Up to date'}
          helper={listQuery.isFetching ? 'Fetching latest account data' : 'Account data loaded'}
          tone={listQuery.isFetching ? 'amber' : 'emerald'}
        />
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <Filter size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                Find an account
              </h3>
              <p className="text-xs text-slate-500">
                Search and narrow the account list
              </p>
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
            >
              <X size={13} />
              Clear filters
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-nowrap items-end gap-3 overflow-x-auto pb-1">
          <label className="relative block min-w-[220px] flex-[2]">
            <span className="sr-only">Search accounts by name or email</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              aria-label="Search accounts by name or email"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email..."
              className="pl-9"
            />
          </label>

          <label className="w-[220px] shrink-0 text-xs font-semibold text-slate-600">
            Admin
            <select
              aria-label="Filter accounts by admin"
              value={adminId}
              onChange={(event) => { setAdminId(event.target.value); setPage(1); }}
              className="input mt-1.5 w-full"
            >
              <option value="ALL">All admins</option>
              {admins.map((admin) => <option key={admin.id} value={admin.id}>{admin.personal_name || admin.name || admin.email || `Admin ${admin.id}`}</option>)}
            </select>
          </label>

          <label className="w-[240px] shrink-0 text-xs font-semibold text-slate-600">
            Status
            <select
              aria-label="Filter accounts by status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="input mt-1.5 w-full"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
        </div>
      </div>

      {/* Accounts table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Platform accounts
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Review account information and manage access permissions.
            </p>
          </div>
          <Badge tone="info">{total} accounts</Badge>
        </div>

        {listQuery.isFetching && (
          <div className="h-0.5 animate-pulse bg-indigo-500" />
        )}

        {users.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Users size={21} />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">
              No matching accounts
            </h4>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Try changing your search terms or filters to find an account.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="account-list divide-y divide-slate-100">
            {users.map((user) => {
              const isAdmin = normalizeRole(user.role) === 'admin';
              return (
                <article key={user.id} className="px-4 py-3 transition-colors odd:bg-white even:bg-slate-50/70 hover:bg-indigo-50/40 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
                      {user.profile_image || user.profileImage ? (
                        <ProfileAvatar user={{ ...user, name: accountName(user) }} alt={`${accountName(user)} profile picture`} zoomOnClick />
                      ) : <UserRound size={20} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-base font-semibold text-slate-900">{accountName(user)}</h4>
                      {accountName(user) !== user.email && <p className="mt-1 flex items-start gap-2 break-all text-sm font-semibold text-slate-700">
                        <Mail size={14} className="mt-0.5 shrink-0 text-slate-400" />
                        {user.email || 'No email available'}
                      </p>}
                      {user.org_name && <p className="mt-1 break-words text-xs text-slate-500">{user.org_name}</p>}
                    </div>
                    <Badge tone={isAdmin ? 'warning' : 'info'}>{isAdmin ? 'Admin' : 'User'}</Badge>
                    <StatusIndicator active={Boolean(user.is_active)} />
                    <Button variant="ghost" size="sm" onClick={() => setSelectedId(user.id)} aria-label={`View details for ${user.email || accountName(user)}`}>
                      <Eye size={14} className="mr-1.5" /> Details
                    </Button>
                  </div>
                  <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="min-w-0">
                      <dt className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Brands</dt>
                      <dd><BrandList brands={userBrands(user)} /></dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Managed by</dt>
                      <dd><AdminIdentity admin={user.admin} /></dd>
                    </div>
                    <div>
                      <dt className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Posts</dt>
                      <dd className="text-sm font-semibold text-slate-700">{user.total_posts ?? 0}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
            {users.length === 0 && <div className="p-6 text-sm text-slate-500">No User or Admin accounts match these filters.</div>}
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-sm sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500" aria-live="polite">
            {total === 0
              ? 'No accounts to display'
              : `Showing ${(currentPage - 1) * pageLimit + 1}–${Math.min(
                  currentPage * pageLimit,
                  total,
                )} of ${total} accounts`}
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={currentPage <= 1 || listQuery.isFetching}
              onClick={() =>
                setPage((value) => Math.max(1, value - 1))
              }
            >
              <ChevronLeft size={15} />
              Previous
            </Button>
            <span className="min-w-[90px] text-center text-xs font-medium text-slate-600">
              Page {currentPage} of {pageCount}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={currentPage >= pageCount || listQuery.isFetching}
              onClick={() =>
                setPage((value) => Math.min(pageCount, value + 1))
              }
            >
              Next
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      </div>

      <Toast
        message={notice?.message}
        tone={notice?.tone}
        onClose={() => setNotice(null)}
        timeout={5000}
      />

      {/* Account detail modal */}
      {selectedId != null && (
        <Modal
          open
          onClose={() => setSelectedId(null)}
          title="Account details"
          panelClassName="max-w-2xl !max-h-[85dvh]"
          headerClassName="!px-4 !py-2.5 sm:!px-4 sm:!py-2.5"
          contentClassName="px-3 py-2 sm:px-4"
          footer={
            <Button variant="outline" onClick={() => setSelectedId(null)}>
              Close
            </Button>
          }
          footerClassName="!py-2 sm:!py-2"
        >
          {detailQuery.isLoading && (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
              <Skeleton rows={4} />
            </div>
          )}

          {detailQuery.isError && (
            <Alert tone="danger" title="Could not load account">
              {requestErrorMessage(detailQuery.error)}
            </Alert>
          )}

          {selectedUser && !detailQuery.isError && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100">
                  <UserRound size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold text-slate-900">
                    {accountName(selectedUser)}
                  </h3>
                  {accountName(selectedUser) !== selectedUser.email && <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                    <Mail size={12} />
                    {selectedUser.email || 'No email available'}
                  </p>}
                </div>
                <div className="hidden flex-col items-end gap-2 sm:flex">
                  <Badge tone={selectedRole === 'admin' ? 'warning' : 'info'}>
                    {selectedRole === 'admin' ? 'Admin' : 'User'}
                  </Badge>
                  <StatusIndicator active={Boolean(selectedUser.is_active)} />
                </div>
              </div>

              <div className="sm:hidden">
                <div className="flex flex-wrap gap-2">
                  <Badge tone={selectedRole === 'admin' ? 'warning' : 'info'}>
                    {selectedRole === 'admin' ? 'Admin' : 'User'}
                  </Badge>
                  <StatusIndicator active={Boolean(selectedUser.is_active)} />
                </div>
              </div>

              <div>
                <div className="mb-2">
                  <h4 className="text-sm font-semibold text-slate-800">
                    Account information
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Profile, organization and account activity
                  </p>
                </div>

                <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <DetailField icon={UserRound} label="Personal name" value={selectedUser.personal_name || selectedUser.name || selectedUser.full_name} />
                  <DetailField icon={Mail} label="Email address" value={selectedUser.email} />
                  <DetailField icon={ShieldCheck} label="Role" value={selectedRole === 'admin' ? 'Admin' : 'User'} />
                  <DetailField icon={Activity} label="Account status" value={selectedUser.is_active ? 'Active' : 'Inactive'} />
                  <DetailField icon={Building2} label="Organization" value={selectedUser.org_name} />
                  <DetailField icon={UserCheck} label="Managed by" value={<AdminIdentity admin={selectedUser.admin} />} />
                  <DetailField icon={Building2} label="Address" value={selectedUser.address} />
                  <DetailField icon={CalendarDays} label="Created" value={formatDate(selectedUser.created_at, true)} />
                  <DetailField icon={Clock3} label="Last login" value={formatDate(selectedUser.last_login_at || selectedUser.last_login, true)} />
                  <DetailField label="Persona" value={selectedUser.persona} />
                  <DetailField label="Industry" value={selectedUser.industry} />
                  <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="mb-1.5 flex items-center gap-2 text-slate-400">
                      <Building2 size={14} />
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em]">Brands</dt>
                    </div>
                    <dd><BrandList brands={userBrands(selectedUser)} /></dd>
                  </div>
                  <DetailField label="Connected platforms" value={Array.isArray(selectedUser.connected_platforms) ? selectedUser.connected_platforms.join(', ') : selectedUser.connected_platforms} />
                  <DetailField label="Templates" value={selectedUser.total_templates} />
                  <DetailField label="Posts" value={selectedUser.total_posts} />
                </dl>
              </div>

              <AssignmentHistoryPanel query={assignmentHistoryQuery} />

              {selfSelected && (
                <Alert tone="info" title="Current account">
                  You cannot delete or downgrade your own account.
                </Alert>
              )}

              <div className="border-t border-slate-100 pt-3">
                <div className="mb-2">
                  <h4 className="text-sm font-semibold text-slate-800">
                    Account controls
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Changes are applied only after server confirmation.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedRole === 'user' && <Button variant="outline" disabled={busy} onClick={() => openReassignment(selectedUser)}>
                    <UserCheck size={14} className="mr-2" />Reassign User
                  </Button>}
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      setPendingAction({
                        type: 'status',
                        user: selectedUser,
                        value: !selectedUser.is_active,
                      })
                    }
                  >
                    {selectedUser.is_active ? (
                      <><UserX size={14} className="mr-2" />Deactivate</>
                    ) : (
                      <><UserCheck size={14} className="mr-2" />Activate</>
                    )}
                  </Button>

                  {selectedRole === 'user' ? (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        setPendingAction({
                          type: 'role',
                          user: selectedUser,
                          value: 'ADMIN',
                        })
                      }
                    >
                      <ShieldCheck size={14} className="mr-2" />
                      Upgrade to Admin
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      disabled={busy || selfSelected}
                      onClick={() =>
                        setPendingAction({
                          type: 'role',
                          user: selectedUser,
                          value: 'USER',
                        })
                      }
                    >
                      <UserRound size={14} className="mr-2" />
                      Downgrade to User
                    </Button>
                  )}

                  <Button
                    variant="danger"
                    disabled={busy || selfSelected}
                    onClick={() =>
                      setPendingAction({
                        type: 'delete',
                        user: selectedUser,
                      })
                    }
                  >
                    <Trash2 size={14} className="mr-2" />
                    Delete account
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {reassigningUser && <Modal
        open
        onClose={() => !reassignBusy && setReassigningUser(null)}
        title="Reassign User"
        footer={<>
          <Button variant="ghost" onClick={() => setReassigningUser(null)} disabled={reassignBusy}>Cancel</Button>
          <Button onClick={() => reassignmentConfirmationOpen ? confirmReassignment() : setReassignmentConfirmationOpen(true)} disabled={!destinationId || reassignmentQuery.isLoading || reassignmentQuery.isError || reassignBusy} loading={reassignBusy}>{reassignmentConfirmationOpen ? 'Yes, reassign User' : 'Review reassignment'}</Button>
        </>}
      >
        <div className="space-y-4" aria-live="polite">
          <p className="text-sm text-slate-700">Move <strong>{accountName(reassigningUser)}</strong> ({reassigningUser.email}) to another Admin. This only changes this User’s assignment.</p>
          {reassignmentQuery.isLoading && <p role="status" className="text-sm text-slate-500">Loading eligible Admins…</p>}
          {reassignmentQuery.isError && <Alert tone="danger" title="Could not load reassignment options">{requestErrorMessage(reassignmentQuery.error)}</Alert>}
          {!reassignmentQuery.isLoading && !reassignmentQuery.isError && (() => {
            const data = reassignmentQuery.data?.data || reassignmentQuery.data || {};
            const current = data.current_admin;
            const admins = (data.eligible_admins || []).filter((admin) => String(admin.id) !== String(current?.id));
            return <>
              <div className="rounded-lg bg-slate-50 p-3 text-sm"><span className="font-semibold">Current Admin: </span>{current ? `${current.personal_name || current.name || current.email} (${current.email})` : 'Unassigned'}</div>
              {data.user?.org_name && <p className="text-xs text-slate-500">Organization: {data.user.org_name}</p>}
              {admins.length ? <label className="block text-sm font-semibold text-slate-700">Destination Admin
                <select aria-label="Destination Admin" className="input mt-1.5 w-full" value={destinationId} onChange={(event) => { setDestinationId(event.target.value); setReassignmentConfirmationOpen(false); }}>
                  <option value="">Select an Admin</option>
                  {admins.map((admin) => <option key={admin.id} value={admin.id}>{admin.personal_name || admin.name || admin.email} — {admin.email}{admin.org_name ? ` · ${admin.org_name}` : ''}</option>)}
                </select>
              </label> : <Alert tone="info" title="No eligible Admins">There are no available destination Admins for this User.</Alert>}
              {destinationId && reassignmentConfirmationOpen && <Alert tone="warning" title="Are you sure you want to change this assignment?">
                <p>Step 2 of 2: reassign <strong>{accountName(reassigningUser)}</strong> ({reassigningUser.email}) to <strong>{admins.find((a) => String(a.id) === destinationId)?.personal_name || admins.find((a) => String(a.id) === destinationId)?.email}</strong>? Only this User’s Admin assignment will change.</p>
                <button type="button" className="mt-2 text-xs font-semibold text-indigo-700 underline" onClick={() => setReassignmentConfirmationOpen(false)}>Go back and change destination</button>
              </Alert>}
            </>;
          })()}
        </div>
      </Modal>}

      {/* Confirmation modal */}
      {pendingAction && (
        <Modal
          open
          onClose={closeAction}
          title={actionTitle}
          footer={
            <>
              <Button
                variant="ghost"
                onClick={closeAction}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                variant={pendingAction.type === 'delete' ? 'danger' : 'primary'}
                onClick={runAction}
                loading={busy}
                disabled={busy}
              >
                Confirm
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                pendingAction.type === 'delete'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              {pendingAction.type === 'delete' ? (
                <Trash2 size={18} />
              ) : pendingAction.type === 'status' ? (
                pendingAction.value ? <UserCheck size={18} /> : <UserX size={18} />
              ) : (
                <ShieldCheck size={18} />
              )}
            </div>

            {pendingAction.type === 'delete' ? (
              <p className="text-sm leading-6 text-slate-600">
                This will soft-delete{' '}
                <strong className="text-slate-900">
                  {pendingAction.user.email}
                </strong>{' '}
                and remove the account from normal management views. This cannot
                be undone here.
              </p>
            ) : (
              <p className="text-sm leading-6 text-slate-600">
                Confirm this change for{' '}
                <strong className="text-slate-900">
                  {pendingAction.user.email}
                </strong>
                . The account will only change after the server confirms the
                request.
              </p>
            )}
          </div>
        </Modal>
      )}

      <style>{`
        .account-management {
          animation: accountManagementEnter 240ms ease-out both;
        }

        .account-table-content thead th {
          background: #f8fafc;
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .08em;
          white-space: nowrap;
        }

        .account-table-content tbody tr {
          transition: background-color 160ms ease;
        }

        .account-table-content tbody tr:hover {
          background: #f8faff;
        }

        @keyframes accountManagementEnter {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .account-management,
          .account-management * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </section>
  );
}

function AssignmentHistoryPanel({ query }) {
  const data = query.data?.data || query.data || {};
  const history = data.history || [];
  return <section aria-label="Assignment history" className="rounded-lg border border-slate-200 p-3">
    <h4 className="text-sm font-semibold text-slate-800">Assignment history</h4>
    {query.isLoading ? <p role="status" className="mt-2 text-xs text-slate-500">Loading assignment history…</p> : query.isError ? <Alert tone="danger" title="Could not load assignment history">{requestErrorMessage(query.error)}</Alert> : !history.length ? <p className="mt-2 text-xs text-slate-500">No assignment history.</p> : <ol className="mt-2 space-y-2">{history.map((item, index) => <li key={`${item.performed_at || 'event'}-${index}`} className="rounded bg-slate-50 p-2 text-xs text-slate-700"><p><strong>Previous Admin:</strong> {item.previous_admin_name || item.previous_admin_id || 'Unassigned'} · <strong>New Admin:</strong> {item.new_admin_name || item.new_admin_id || 'Temporary Superadmin'}</p><p className="mt-1">{item.method || 'Assignment'} · {item.performed_by_name || item.performed_by || 'Unknown actor'} · {item.performed_at ? fmtLocal(item.performed_at, 'dd MMM yyyy · h:mm a') : 'Time unavailable'}</p></li>)}</ol>}
  </section>;
}
