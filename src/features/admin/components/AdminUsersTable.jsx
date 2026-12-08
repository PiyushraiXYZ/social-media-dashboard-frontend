import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useListAdminUsersQuery } from '../api.js';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState.jsx';
import { parseServerDate } from '../../../utils/date.js';

function formatLastLogin(user) {
  const value = user.last_login || user.last_login_at || user.last_seen_at;
  if (!value) return null;
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(date);
}

export function AdminUsersTable({ onCreateClick }) {
  const [search, setSearch] = useState('');
  const currentUser = useSelector((state) => state.auth.user);
  const { data, isLoading, isFetching, isError, error, refetch } = useListAdminUsersQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  if (isLoading) return <Skeleton rows={5} />;

  if (isError) {
    return (
      <Alert tone="danger" title="Could not load your users">
        {error?.data?.detail || error?.error || 'Network error'}
      </Alert>
    );
  }

  const users = Array.isArray(data?.users)
    ? data.users
    : Array.isArray(data?.data?.users)
      ? data.data.users
      : Array.isArray(data)
        ? data
        : [];
  const total = data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? users.length;
  const query = search.trim().toLowerCase();
  const filteredUsers = users.filter((user) => [user.email, user.name, user.full_name, user.id]
    .some((value) => String(value ?? '').toLowerCase().includes(query)));

  const columns = [
    {
      key: 'account',
      title: 'Account',
      minWidth: 280,
      render: (user) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
            {String(user.name || user.full_name || user.email || '?').trim().slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="truncate font-medium text-slate-800">{user.name || user.full_name || user.email || 'Unnamed account'}</div>
            {user.email && (user.name || user.full_name) && <div className="truncate text-xs text-slate-500">{user.email}</div>}
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      title: 'Role',
      width: 130,
      render: (user) => <Badge tone={user.role === 'admin' ? 'warning' : 'info'}>{String(user.role || 'user').replace(/\b\w/g, (letter) => letter.toUpperCase())}</Badge>,
    },
    {
      key: 'managed_by',
      title: 'Managed by',
      width: 160,
      render: (user) => {
        const manager = user.managed_by || user.admin_email;
        const isCurrentAdmin = user.admin_id != null && String(user.admin_id) === String(currentUser?.id);
        return <span className="text-sm text-slate-600">{manager || (isCurrentAdmin ? 'You' : user.admin_id ? 'Workspace admin' : 'Your workspace')}</span>;
      },
    },
    {
      key: 'last_login',
      title: 'Last sign-in',
      width: 200,
      render: (user) => {
        const date = formatLastLogin(user);
        const value = user.last_login || user.last_login_at || user.last_seen_at;
        return date
          ? <time dateTime={value} className="text-sm text-slate-600">{date}</time>
          : <span className="text-sm text-slate-400">No sign-in yet</span>;
      },
    },
  ];

  if (users.length === 0) {
    return (
      <EmptyState
        title="No users yet"
        description="Create your first managed user to give them access to your workspace."
        action={<Button onClick={onCreateClick}>Create user</Button>}
      />
    );
  }

  return (
    <section className="space-y-4" aria-label="Managed users">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">{total} managed {total === 1 ? 'user' : 'users'}</p>
          <p className="mt-0.5 text-xs text-slate-500">User data refreshes automatically every 30 seconds.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={refetch} disabled={isFetching}>
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <Input
          aria-label="Search managed users"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, email, or account ID"
        />
      </div>

      <p className="text-xs text-slate-500" aria-live="polite">Showing {filteredUsers.length} of {total} users</p>
      <Table columns={columns} rows={filteredUsers} compact empty="No users match your search." />
    </section>
  );
}
