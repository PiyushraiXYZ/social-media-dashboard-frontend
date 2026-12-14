import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Search, RefreshCw, Eye, ChevronLeft, ChevronRight } from 'lucide-react';

import {
  useDeleteManagedUserMutation,
  useGetManagedUserQuery,
  useListAllUsersQuery,
  useUpdateManagedUserRoleMutation,
  useUpdateManagedUserStatusMutation,
} from '../api.js';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Toast } from '../../../components/ui/Toast/Toast.jsx';
import { parseServerDate } from '../../../utils/date.js';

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
  return user.name || user.full_name || user.org_name || user.brand_name || 'Unnamed account';
}

function formatDate(value, includeTime = false) {
  if (!value) return '—';
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, includeTime
    ? { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

function requestErrorMessage(error) {
  const status = error?.status;
  const detail = error?.data?.detail || error?.data?.message;
  if (status === 400) return detail || 'The request was invalid. Review the account state and try again.';
  if (status === 401) return 'Your session expired. Sign in again to continue.';
  if (status === 403) return detail || 'You are not allowed to manage this account.';
  if (status === 404) return 'This account could not be found. Refresh the list and try again.';
  if (status === 409) return detail || 'This change conflicts with the account’s current state.';
  return detail || error?.error || 'The request failed. Please try again.';
}

function DetailField({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-800">{value ?? '—'}</dd>
    </div>
  );
}

export function AllUsersTable() {
  const currentUser = useSelector((state) => state.auth.user);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState(null);

  const queryArgs = useMemo(() => ({ page, limit: PAGE_SIZE, role, status, search }), [page, role, status, search]);
  const listQuery = useListAllUsersQuery(queryArgs, { refetchOnMountOrArgChange: true });
  const detailQuery = useGetManagedUserQuery(selectedId, { skip: selectedId == null });
  const [updateStatus, statusMutation] = useUpdateManagedUserStatusMutation();
  const [updateRole, roleMutation] = useUpdateManagedUserRoleMutation();
  const [deleteUser, deleteMutation] = useDeleteManagedUserMutation();
  const busy = statusMutation.isLoading || roleMutation.isLoading || deleteMutation.isLoading;

  const users = unwrapUsers(listQuery.data).filter((user) => ['user', 'admin'].includes(normalizeRole(user.role)));
  const total = Number(listQuery.data?.total ?? listQuery.data?.data?.total ?? users.length);
  const currentPage = Number(listQuery.data?.page ?? listQuery.data?.data?.page ?? page);
  const pageLimit = Number(listQuery.data?.limit ?? listQuery.data?.data?.limit ?? PAGE_SIZE);
  const pageCount = Math.max(1, Math.ceil(total / pageLimit));
  const selectedUser = detailQuery.data?.user || detailQuery.data?.data?.user || detailQuery.data?.data || detailQuery.data;
  const isSelf = (user) => user && (
    (currentUser?.id != null && user.id != null && String(currentUser.id) === String(user.id)) ||
    (currentUser?.email && user.email && currentUser.email.toLowerCase() === user.email.toLowerCase())
  );

  const showError = (error) => setNotice({ tone: 'danger', message: requestErrorMessage(error) });
  const closeAction = () => { if (!busy) setPendingAction(null); };

  const runAction = async () => {
    if (!pendingAction || busy) return;
    const action = pendingAction;
    try {
      if (action.type === 'status') {
        await updateStatus({ id: action.user.id, isActive: action.value }).unwrap();
        setNotice({ tone: 'success', message: `Account ${action.value ? 'activated' : 'deactivated'} successfully.` });
      } else if (action.type === 'role') {
        await updateRole({ id: action.user.id, role: action.value }).unwrap();
        setNotice({ tone: 'success', message: `Account role changed to ${action.value === 'ADMIN' ? 'Admin' : 'User'}.` });
      } else {
        await deleteUser(action.user.id).unwrap();
        setSelectedId(null);
        setNotice({ tone: 'success', message: 'Account deleted from normal management views.' });
      }
      setPendingAction(null);
      listQuery.refetch();
      if (selectedId != null && action.type !== 'delete') detailQuery.refetch();
    } catch (error) {
      showError(error);
    }
  };

  const columns = [
    { key: 'account', title: 'Account', minWidth: 220, render: (user) => (
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-800">{accountName(user)}</p>
        <p className="truncate text-xs text-slate-500">{user.email || 'No email'}</p>
      </div>
    ) },
    { key: 'role', title: 'Role', width: 100, render: (user) => <Badge tone={normalizeRole(user.role) === 'admin' ? 'warning' : 'info'}>{normalizeRole(user.role) === 'admin' ? 'Admin' : 'User'}</Badge> },
    { key: 'status', title: 'Status', width: 110, render: (user) => <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700"><span className={`h-2 w-2 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />{user.is_active ? 'Active' : 'Inactive'}</span> },
    { key: 'last_login_at', title: 'Last login', width: 150, render: (user) => <span className="text-xs text-slate-600">{formatDate(user.last_login_at || user.last_login, true)}</span> },
    { key: 'created_at', title: 'Created', width: 130, render: (user) => <span className="text-xs text-slate-600">{formatDate(user.created_at)}</span> },
    { key: 'actions', title: 'Details', width: 100, render: (user) => <Button variant="ghost" size="sm" onClick={() => setSelectedId(user.id)} aria-label={`View ${user.email || accountName(user)}`}><Eye size={15} className="mr-1" />View</Button> },
  ];

  if (listQuery.isLoading) return <div className="p-4"><Skeleton rows={5} /></div>;
  if (listQuery.isError) return <div className="p-4"><Alert tone="danger" title="Could not load accounts">{requestErrorMessage(listQuery.error)}</Alert></div>;

  const selectedRole = normalizeRole(selectedUser?.role);
  const selfSelected = isSelf(selectedUser);
  const actionTitle = pendingAction?.type === 'status'
    ? `${pendingAction.value ? 'Activate' : 'Deactivate'} account?`
    : pendingAction?.type === 'role'
      ? `Change account role to ${pendingAction.value === 'ADMIN' ? 'Admin' : 'User'}?`
      : 'Delete account?';

  return (
    <section className="space-y-4 p-3 sm:p-5" aria-labelledby="account-management-title">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 id="account-management-title" className="text-lg font-bold text-slate-900">User &amp; Admin Accounts</h2>
          <p className="mt-1 text-sm text-slate-500">Search and manage existing platform User and Admin accounts.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => listQuery.refetch()} loading={listQuery.isFetching} disabled={listQuery.isFetching}>
          <RefreshCw size={14} className="mr-2" />Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_150px_150px]">
        <label className="relative block">
          <span className="sr-only">Search accounts by name or email</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input aria-label="Search accounts by name or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name or email" className="pl-9" />
        </label>
        <label className="text-xs font-medium text-slate-600">Role
          <select aria-label="Filter accounts by role" value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className="input mt-1 w-full">
            <option value="ALL">All roles</option><option value="USER">User</option><option value="ADMIN">Admin</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Status
          <select aria-label="Filter accounts by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="input mt-1 w-full">
            <option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {listQuery.isFetching && <div className="h-0.5 animate-pulse bg-indigo-500" />}
        <Table columns={columns} rows={users} empty="No User or Admin accounts match these filters." tableClassName="min-w-[850px] w-full" />
      </div>

      <div className="flex flex-col justify-between gap-3 text-sm sm:flex-row sm:items-center">
        <p className="text-slate-600" aria-live="polite">{total === 0 ? 'No accounts' : `Showing ${(currentPage - 1) * pageLimit + 1}–${Math.min(currentPage * pageLimit, total)} of ${total} accounts`}</p>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" disabled={currentPage <= 1 || listQuery.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16} />Previous</Button>
          <span className="text-xs text-slate-600">Page {currentPage} of {pageCount}</span>
          <Button variant="ghost" size="sm" disabled={currentPage >= pageCount || listQuery.isFetching} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next<ChevronRight size={16} /></Button>
        </div>
      </div>

      <Toast message={notice?.message} tone={notice?.tone} onClose={() => setNotice(null)} timeout={5000} />

      {selectedId != null && (
        <Modal
          open
          onClose={() => setSelectedId(null)}
          title="Account details"
          panelClassName="max-w-3xl"
          contentClassName="px-3 py-2.5 sm:px-4"
          footer={<Button variant="ghost" onClick={() => setSelectedId(null)}>Close</Button>}
        >
          {detailQuery.isLoading && <Skeleton rows={5} />}
          {detailQuery.isError && <Alert tone="danger" title="Could not load account">{requestErrorMessage(detailQuery.error)}</Alert>}
          {selectedUser && !detailQuery.isError && (
            <div className="space-y-3">
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <DetailField label="Name / organization" value={accountName(selectedUser)} />
                <DetailField label="Email" value={selectedUser.email} />
                <DetailField label="Role" value={selectedRole === 'admin' ? 'Admin' : 'User'} />
                <DetailField label="Status" value={selectedUser.is_active ? 'Active' : 'Inactive'} />
                <DetailField label="Organization" value={selectedUser.org_name} />
                <DetailField label="Address" value={selectedUser.address} />
                <DetailField label="Created" value={formatDate(selectedUser.created_at, true)} />
                <DetailField label="Last login" value={formatDate(selectedUser.last_login_at || selectedUser.last_login, true)} />
                <DetailField label="Persona" value={selectedUser.persona} />
                <DetailField label="Industry" value={selectedUser.industry} />
                <DetailField label="Brand" value={selectedUser.brand_name} />
                <DetailField label="Connected platforms" value={Array.isArray(selectedUser.connected_platforms) ? selectedUser.connected_platforms.join(', ') : selectedUser.connected_platforms} />
                <DetailField label="Templates" value={selectedUser.total_templates} />
                <DetailField label="Posts" value={selectedUser.total_posts} />
              </dl>
              {selfSelected && <Alert tone="info" title="Current account">You cannot delete or downgrade your own account.</Alert>}
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Button variant="ghost" disabled={busy} onClick={() => setPendingAction({ type: 'status', user: selectedUser, value: !selectedUser.is_active })}>{selectedUser.is_active ? 'Deactivate' : 'Activate'}</Button>
                {selectedRole === 'user' ? (
                  <Button variant="ghost" disabled={busy} onClick={() => setPendingAction({ type: 'role', user: selectedUser, value: 'ADMIN' })}>Upgrade to Admin</Button>
                ) : (
                  <Button variant="ghost" disabled={busy || selfSelected} onClick={() => setPendingAction({ type: 'role', user: selectedUser, value: 'USER' })}>Downgrade to User</Button>
                )}
                <Button variant="danger" disabled={busy || selfSelected} onClick={() => setPendingAction({ type: 'delete', user: selectedUser })}>Delete account</Button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {pendingAction && (
        <Modal open onClose={closeAction} title={actionTitle} footer={(
          <><Button variant="ghost" onClick={closeAction} disabled={busy}>Cancel</Button><Button variant={pendingAction.type === 'delete' ? 'danger' : 'primary'} onClick={runAction} loading={busy} disabled={busy}>Confirm</Button></>
        )}>
          {pendingAction.type === 'delete'
            ? <p className="text-sm text-slate-600">This soft-deletes <strong>{pendingAction.user.email}</strong> and removes the account from normal management views. This cannot be undone here.</p>
            : <p className="text-sm text-slate-600">Confirm this change for <strong>{pendingAction.user.email}</strong>. The account will only change after the server confirms the request.</p>}
        </Modal>
      )}
    </section>
  );
}
