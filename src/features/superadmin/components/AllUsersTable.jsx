
import { useState } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  Clock3,
  UserRound,
  Building2,
  ChevronRight,
} from 'lucide-react';

import { useListAllUsersQuery } from '../api.js';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { parseServerDate } from '../../../utils/date.js';


function initialsFor(user) {
  const candidate = String(
    user?.name || user?.full_name || user?.email || '?'
  ).trim();

  return candidate.includes('@')
    ? candidate.slice(0, 1).toUpperCase()
    : candidate
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}


function formatLastLogin(user) {
  const value =
    user?.last_login ||
    user?.last_login_at ||
    user?.last_seen_at;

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


const avatarColors = [
  'from-indigo-500 to-violet-600',
  'from-blue-500 to-cyan-600',
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-amber-600',
  'from-pink-500 to-rose-600',
];


function getAvatarColor(user) {
  const value = String(user?.id ?? user?.email ?? user?.name ?? 'user');
  const hash = value.split('').reduce(
    (total, char) => total + char.charCodeAt(0),
    0
  );

  return avatarColors[hash % avatarColors.length];
}


function getRoleDetails(roleValue) {
  const role = String(roleValue || 'user').toLowerCase();

  const config = {
    superadmin: {
      label: 'Super Admin',
      icon: ShieldCheck,
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
    },
    admin: {
      label: 'Admin',
      icon: ShieldCheck,
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    user: {
      label: 'User',
      icon: UserRound,
      classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      dot: 'bg-indigo-500',
    },
  };

  return config[role] || {
    label: role.charAt(0).toUpperCase() + role.slice(1),
    icon: UserRound,
    classes: 'bg-slate-50 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  };
}


export function AllUsersTable() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useListAllUsersQuery(undefined, {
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

  const totalUsers =
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    users.length;

  const roles = [
    ...new Set(
      users.map((user) => String(user.role || 'user').toLowerCase())
    ),
  ].sort();

  const query = search.trim().toLowerCase();

  const filteredUsers = users.filter((user) => {
    const matchesRole =
      roleFilter === 'all' ||
      String(user.role || 'user').toLowerCase() === roleFilter;

    const matchesSearch =
      !query ||
      String(user.email || '').toLowerCase().includes(query) ||
      String(user.name || user.full_name || '').toLowerCase().includes(query) ||
      String(user.id ?? '').toLowerCase().includes(query);

    return matchesRole && matchesSearch;
  });


  const adminCount = users.filter(
    (user) => String(user.role || '').toLowerCase() === 'admin'
  ).length;

  const superAdminCount = users.filter(
    (user) => String(user.role || '').toLowerCase() === 'superadmin'
  ).length;


  const columns = [
    {
      key: 'email',
      title: 'Account',
      minWidth: 270,
      render: (user) => (
        <div className="group/account flex min-w-0 items-center gap-3 py-1">

          <div className="relative shrink-0">
            <span className={`
              flex h-10 w-10 items-center justify-center
              rounded-xl bg-gradient-to-br
              ${getAvatarColor(user)}
              text-xs font-bold text-white
              shadow-sm transition-all duration-300
              group-hover/account:scale-105
              group-hover/account:shadow-md
            `}>
              {initialsFor(user)}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="
              truncate text-[13px] font-bold
              text-slate-800 transition-colors
              group-hover/account:text-indigo-700
            ">
              {user.name || user.full_name || user.email || 'Unnamed account'}
            </div>

            {user.email && (
              <div className="mt-0.5 truncate text-xs text-slate-500">
                {user.email}
              </div>
            )}

            {user.id != null && (
              <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                ID: #{user.id}
              </div>
            )}
          </div>

          <ChevronRight
            size={15}
            className="
              mr-1 shrink-0 text-slate-300
              opacity-0 transition-all duration-200
              group-hover/account:translate-x-0.5
              group-hover/account:opacity-100
            "
          />

        </div>
      ),
    },

    {
      key: 'role',
      title: 'Role',
      width: 140,
      render: (user) => {
        const config = getRoleDetails(user.role);
        const Icon = config.icon;

        return (
          <span className={`
            inline-flex items-center gap-1.5
            rounded-lg border px-2.5 py-1.5
            text-[11px] font-bold
            transition-all duration-200
            hover:shadow-sm
            ${config.classes}
          `}>
            <Icon size={13} />
            {config.label}
          </span>
        );
      },
    },

    {
      key: 'managed_by',
      title: 'Managed by',
      width: 190,
      render: (user) => {
        const manager = user.managed_by || user.admin_email;

        return (
          <div className="flex items-center gap-2">
            <span className="
              grid h-8 w-8 shrink-0 place-items-center
              rounded-lg bg-slate-100 text-slate-500
            ">
              <Building2 size={15} />
            </span>

            <span className="min-w-0 truncate text-xs font-medium text-slate-600">
              {manager ||
                (user.admin_id
                  ? `Admin #${user.admin_id}`
                  : 'Platform-wide')}
            </span>
          </div>
        );
      },
    },

    {
      key: 'last_login',
      title: 'Last sign-in',
      width: 210,
      render: (user) => {
        const lastLogin = formatLastLogin(user);

        return (
          <div className="flex items-center gap-2">
            <span className="
              grid h-8 w-8 shrink-0 place-items-center
              rounded-lg bg-slate-50 text-slate-400
            ">
              <Clock3 size={15} />
            </span>

            <div>
              {lastLogin ? (
                <>
                  <time
                    dateTime={
                      user.last_login ||
                      user.last_login_at ||
                      user.last_seen_at
                    }
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {lastLogin}
                  </time>
                  <span className="text-[10px] text-slate-400">
                    Last activity
                  </span>
                </>
              ) : (
                <span className="text-xs font-medium text-slate-400">
                  No sign-in yet
                </span>
              )}
            </div>
          </div>
        );
      },
    },
  ];


  return (
    <section
      className="space-y-5"
      aria-label="Platform users"
    >

      {/* Summary Header */}

      <div className="
        relative overflow-hidden rounded-2xl
        border border-slate-200 bg-white
        p-5 shadow-sm transition-shadow duration-300
        hover:shadow-md sm:p-6
      ">

        <div className="
          pointer-events-none absolute -right-12 -top-20
          h-48 w-48 rounded-full bg-indigo-100/60 blur-3xl
        " />

        <div className="
          relative flex flex-col gap-4
          sm:flex-row sm:items-center sm:justify-between
        ">

          <div className="flex items-center gap-3">
            <div className="
              grid h-12 w-12 shrink-0 place-items-center
              rounded-xl bg-indigo-50 text-indigo-600
              ring-1 ring-indigo-100
            ">
              <Users size={23} />
            </div>

            <div>
              <h2 className="
                text-lg font-bold tracking-tight text-slate-900
              ">
                User Management
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Manage and monitor all platform accounts.
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={refetch}
            loading={isFetching}
            disabled={isFetching}
          >
            <span className="inline-flex items-center gap-2">
              <RefreshCw
                size={14}
                className={isFetching ? 'animate-spin' : ''}
              />
              {isFetching ? 'Refreshing...' : 'Refresh'}
            </span>
          </Button>

        </div>


        {/* Statistics */}

        <div className="
          relative mt-6 grid grid-cols-1
          gap-3 sm:grid-cols-3
        ">

          <div className="
            group flex items-center gap-3
            rounded-xl border border-slate-100
            bg-slate-50/70 p-3.5
            transition-all duration-200
            hover:-translate-y-0.5
            hover:border-indigo-200 hover:bg-indigo-50/60
            hover:shadow-sm
          ">
            <span className="
              grid h-10 w-10 place-items-center
              rounded-lg bg-indigo-100 text-indigo-700
              transition-transform duration-200
              group-hover:scale-110
            ">
              <Users size={19} />
            </span>

            <div>
              <p className="text-xl font-bold text-slate-900">
                {totalUsers}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Total accounts
              </p>
            </div>
          </div>


          <div className="
            group flex items-center gap-3
            rounded-xl border border-slate-100
            bg-slate-50/70 p-3.5
            transition-all duration-200
            hover:-translate-y-0.5
            hover:border-amber-200 hover:bg-amber-50/60
            hover:shadow-sm
          ">
            <span className="
              grid h-10 w-10 place-items-center
              rounded-lg bg-amber-100 text-amber-700
              transition-transform duration-200
              group-hover:scale-110
            ">
              <ShieldCheck size={19} />
            </span>

            <div>
              <p className="text-xl font-bold text-slate-900">
                {adminCount}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Administrators
              </p>
            </div>
          </div>


          <div className="
            group flex items-center gap-3
            rounded-xl border border-slate-100
            bg-slate-50/70 p-3.5
            transition-all duration-200
            hover:-translate-y-0.5
            hover:border-rose-200 hover:bg-rose-50/60
            hover:shadow-sm
          ">
            <span className="
              grid h-10 w-10 place-items-center
              rounded-lg bg-rose-100 text-rose-700
              transition-transform duration-200
              group-hover:scale-110
            ">
              <ShieldCheck size={19} />
            </span>

            <div>
              <p className="text-xl font-bold text-slate-900">
                {superAdminCount}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Super administrators
              </p>
            </div>
          </div>

        </div>

      </div>


      {/* Search and Filters */}

      <div className="
        rounded-2xl border border-slate-200
        bg-white p-4 shadow-sm sm:p-5
      ">

        <div className="
          mb-4 flex flex-col gap-1
          sm:flex-row sm:items-center sm:justify-between
        ">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              All platform accounts
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Search accounts or filter by access role.
            </p>
          </div>

          <span className="
            w-fit rounded-full bg-slate-100
            px-2.5 py-1 text-[10px]
            font-semibold text-slate-600
          ">
            Auto-refresh · 30 sec
          </span>
        </div>


        <div className="
          grid grid-cols-1 gap-3
          sm:grid-cols-[minmax(0,1fr)_210px]
        ">

          <div className="relative min-w-0">
            <Search
              size={17}
              className="
                pointer-events-none absolute left-3.5
                top-1/2 -translate-y-1/2 text-slate-400
              "
            />

            <Input
              aria-label="Search platform accounts"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email, or account ID"
            />
          </div>


          <div className="relative">
            <ShieldCheck
              size={16}
              className="
                pointer-events-none absolute left-3.5
                top-1/2 z-10 -translate-y-1/2 text-slate-400
              "
            />

            <label
              className="sr-only"
              htmlFor="superadmin-role-filter"
            >
              Filter accounts by role
            </label>

            <select
              id="superadmin-role-filter"
              aria-label="Filter accounts by role"
              className="
                input h-full min-h-10 w-full
                cursor-pointer appearance-none
                rounded-xl border border-slate-200
                bg-white py-2 pl-10 pr-8
                text-xs font-semibold text-slate-700
                outline-none transition-all duration-200
                hover:border-indigo-300
                focus:border-indigo-400
                focus:ring-4 focus:ring-indigo-50
              "
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="all">All roles</option>

              {roles.map((role) => (
                <option key={role} value={role}>
                  {role === 'superadmin'
                    ? 'Super Admin'
                    : role.charAt(0).toUpperCase() + role.slice(1)}
                </option>
              ))}
            </select>
          </div>

        </div>


        <div className="
          mt-4 flex flex-wrap items-center
          justify-between gap-2 border-t
          border-slate-100 pt-3
        ">
          <p
            className="text-xs font-medium text-slate-500"
            aria-live="polite"
          >
            Showing{' '}
            <span className="font-bold text-slate-800">
              {filteredUsers.length}
            </span>
            {' '}of{' '}
            <span className="font-bold text-slate-800">
              {totalUsers}
            </span>
            {' '}accounts
          </p>

          {(search || roleFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setRoleFilter('all');
              }}
              className="
                rounded-lg px-2.5 py-1.5
                text-[11px] font-semibold text-indigo-600
                transition-colors hover:bg-indigo-50
                hover:text-indigo-800
              "
            >
              Clear filters
            </button>
          )}
        </div>

      </div>


      {/* Users Table */}

      <div className="
        overflow-hidden rounded-2xl
        border border-slate-200 bg-white
        shadow-sm transition-shadow duration-300
        hover:shadow-md
      ">

        <div className="
          flex items-center justify-between
          border-b border-slate-100
          bg-slate-50/60 px-4 py-3.5 sm:px-5
        ">
          <div className="flex items-center gap-2">
            <UserRound size={16} className="text-indigo-600" />
            <span className="text-xs font-bold text-slate-700">
              Account Directory
            </span>
          </div>

          <span className="
            rounded-md border border-slate-200
            bg-white px-2 py-1
            text-[10px] font-semibold text-slate-500
          ">
            {filteredUsers.length} records
          </span>
        </div>

        <div className="
          [&_tbody_tr]:transition-colors
          [&_tbody_tr:hover]:bg-indigo-50/40
          [&_thead_th]:bg-slate-50/80
          [&_thead_th]:text-[10px]
          [&_thead_th]:font-bold
          [&_thead_th]:uppercase
          [&_thead_th]:tracking-wider
          [&_thead_th]:text-slate-500
        ">
          <Table
            columns={columns}
            rows={filteredUsers}
            compact
            empty={
              search || roleFilter !== 'all'
                ? 'No accounts match these filters.'
                : 'No accounts to show yet.'
            }
          />
        </div>

      </div>

    </section>
  );
}
