
import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  RefreshCw,
  Search,
  X,
  UserRound,
  CalendarDays,
  Building2,
  Activity,
  Eye,
  ShieldCheck,
  AlertCircle,
  Filter,
  FileText,
  ArrowUpRight,
} from 'lucide-react';

import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';

import {
  useListActivityQuery,
  useListOrganizationsQuery,
  useListAllUsersQuery,
} from '../api.js';

const blankFilters = {
  actor_user_id: '',
  selected_admin_id: '',
  selected_user_id: '',
  date_from: '',
  date_to: '',
};

const show = (value) =>
  value == null || value === '' ? '—' : String(value);

const errorStatus = (error) =>
  error?.status ?? error?.originalStatus;

const titleCase = (value) =>
  String(value ?? '')
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const actionLabels = {
  'auth.login.succeeded': 'Signed in successfully',
  'auth.login.success': 'Signed in successfully',
  'auth.login_succeeded': 'Signed in successfully',
  'auth.login.failed': 'Sign-in failed',
  'auth.login.failure': 'Sign-in failed',
  'auth.login_failed': 'Sign-in failed',
  'user.reassigned': 'User reassigned',
  'user.created_by_admin': 'User created',
  'post.publish_requested': 'Publishing requested',
  'post.approved': 'Post approved',
  'post.rejected': 'Post rejected',
  'post.published': 'Post published',
  'user.created': 'User created',
  'user.updated': 'User updated',
  'user.deleted': 'User deleted',
  'user.activated': 'User activated',
  'user.deactivated': 'User deactivated',
  'user.role_updated': 'User role updated',
  'brand.created': 'Brand created',
  'brand.updated': 'Brand updated',
};

const subjectRole = (event) => {
  const details = event?.details ?? {};

  return String(
    event?.subject_role ??
    event?.target_role ??
    details.subject_role ??
    details.target_role ??
    details.role ??
    details.user_role ??
    ''
  ).toLowerCase();
};

const eventType = (event) =>
  subjectRole(event).includes('admin')
    ? 'Admin'
    : titleCase(String(event?.action || '').split('.')[0]) || 'General';

const actorRoleLabel = (event) =>
  titleCase(event?.actor_role) || 'System';

const readableAction = (eventOrAction) => {
  const event =
    typeof eventOrAction === 'object' && eventOrAction !== null
      ? eventOrAction
      : null;

  const action = event ? event.action : eventOrAction;
  const target = eventType(event);
  const value = String(action || '').toLowerCase();

  if (target === 'Admin' && value.startsWith('user.')) {
    const verb = value.slice('user.'.length).split(/[._-]/)[0];

    const labels = {
      created: 'Admin created',
      deleted: 'Admin deleted',
      updated: 'Admin updated',
      activated: 'Admin activated',
      deactivated: 'Admin deactivated',
    };

    if (labels[verb]) return labels[verb];
  }

  return actionLabels[action] || titleCase(action) || 'Activity recorded';
};

const actionStyle = (action) => {
  const value = String(action || '').toLowerCase();

  if (
    value.includes('approved') ||
    value.includes('published') ||
    value.includes('created') ||
    value.includes('activated')
  ) {
    return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  }

  if (
    value.includes('rejected') ||
    value.includes('deleted') ||
    value.includes('deactivated') ||
    value.includes('failed')
  ) {
    return 'bg-rose-50 text-rose-700 ring-rose-100';
  }

  if (
    value.includes('requested') ||
    value.includes('updated') ||
    value.includes('reassigned')
  ) {
    return 'bg-amber-50 text-amber-700 ring-amber-100';
  }

  return 'bg-indigo-50 text-indigo-700 ring-indigo-100';
};

const formatDate = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const formatDateParts = (value) => {
  if (!value) return { date: '—', time: '' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: '—', time: '' };
  return {
    date: date.toLocaleDateString(undefined, { dateStyle: 'medium' }),
    time: date.toLocaleTimeString(undefined, { timeStyle: 'short' }),
  };
};

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition hover:border-indigo-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

const labelClass =
  'mb-1.5 block text-xs font-medium text-slate-600';

export function SuperAdminActivityLogPage() {
  const [draft, setDraft] = useState(blankFilters);
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const organizationsQuery = useListOrganizationsQuery();

  const selectedAdminId = draft.selected_admin_id
    ? Number(draft.selected_admin_id)
    : undefined;

  const usersQuery = useListAllUsersQuery(
    {
      page: 1,
      limit: 100,
      role: 'USER',
      ...(selectedAdminId != null
        ? { adminId: selectedAdminId }
        : {}),
    },
    { refetchOnMountOrArgChange: true }
  );

  const params = useMemo(
    () => ({ page, limit: 50, ...filters }),
    [page, filters]
  );

  const query = useListActivityQuery(params);

  /** @type {import('../api.js').SuperadminActivityResponse} */
  const data = query.data ?? {};
  const events = Array.isArray(data.activity) ? data.activity : [];
  const total = Number(data.total ?? 0);
  const limit = Math.max(1, Number(data.limit) || 50);
  const currentPage = Number(data.page) || page;
  const pages = Math.max(1, Math.ceil(total / limit));

  const organizationData = organizationsQuery.data;

  const organizations =
    organizationData?.organizations ??
    organizationData?.data?.organizations ??
    (Array.isArray(organizationData) ? organizationData : []);

  const admins = organizations
    .map((org) => ({
      id: org.admin_id ?? org.admin?.id ?? org.id,
      name:
        org.admin?.name ??
        org.admin?.personal_name ??
        org.personal_name ??
        org.admin_email ??
        org.email,
      email: org.admin?.email ?? org.admin_email ?? org.email,
      organization: org.org_name ?? org.organization_name ?? '',
      active:
        (org.is_active ?? org.admin?.is_active) !== false &&
        (org.is_active ?? org.admin?.is_active) !== 0 &&
        String(org.status ?? org.admin?.status ?? 'active').toLowerCase() !== 'inactive',
    }))
    .filter((admin) => admin.id != null && admin.active);

  const userData = usersQuery.data;

  const userList =
    userData?.users ??
    userData?.data?.users ??
    (Array.isArray(userData) ? userData : []);

  const managedUsers = userList.filter((user) => {
    if (selectedAdminId == null) return true;

    const assignedAdmin =
      user.admin_id ??
      user.admin?.id ??
      user.managed_by?.id ??
      user.organization_admin_id;

    return assignedAdmin == null ||
      String(assignedAdmin) === String(selectedAdminId);
  });

  const update = (key, value) => {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const applyFilters = (event) => {
    event.preventDefault();

    const next = Object.fromEntries(
      Object.entries({
        actor_user_id:
          draft.selected_user_id || draft.selected_admin_id,
        date_from: draft.date_from,
        date_to: draft.date_to,
      }).filter(([, value]) => String(value).trim())
    );

    setFilters(next);
    setPage(1);
    setSelectedEvent(null);
  };

  const clearFilters = () => {
    setDraft(blankFilters);
    setFilters({});
    setPage(1);
    setSelectedEvent(null);
  };

  const appliedCount = Object.keys(filters).length;

  return (
    <div className="min-h-screen space-y-4 bg-gradient-to-b from-indigo-50/50 via-slate-50 to-white pb-6">

      {/* Header */}
      <header className="relative isolate flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-indigo-100 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:px-5">
        <div className="pointer-events-none absolute -right-8 -top-12 -z-10 h-36 w-64 rounded-full bg-gradient-to-br from-violet-100 via-indigo-50 to-cyan-50 blur-2xl" />
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200">
            <Activity size={20} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <h1 className="text-xl font-bold leading-tight tracking-tight text-slate-900">
                Activity Log
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">A clear view of what’s happening across your platform.</p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
          className="!rounded-xl !border-indigo-100 !px-4 transition-all hover:!border-indigo-300 hover:!bg-indigo-50 hover:!text-indigo-700"
        >
          <RefreshCw
            size={13}
            className={`mr-1.5 ${query.isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

        <SummaryCard
          label="Total activities"
          value={query.isSuccess ? total.toLocaleString() : '—'}
          description="Recorded platform events"
          icon={ClipboardList}
          iconStyle="bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-600 ring-1 ring-indigo-100"
        />

        <SummaryCard
          label="Current page"
          value={query.isSuccess ? `${currentPage} / ${pages}` : '—'}
          description={`${events.length} activities displayed`}
          icon={Activity}
          iconStyle="bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-600 ring-1 ring-emerald-100"
        />

        <SummaryCard
          label="Active filters"
          value={appliedCount}
          description="Applied search conditions"
          icon={Filter}
          iconStyle="bg-gradient-to-br from-amber-50 to-orange-100 text-orange-600 ring-1 ring-orange-100"
        />

      </div>

      {/* Filters */}
      <Card
        title="Filter activities"
        subtitle="Narrow results by admin, user, or date."
        className="relative overflow-hidden !rounded-xl !border-indigo-100 !shadow-sm before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-indigo-500 before:via-violet-500 before:to-cyan-400"
      >
        <form onSubmit={applyFilters}>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <label>
              <span className={labelClass}>Admin</span>

              <div className="relative">
                <ShieldCheck
                  size={14}
                  className="absolute left-3 top-2.5 text-indigo-500"
                />

                <select
                  className={inputClass}
                  style={{ paddingLeft: '32px' }}
                  value={draft.selected_admin_id}
                  onChange={(e) => {
                    setDraft((current) => ({
                      ...current,
                      selected_admin_id: e.target.value,
                      selected_user_id: '',
                    }));
                  }}
                >
                  <option value="">All admins</option>

                  {admins.map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.name || admin.email || `Admin ${admin.id}`}
                      {admin.organization
                        ? ` · ${admin.organization}`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              {organizationsQuery.isError && (
                <span className="mt-1 block text-[10px] text-amber-600">
                  Admin list unavailable.
                </span>
              )}
            </label>

            <label>
              <span className={labelClass}>User</span>

              <div className="relative">
                <UserRound
                  size={14}
                  className="absolute left-3 top-2.5 text-violet-500"
                />

                <select
                  className={inputClass}
                  style={{ paddingLeft: '32px' }}
                  value={draft.selected_user_id}
                  onChange={(e) =>
                    update('selected_user_id', e.target.value)
                  }
                >
                  <option value="">
                    All users{draft.selected_admin_id ? ' for this admin' : ''}
                  </option>

                  {managedUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.email ||
                        user.name ||
                        user.personal_name ||
                        user.full_name ||
                        `User ${user.id}`}
                    </option>
                  ))}
                </select>
              </div>

              {usersQuery.isLoading && (
                <span className="mt-1 block text-[10px] text-slate-500">
                  Loading users...
                </span>
              )}

              {usersQuery.isError && (
                <span className="mt-1 block text-[10px] text-amber-600">
                  Could not load users (HTTP {errorStatus(usersQuery.error) ?? 'error'}).
                </span>
              )}
            </label>

            <label>
              <span className={labelClass}>From</span>

              <div className="relative">
                <input
                  type="date"
                  className={inputClass}
                  value={draft.date_from}
                  onChange={(e) =>
                    update('date_from', e.target.value)
                  }
                />
              </div>
            </label>

            <label>
              <span className={labelClass}>To</span>

              <div className="relative">
                <input
                  type="date"
                  className={inputClass}
                  value={draft.date_to}
                  min={draft.date_from || undefined}
                  onChange={(e) =>
                    update('date_to', e.target.value)
                  }
                />
              </div>
            </label>

          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">

            <p className="inline-flex items-center gap-2 text-xs text-slate-500">
              <span className={`h-1.5 w-1.5 rounded-full ${appliedCount ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              {appliedCount > 0
                ? `${appliedCount} ${appliedCount === 1 ? 'filter' : 'filters'} applied`
                : 'No filters applied'}
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="!rounded-lg transition hover:bg-slate-100"
              >
                <X size={13} className="mr-1" />
                Clear
              </Button>

              <Button type="submit" size="sm" className="!rounded-lg !px-4">
                <Search size={13} className="mr-1" />
                Apply filters
              </Button>
            </div>

          </div>
        </form>
      </Card>

      {/* Activity History */}
      <Card
        title="Activity history"
        subtitle="Review actions performed across the platform."
        className="!rounded-2xl !shadow-sm"
      >

        {query.isLoading ? (

          <div className="flex flex-col items-center justify-center py-10">
            <RefreshCw
              size={22}
              className="animate-spin text-indigo-600"
            />

            <p className="mt-2 text-xs font-medium text-slate-600">
              Loading activities...
            </p>
          </div>

        ) : query.isError ? (

          <div className="rounded-lg border border-rose-100 bg-rose-50 p-4 text-center">
            <AlertCircle
              size={23}
              className="mx-auto text-rose-500"
            />

            <h3 className="mt-2 text-sm font-bold text-rose-800">
              Unable to load activities
            </h3>

            <p className="mt-1 text-xs text-rose-600">
              {errorStatus(query.error) === 403
                ? 'You do not have permission to view this activity.'
                : 'Please check your connection and try again.'}
            </p>

            {errorStatus(query.error) !== 403 && (
              <div className="mt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => query.refetch()}
                >
                  Try again
                </Button>
              </div>
            )}
          </div>

        ) : events.length === 0 ? (

          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
              <FileText size={21} className="text-slate-400" />
            </div>

            <h3 className="mt-3 text-sm font-bold text-slate-800">
              No activities found
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Try changing your filters to find activity records.
            </p>

            {appliedCount > 0 && (
              <button
                onClick={clearFilters}
                className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Clear all filters
              </button>
            )}
          </div>

        ) : (

          <>
            {/* Desktop Table */}
            <div className="hidden w-full overflow-x-auto md:block">
              <table className="w-full min-w-[850px] table-fixed text-left">

                <colgroup>
                  <col className="w-[24%]" />
                  <col className="w-[27%]" />
                  <col className="w-[19%]" />
                  <col className="w-[23%]" />
                  <col className="w-[7%]" />
                </colgroup>

                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70">
                    {[
                      'ACTIVITY',
                      'PERFORMED BY',
                      'DATE & TIME',
                      'RELATED TO',
                      'DETAILS',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className={`px-2 py-2 text-[10px] font-bold tracking-wider text-slate-500 ${
                          heading === 'DETAILS' ? 'text-right' : ''
                        }`}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      className="group border-b border-slate-100 transition-colors duration-200 hover:bg-indigo-50/40"
                    >

                      {/* Activity */}
                      <td className="px-2 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-all group-hover:scale-105 group-hover:bg-indigo-100">
                            <Activity size={15} />
                          </div>

                          <div className="min-w-0">
                            <p className="whitespace-normal break-words text-xs font-bold leading-4 text-slate-800 group-hover:text-indigo-700">
                              {readableAction(event)}
                            </p>

                            <span
                              className={`mt-1 inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${actionStyle(event.action)}`}
                            >
                              {actorRoleLabel(event)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Full Email */}
                      <td className="px-2 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                            <UserRound size={13} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="whitespace-normal break-all text-xs font-semibold leading-4 text-slate-700">
                              {event.actor_user_id == null
                                ? 'System'
                                : show(event.actor_email)}
                            </p>

                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {show(event.actor_role)}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <CalendarDays size={15} />
                          </span>
                          <span className="min-w-0 leading-4">
                            <span className="block text-xs font-semibold text-slate-700">
                              {formatDateParts(event.created_at).date}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate-400">
                              {formatDateParts(event.created_at).time}
                            </span>
                          </span>
                        </div>
                      </td>

                      {/* Related */}
                      <td className="py-2.5 pl-2 pr-0">
                        <div className="flex min-w-0 items-start gap-1.5">
                          <Building2
                            size={13}
                            className="mt-0.5 shrink-0 text-slate-400"
                          />

                          <span className="whitespace-normal break-all text-xs leading-4 text-slate-600">
                            {event.brand_name ||
                              event.subject_email ||
                              (event.post_id != null
                                ? 'Post'
                                : 'No related item')}
                          </span>
                        </div>
                      </td>

                      {/* Details */}
                      <td className="py-2.5 pl-0 pr-2 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(event)}
                          title="View activity details"
                          aria-label="View activity details"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-600 hover:text-white hover:shadow-sm"
                        >
                          <Eye size={14} />
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-2 md:hidden">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-lg border border-slate-200 bg-white p-3 transition-all duration-200 hover:border-indigo-200 hover:shadow-sm"
                >

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Activity size={15} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-xs font-bold text-slate-800">
                          {readableAction(event)}
                        </h3>

                        <span
                          className={`mt-1 inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${actionStyle(event.action)}`}
                        >
                          {actorRoleLabel(event)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedEvent(event)}
                      className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      aria-label="View activity details"
                    >
                      <Eye size={15} />
                    </button>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">

                    <p className="flex items-start gap-2 text-xs text-slate-500">
                      <UserRound
                        size={13}
                        className="mt-0.5 shrink-0 text-slate-400"
                      />
                      <span className="min-w-0 break-all leading-4">
                        {event.actor_user_id == null
                          ? 'System'
                          : show(event.actor_email)}
                      </span>
                    </p>

                    <p className="flex items-center gap-2 text-xs">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <CalendarDays size={15} />
                      </span>
                      <span className="leading-4">
                        <span className="block font-semibold text-slate-700">
                          {formatDateParts(event.created_at).date}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-slate-400">
                          {formatDateParts(event.created_at).time}
                        </span>
                      </span>
                    </p>

                    <p className="flex items-start gap-2 text-xs text-slate-500">
                      <Building2
                        size={13}
                        className="mt-0.5 shrink-0 text-slate-400"
                      />
                      <span className="min-w-0 break-all leading-4">
                        {event.brand_name ||
                          event.subject_email ||
                          (event.post_id != null
                            ? 'Post'
                            : 'No related item')}
                      </span>
                    </p>

                  </div>

                </article>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {!query.isLoading && !query.isError && total > 0 && (
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-[11px] text-slate-500">
              Showing page{' '}
              <strong className="text-slate-800">{currentPage}</strong>
              {' '}of{' '}
              <strong className="text-slate-800">{pages}</strong>
              <span className="ml-1 text-slate-400">
                ({total.toLocaleString()} records)
              </span>
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1 || query.isFetching}
                onClick={() => {
                  setPage((p) => p - 1);
                  setSelectedEvent(null);
                }}
                className="transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <ChevronLeft size={14} className="mr-1" />
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= pages || query.isFetching}
                onClick={() => {
                  setPage((p) => p + 1);
                  setSelectedEvent(null);
                }}
                className="transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                Next
                <ChevronRight size={14} className="ml-1" />
              </Button>
            </div>

          </div>
        )}

      </Card>

      {/* Activity Details Modal */}
      <Modal
        open={selectedEvent != null}
        onClose={() => setSelectedEvent(null)}
        title="Activity details"
        panelClassName="max-w-2xl"
      >
        {selectedEvent && (
          <div className="space-y-3">

            <div className="flex items-start gap-3 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
                <Activity size={17} />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900">
                  {readableAction(selectedEvent)}
                </h3>

                <p className="mt-0.5 text-xs text-slate-500">
                  {formatDate(selectedEvent.created_at)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <ShieldCheck size={14} className="text-indigo-600" />
                General information
              </h3>

              <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-2">

                <DetailItem
                  label="Performed by"
                  value={
                    selectedEvent.actor_user_id == null
                      ? 'System'
                      : selectedEvent.actor_email
                  }
                />

                <DetailItem
                  label="Date and time"
                  value={formatDate(selectedEvent.created_at)}
                />

                <DetailItem
                  label="User role"
                  value={actorRoleLabel(selectedEvent)}
                />

                <DetailItem
                  label="Related item"
                  value={
                    selectedEvent.brand_name ||
                    selectedEvent.subject_email ||
                    (selectedEvent.post_id != null
                      ? `Post #${selectedEvent.post_id}`
                      : '—')
                  }
                />

                <DetailItem
                  label="Client IP address"
                  value={
                    typeof selectedEvent.ip_address === 'string' && selectedEvent.ip_address.trim()
                      ? selectedEvent.ip_address.trim()
                      : 'Unavailable'
                  }
                />

              </div>
            </div>

            <EventDetails event={selectedEvent} />

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedEvent(null)}
              >
                Close
              </Button>
            </div>

          </div>
        )}
      </Modal>

    </div>
  );
}

/* Summary Card */

function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
  iconStyle,
}) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">

      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-slate-500">
            {label}
          </p>

          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            {value}
          </h2>
        </div>

        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${iconStyle}`}>
          <Icon size={18} />
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1.5 border-t border-slate-100 pt-2">
        <ArrowUpRight size={12} className="text-slate-400" />

        <p className="text-[10px] text-slate-400">
          {description}
        </p>
      </div>

    </div>
  );
}

/* Activity Details */

function EventDetails({ event }) {
  const details = event.details ?? {};

  const visibleDetails = Object.entries(details).filter(
    ([key]) =>
      ![
        'id',
        'user_id',
        'actor_user_id',
        'brand_id',
        'post_id',
      ].includes(key.toLowerCase())
  );

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">

      <h3 className="mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
        <FileText size={14} className="text-indigo-600" />
        Activity information
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

        {event.subject_email && (
          <DetailItem
            label="Related user"
            value={event.subject_email}
          />
        )}

        {event.brand_name && (
          <DetailItem
            label="Brand"
            value={event.brand_name}
          />
        )}

        {event.actor_role && (
          <DetailItem
            label="Actor role"
            value={titleCase(event.actor_role)}
          />
        )}

        {visibleDetails.map(([key, value]) => (
          <DetailItem
            key={key}
            label={titleCase(key)}
            value={
              value == null
                ? '—'
                : typeof value === 'object'
                  ? JSON.stringify(value)
                  : typeof value === 'boolean'
                    ? value ? 'Yes' : 'No'
                    : String(value)
            }
          />
        ))}

      </div>

      {visibleDetails.length === 0 &&
        !event.subject_email &&
        !event.brand_name && (
          <p className="text-xs text-slate-500">
            No additional information available.
          </p>
        )}

    </div>
  );
}

/* Reusable Detail Item */

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-0.5 whitespace-normal break-all text-xs font-semibold leading-4 text-slate-800">
        {show(value)}
      </p>
    </div>
  );
}
