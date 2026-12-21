
import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
  Search,
  RefreshCw,
  Users,
  UserPlus,
  ShieldCheck,
  CalendarClock,
} from 'lucide-react';

import { useListAdminUsersQuery } from '../api.js';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState.jsx';
import { ProfileAvatar } from '../../../components/ui/Avatar/ProfileAvatar.jsx';
import { parseServerDate } from '../../../utils/date.js';

const avatarColors = [
  { bg: '#F0E7FF', text: '#7041C7', border: '#E6D7FF' },
  { bg: '#E1EDFF', text: '#2864C5', border: '#D2E3FF' },
  { bg: '#DCFCEB', text: '#16834A', border: '#C5F4D9' },
  { bg: '#FFF0D9', text: '#C47719', border: '#FFE4B8' },
  { bg: '#FFE4EC', text: '#D04470', border: '#FFD1DE' },
  { bg: '#DDF7F7', text: '#16878A', border: '#C6EEEE' },
  { bg: '#E8E8FF', text: '#5556B8', border: '#D9D9FF' },
  { bg: '#FFE9DB', text: '#C15E28', border: '#FFDBC7' },
  { bg: '#E5F0FF', text: '#3976B8', border: '#D2E5FF' },
  { bg: '#FCE7F3', text: '#BE427F', border: '#F9D2E8' },
  { bg: '#E9F5E1', text: '#578A32', border: '#D9EBCB' },
  { bg: '#F1EAFE', text: '#8055B9', border: '#E5D8FA' },
];

function getUserKey(user) {
  return String(
    user.id ??
    user.email ??
    user.name ??
    user.full_name ??
    'unknown-user'
  ).toLowerCase();
}

function formatLastLogin(user) {
  const value =
    user.last_login ||
    user.last_login_at ||
    user.last_seen_at;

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

export function AdminUsersTable({ onCreateClick }) {
  const [search, setSearch] = useState('');
  const currentUser = useSelector((state) => state.auth.user);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useListAdminUsersQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    pollingInterval: 10_000,
    skipPollingIfUnfocused: true,
  });

  const users = Array.isArray(data?.users)
    ? data.users
    : Array.isArray(data?.data?.users)
      ? data.data.users
      : Array.isArray(data)
        ? data
        : [];

  const total =
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    users.length;

  const query = search.trim().toLowerCase();

  const filteredUsers = users.filter((user) =>
    [
      user.email,
      user.name,
      user.full_name,
      user.id,
    ].some((value) =>
      String(value ?? '').toLowerCase().includes(query)
    )
  );

  // Assign distinct colors to users in the current API list.
  // Search does not change the assigned color.
  const avatarColorByUser = new Map();

  users.forEach((user, index) => {
    const key = getUserKey(user);

    if (!avatarColorByUser.has(key)) {
      avatarColorByUser.set(
        key,
        avatarColors[index % avatarColors.length]
      );
    }
  });

  const columns = [
    {
      key: 'account',
      title: 'Account',
      minWidth: 280,
      render: (user) => {
        const displayName =
          user.name ||
          user.full_name ||
          user.email ||
          'Unnamed account';

        const avatarColor =
          avatarColorByUser.get(getUserKey(user)) ||
          avatarColors[0];

        return (
          <div className="premium-user-account">
            <div
              className="premium-user-avatar"
              style={{
                background: avatarColor.bg,
                color: avatarColor.text,
                borderColor: avatarColor.border,
              }}
            >
              <ProfileAvatar
                user={{ ...user, name: displayName }}
                alt={`${displayName} profile picture`}
                fallbackClassName="premium-user-avatar-fallback"
                zoomOnClick
              />
              <span className="premium-avatar-status" />
            </div>

            <div className="premium-user-details">
              <div className="premium-user-name">
                {displayName}
              </div>

              {user.email &&
                (user.name || user.full_name) && (
                  <div className="premium-user-email">
                    {user.email}
                  </div>
                )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'role',
      title: 'Role',
      width: 130,
      render: (user) => {
        const isAdmin =
          String(user.role || 'user').toLowerCase() === 'admin';

        return (
          <span
            className={`premium-role-badge ${
              isAdmin
                ? 'premium-role-admin'
                : 'premium-role-user'
            }`}
          >
            <ShieldCheck size={13} />
            {String(user.role || 'user').replace(
              /\b\w/g,
              (letter) => letter.toUpperCase()
            )}
          </span>
        );
      },
    },
    {
      key: 'managed_by',
      title: 'Managed by',
      width: 160,
      render: (user) => {
        const manager = user.managed_by || user.admin_email;

        const isCurrentAdmin =
          user.admin_id != null &&
          String(user.admin_id) === String(currentUser?.id);

        return (
          <span className="premium-managed-by">
            {manager ||
              (isCurrentAdmin
                ? 'You'
                : user.admin_id
                  ? 'Workspace admin'
                  : 'Your workspace')}
          </span>
        );
      },
    },
    {
      key: 'last_login',
      title: 'Last sign-in',
      width: 200,
      render: (user) => {
        const date = formatLastLogin(user);

        const value =
          user.last_login ||
          user.last_login_at ||
          user.last_seen_at;

        return date ? (
          <time
            dateTime={value}
            className="premium-login-date"
          >
            <CalendarClock size={13} />
            {date}
          </time>
        ) : (
          <span className="premium-no-login">
            Never signed in
          </span>
        );
      },
    },
  ];

  return (
    <>
      <style>{`
        .admin-users {
          width: 100%;
          min-width: 0;
          color: #334155;
          --premium-primary: #5146df;
        }

        .admin-users * {
          box-sizing: border-box;
        }

        /* Summary toolbar */

        .admin-users-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 20px;
        }

        .admin-users-summary {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px 8px 8px;
          border: 1px solid #edf0f8;
          border-radius: 12px;
          background: linear-gradient(120deg, #fff, #fafaff);
          transition: border-color .25s ease,
            box-shadow .25s ease,
            transform .25s ease;
        }

        .admin-users-summary:hover {
          border-color: #dcdcff;
          box-shadow: 0 5px 16px rgba(79, 70, 229, .07);
          transform: translateY(-2px);
        }

        .admin-users-summary-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border: 1px solid #e5e7ff;
          border-radius: 11px;
          background: linear-gradient(145deg, #f0f1ff, #e7e9ff);
          color: #5146df;
          transition: transform .25s ease;
        }

        .admin-users-summary:hover .admin-users-summary-icon {
          transform: rotate(-5deg) scale(1.05);
        }

        .admin-users-count {
          color: #263247;
          font-size: 13px;
          font-weight: 750;
        }

        .admin-users-caption {
          margin-top: 4px;
          color: #939bad;
          font-size: 11px;
        }

        .admin-users-actions {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .admin-refresh-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 39px;
          padding: 0 14px;
          border: 1px solid #e5e7ef;
          border-radius: 9px;
          background: #fff;
          color: #64748b;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
          transition: all .22s ease;
        }

        .admin-refresh-button:hover:not(:disabled) {
          border-color: #c8c9fb;
          background: #f5f5ff;
          color: #4f46e5;
          box-shadow: 0 4px 12px rgba(79, 70, 229, .08);
          transform: translateY(-2px);
        }

        .admin-refresh-button:active:not(:disabled) {
          transform: scale(.97);
        }

        .admin-refresh-button:disabled {
          cursor: not-allowed;
          opacity: .6;
        }

        /* Search */

        .admin-users-search-area {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 17px;
          padding: 11px 14px;
          border: 1px solid #e9ebf2;
          border-radius: 11px;
          background: #fafbfe;
          transition: border-color .25s ease,
            background .25s ease,
            box-shadow .25s ease;
        }

        .admin-users-search-area:focus-within {
          border-color: #a5a5f5;
          background: #fff;
          box-shadow: 0 0 0 4px rgba(99, 102, 241, .07);
        }

        .admin-users-search-icon {
          flex-shrink: 0;
          color: #929bb0;
          transition: color .2s ease, transform .2s ease;
        }

        .admin-users-search-area:focus-within .admin-users-search-icon {
          color: #5146df;
          transform: scale(1.08);
        }

        .admin-users-search-input {
          flex: 1;
          min-width: 0;
        }

        .admin-users-search-input input {
          width: 100%;
          min-height: 35px;
          border: none;
          border-radius: 0;
          background: transparent;
          color: #334155;
          font-size: 12px;
          outline: none;
          box-shadow: none;
        }

        .admin-users-search-input input:focus {
          border: none;
          outline: none;
          box-shadow: none;
        }

        .admin-users-search-input input::placeholder {
          color: #a0a8b6;
        }

        /* Results */

        .admin-users-results {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 12px;
          color: #8b95a5;
          font-size: 11px;
        }

        .admin-users-results strong {
          color: #475569;
          font-weight: 700;
        }

        .admin-users-live-indicator {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #42956b;
          font-size: 10px;
          font-weight: 600;
        }

        .admin-users-live-indicator span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #36ae73;
          box-shadow: 0 0 0 3px rgba(54, 174, 115, .10);
        }

        /* Table container */

        .admin-users-table {
          width: 100%;
          min-width: 0;
          overflow-x: auto;
          border: 1px solid #e9ecf3;
          border-radius: 12px;
          background: #fff;
          box-shadow: 0 2px 8px rgba(15, 23, 42, .018);
          scrollbar-width: thin;
          scrollbar-color: #d8dce5 transparent;
          transition: border-color .25s ease,
            box-shadow .25s ease;
        }

        .admin-users-table:hover {
          border-color: #dfe2ef;
          box-shadow: 0 6px 18px rgba(15, 23, 42, .035);
        }

        .admin-users-table table {
          width: 100%;
          min-width: 690px;
          border-collapse: separate;
          border-spacing: 0;
        }

        .admin-users-table thead th {
          padding: 14px 17px;
          border-bottom: 1px solid #e9ecf3;
          background: #f8f9fd;
          color: #778197;
          font-size: 10px;
          font-weight: 750;
          letter-spacing: .055em;
          text-align: left;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .admin-users-table tbody td {
          position: relative;
          padding: 14px 17px;
          border-bottom: 1px solid #f0f2f6;
          background: #fff;
          color: #475569;
          font-size: 12px;
          vertical-align: middle;
          transition: background .2s ease;
        }

        .admin-users-table tbody tr:last-child td {
          border-bottom: none;
        }

        .admin-users-table tbody tr td:first-child::before {
          position: absolute;
          top: 20%;
          bottom: 20%;
          left: 0;
          width: 3px;
          border-radius: 0 5px 5px 0;
          background: #6258e8;
          content: '';
          opacity: 0;
          transform: scaleY(.4);
          transition: opacity .2s ease, transform .2s ease;
        }

        .admin-users-table tbody tr:hover td {
          background: #fafaff;
        }

        .admin-users-table tbody tr:hover td:first-child::before {
          opacity: 1;
          transform: scaleY(1);
        }

        /* Account */

        .premium-user-account {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .premium-user-avatar {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border: 1px solid;
          border-radius: 13px;
          font-size: 14px;
          font-weight: 750;
          box-shadow: inset 0 1px 2px rgba(255,255,255,.8);
          transition: transform .25s ease, box-shadow .25s ease;
          overflow: hidden;
        }

        .premium-user-avatar-fallback {
          background: transparent;
          color: inherit;
          font-size: inherit;
          font-weight: inherit;
        }

        .admin-users-table tbody tr:hover .premium-user-avatar {
          transform: translateY(-2px) scale(1.06);
          box-shadow: 0 5px 12px rgba(15, 23, 42, .10);
        }

        .premium-avatar-status {
          position: absolute;
          right: -2px;
          bottom: -2px;
          width: 10px;
          height: 10px;
          border: 2px solid #fff;
          border-radius: 50%;
          background: #94a3b8;
        }

        .premium-user-details {
          min-width: 0;
        }

        .premium-user-name {
          overflow: hidden;
          color: #293449;
          font-size: 12px;
          font-weight: 700;
          text-overflow: ellipsis;
          white-space: nowrap;
          transition: color .2s ease;
        }

        .admin-users-table tbody tr:hover .premium-user-name {
          color: #5146df;
        }

        .premium-user-email {
          overflow: hidden;
          margin-top: 4px;
          color: #969fb0;
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Role badges */

        .premium-role-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border: 1px solid transparent;
          border-radius: 7px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .premium-role-badge:hover {
          transform: translateY(-1px);
          box-shadow: 0 3px 8px rgba(15, 23, 42, .05);
        }

        .premium-role-admin {
          border-color: #f4e5c7;
          background: #fff9ed;
          color: #ae792c;
        }

        .premium-role-user {
          border-color: #e1e6ff;
          background: #f1f3ff;
          color: #565cc0;
        }

        /* Manager */

        .premium-managed-by {
          display: inline-block;
          max-width: 160px;
          overflow: hidden;
          color: #667085;
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Login */

        .premium-login-date {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #667085;
          font-size: 11px;
          white-space: nowrap;
        }

        .premium-login-date svg {
          color: #9aa3b5;
        }

        .premium-no-login {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 8px;
          border: 1px solid #edf0f4;
          border-radius: 6px;
          background: #fafbfc;
          color: #929bab;
          font-size: 10px;
        }

        .admin-users-error {
          margin-bottom: 10px;
        }

        @media (max-width: 600px) {
          .admin-users-toolbar {
            align-items: flex-start;
          }

          .admin-users-actions {
            width: 100%;
            justify-content: flex-end;
          }

          .admin-users-search-area {
            padding: 9px 11px;
          }

          .admin-users-table thead th {
            padding: 12px;
          }

          .admin-users-table tbody td {
            padding: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-users *,
          .admin-users *::before,
          .admin-users *::after {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>

      <section
        className="admin-users"
        aria-label="Managed users"
      >
        {isLoading ? (
          <Skeleton rows={5} />
        ) : isError ? (
          <div className="admin-users-error">
            <Alert
              tone="danger"
              title="Could not load your users"
            >
              {error?.data?.detail ||
                error?.error ||
                'Network error'}
            </Alert>
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            title="No users yet"
            description="Create your first managed user to give them access to your workspace."
            action={
              <Button onClick={onCreateClick}>
                <UserPlus size={15} />
                Create user
              </Button>
            }
          />
        ) : (
          <>
            <div className="admin-users-toolbar">
              <div className="admin-users-summary">
                <div className="admin-users-summary-icon">
                  <Users size={19} />
                </div>

                <div>
                  <div className="admin-users-count">
                    {total} Managed {total === 1 ? 'User' : 'Users'}
                  </div>

                  <div className="admin-users-caption">
                    Manage workspace accounts and permissions
                  </div>
                </div>
              </div>

              <div className="admin-users-actions">
                <button
                  type="button"
                  className="admin-refresh-button"
                  onClick={refetch}
                  disabled={isFetching}
                >
                  <RefreshCw
                    size={14}
                    className={isFetching ? 'animate-spin' : ''}
                  />
                  {isFetching ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>

            <div className="admin-users-search-area">
              <Search
                size={17}
                className="admin-users-search-icon"
              />

              <div className="admin-users-search-input">
                <Input
                  aria-label="Search managed users"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, email, or account ID..."
                />
              </div>
            </div>

            <div className="admin-users-results" aria-live="polite">
              <span>
                Showing <strong>{filteredUsers.length}</strong> of{' '}
                <strong>{total}</strong> users
              </span>

              <span className="admin-users-live-indicator">
                <span />
                Auto-sync enabled
              </span>
            </div>

            <div className="admin-users-table">
              <Table
                columns={columns}
                rows={filteredUsers}
                compact
                empty="No users match your search."
              />
            </div>
          </>
        )}
      </section>
    </>
  );
}
