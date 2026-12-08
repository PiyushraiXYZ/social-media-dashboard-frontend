import { useState } from 'react';
import { useListAllUsersQuery } from '../api.js';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { parseServerDate } from '../../../utils/date.js';

function initialsFor(user) {
  const candidate = String(user?.name || user?.full_name || user?.email || '?').trim();
  return candidate.includes('@')
    ? candidate.slice(0, 1).toUpperCase()
    : candidate.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function formatLastLogin(user) {
  const value = user?.last_login || user?.last_login_at || user?.last_seen_at;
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

export function AllUsersTable() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const { data, isLoading, isFetching, isError, error, refetch } = useListAllUsersQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  if (isLoading) return <Skeleton rows={5} />;

  if (isError) {
    return (
      <Alert tone="danger" title="Could not load users">
        {error?.data?.detail || error?.error || 'Network error'}
      </Alert>
    );
  }

  const users = Array.isArray(data)
    ? data
    : Array.isArray(data?.users)
      ? data.users
      : Array.isArray(data?.data?.users)
        ? data.data.users
        : [];
  const totalUsers = data?.total ?? data?.count ?? data?.data?.total ?? data?.data?.count ?? users.length;
  const roles = [...new Set(users.map((user) => String(user.role || 'user').toLowerCase()))].sort();
  const query = search.trim().toLowerCase();
  const filteredUsers = users.filter((user) => {
    const matchesRole = roleFilter === 'all' || String(user.role || 'user').toLowerCase() === roleFilter;
    const matchesSearch = !query
      || String(user.email || '').toLowerCase().includes(query)
      || String(user.name || user.full_name || '').toLowerCase().includes(query)
      || String(user.id ?? '').toLowerCase().includes(query);
    return matchesRole && matchesSearch;
  });

  const columns = [
    {
      key: 'email',
      title: 'Account',
      minWidth: 260,
      render: (user) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
            {initialsFor(user)}
          </span>
          <div className="min-w-0">
            <div className="truncate font-medium text-slate-800">{user.name || user.full_name || user.email || 'Unnamed account'}</div>
            {user.email && <div className="truncate text-xs text-slate-500">{user.email}</div>}
            {user.id != null && <div className="text-[11px] text-slate-400">Account #{user.id}</div>}
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      title: 'Role',
      width: 130,
      render: (user) => {
        const role = String(user.role || 'user').toLowerCase();
        const tone = role === 'superadmin' ? 'danger' : role === 'admin' ? 'warning' : 'info';
        const label = role === 'superadmin' ? 'Super admin' : role.charAt(0).toUpperCase() + role.slice(1);
        return <Badge tone={tone}>{label}</Badge>;
      },
    },
    {
      key: 'managed_by',
      title: 'Managed by',
      width: 180,
      render: (user) => {
        const manager = user.managed_by || user.admin_email;
        return <span className="text-sm text-slate-600">{manager || (user.admin_id ? `Admin #${user.admin_id}` : 'Platform-wide')}</span>;
      },
    },
    {
      key: 'last_login',
      title: 'Last sign-in',
      width: 210,
      render: (user) => {
        const lastLogin = formatLastLogin(user);
        return lastLogin
          ? <time dateTime={user.last_login || user.last_login_at || user.last_seen_at} className="text-sm text-slate-600">{lastLogin}</time>
          : <span className="text-sm text-slate-400">No sign-in yet</span>;
      },
    },
  ];

  return (
    <section className="space-y-4" aria-label="Platform users">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">{totalUsers} platform accounts</p>
          <p className="mt-0.5 text-xs text-slate-500">Account data refreshes automatically every 30 seconds.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={refetch} disabled={isFetching}>
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <Input
          aria-label="Search platform accounts"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, email, or account ID"
        />
        <label className="sr-only" htmlFor="superadmin-role-filter">Filter accounts by role</label>
        <select
          id="superadmin-role-filter"
          aria-label="Filter accounts by role"
          className="input"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
        >
          <option value="all">All roles</option>
          {roles.map((role) => <option key={role} value={role}>{role === 'superadmin' ? 'Super admin' : role.charAt(0).toUpperCase() + role.slice(1)}</option>)}
        </select>
      </div>

      <p className="text-xs text-slate-500" aria-live="polite">
        Showing {filteredUsers.length} of {totalUsers} accounts
      </p>
      <Table
        columns={columns}
        rows={filteredUsers}
        compact
        empty={search || roleFilter !== 'all' ? 'No accounts match these filters.' : 'No accounts to show yet.'}
      />
    </section>
  );
}
