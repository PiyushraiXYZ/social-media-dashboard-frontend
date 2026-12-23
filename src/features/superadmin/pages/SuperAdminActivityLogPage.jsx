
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
  FileText,
  Activity,
} from 'lucide-react';

import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { useListActivityQuery, useListOrganizationsQuery, useListAllUsersQuery } from '../api.js';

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
  'post.publish_requested': 'Requested post publishing',
  'post.approved': 'Approved a post',
  'post.rejected': 'Rejected a post',
  'post.published': 'Published a post',
  'user.created': 'Created a user',
  'user.updated': 'Updated a user',
  'user.deleted': 'Deleted a user',
  'user.activated': 'Activated a user',
  'user.deactivated': 'Deactivated a user',
  'user.role_updated': 'Updated user role',
  'brand.created': 'Created a brand',
  'brand.updated': 'Updated a brand',
};

const subjectRole = (event) => {
  const details = event?.details ?? {};
  return String(event?.subject_role ?? event?.target_role ?? details.subject_role ?? details.target_role ?? details.role ?? details.user_role ?? '').toLowerCase();
};

const eventType = (event) => subjectRole(event).includes('admin') ? 'Admin' : titleCase(String(event?.action || '').split('.')[0]) || 'General';

const actorRoleLabel = (event) => titleCase(event?.actor_role) || 'System';

const readableAction = (eventOrAction) => {
  const event = typeof eventOrAction === 'object' && eventOrAction !== null ? eventOrAction : null;
  const action = event ? event.action : eventOrAction;
  const target = eventType(event);
  const value = String(action || '').toLowerCase();
  if (target === 'Admin' && value.startsWith('user.')) {
    const verb = value.slice('user.'.length).split(/[._-]/)[0];
    const labels = { created: 'Created an admin', deleted: 'Deleted an admin', updated: 'Updated an admin', activated: 'Activated an admin', deactivated: 'Deactivated an admin' };
    if (labels[verb]) return labels[verb];
  }
  return actionLabels[action] || titleCase(action) || 'Activity recorded';
};

const actionStyle = (action) => {
  const value = String(action || '').toLowerCase();

  if (value.includes('approved') || value.includes('published') || value.includes('created')) {
    return 'bg-emerald-50 text-emerald-700';
  }

  if (value.includes('rejected') || value.includes('deleted') || value.includes('deactivated')) {
    return 'bg-red-50 text-red-700';
  }

  if (value.includes('requested') || value.includes('updated')) {
    return 'bg-amber-50 text-amber-700';
  }

  return 'bg-indigo-50 text-indigo-700';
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

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50';

const labelClass =
  'mb-1.5 block text-xs font-semibold text-slate-600';

export function SuperAdminActivityLogPage() {
  const [draft, setDraft] = useState(blankFilters);
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const organizationsQuery = useListOrganizationsQuery();
  const selectedAdminId = draft.selected_admin_id ? Number(draft.selected_admin_id) : undefined;
  const usersQuery = useListAllUsersQuery(
    { page: 1, limit: 100, role: 'USER', ...(selectedAdminId != null ? { adminId: selectedAdminId } : {}) },
    { refetchOnMountOrArgChange: true }
  );

  const params = useMemo(
    () => ({ page, limit: 50, ...filters }),
    [page, filters]
  );

  const query = useListActivityQuery(params);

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
  const userList = userData?.users ?? userData?.data?.users ?? (Array.isArray(userData) ? userData : []);
  const managedUsers = userList.filter((user) => {
    if (selectedAdminId == null) return true;
    const assignedAdmin = user.admin_id ?? user.admin?.id ?? user.managed_by?.id ?? user.organization_admin_id;
    return assignedAdmin == null || String(assignedAdmin) === String(selectedAdminId);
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
        actor_user_id: draft.selected_user_id || draft.selected_admin_id,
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

  return (
    <div className="space-y-6 pb-8">

      {/* Page Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-indigo-600">
            <Activity size={15} />
            PLATFORM MANAGEMENT
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Activity Log
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Keep track of important activities across your organizations.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw
            size={14}
            className={`mr-2 ${query.isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total activities
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                {query.isSuccess ? total.toLocaleString() : '—'}
              </h2>
            </div>

            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <ClipboardList size={21} />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Recorded platform events
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Current page</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                {query.isSuccess ? `${currentPage} / ${pages}` : '—'}
              </h2>
            </div>

            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Activity size={21} />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {query.isSuccess ? `${events.length} events shown · ${limit} per page` : 'Events shown in this view'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Filters applied</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">{Object.keys(filters).length || 'None'}</h2>
          <p className="mt-2 text-xs text-slate-400">Admin, user, and date filters</p>
        </div>
      </div>

      {/* Filters */}
      <Card title="Find activities" subtitle="Filter by admin, an affected user, or date range.">
        <form onSubmit={applyFilters}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            <label>
              <span className={labelClass}>Admin</span>

              <select
                className={inputClass}
                value={draft.selected_admin_id}
                onChange={(e) => {
                  setDraft((current) => ({ ...current, selected_admin_id: e.target.value, selected_user_id: '' }));
                }}
              >
                <option value="">All admins</option>

                {admins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name || admin.email || `Admin ${admin.id}`}
                    {admin.organization ? ` · ${admin.organization}` : ''}
                  </option>
                ))}
              </select>

              {organizationsQuery.isError && (
                <span className="mt-1 block text-xs text-amber-600">
                  Admin list unavailable.
                </span>
              )}
            </label>

            <label>
              <span className={labelClass}>User who performed the activity</span>
              <select
                className={inputClass}
                value={draft.selected_user_id}
                onChange={(e) => update('selected_user_id', e.target.value)}
              >
                <option value="">All users{draft.selected_admin_id ? ' for this admin' : ''}</option>
                {managedUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name || user.personal_name || user.full_name || user.email || `User ${user.id}`}
                    {(user.name || user.personal_name || user.full_name) && user.email ? ` · ${user.email}` : ''}
                  </option>
                ))}
              </select>
              {usersQuery.isLoading && <span className="mt-1 block text-xs text-slate-500">Loading users…</span>}
              {usersQuery.isError && <span className="mt-1 block text-xs text-amber-600">Could not load users (HTTP {errorStatus(usersQuery.error) ?? 'error'}).</span>}
            </label>

            <label>
              <span className={labelClass}>Start date</span>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <input
                  type="date"
                  className={`${inputClass} pl-9`}
                  value={draft.date_from}
                  onChange={(e) => update('date_from', e.target.value)}
                />
              </div>
            </label>

            <label>
              <span className={labelClass}>End date</span>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <input
                  type="date"
                  className={`${inputClass} pl-9`}
                  value={draft.date_to}
                  min={draft.date_from || undefined}
                  onChange={(e) => update('date_to', e.target.value)}
                />
              </div>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm">
              <Search size={14} className="mr-2" />
              Apply filters
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
            >
              <X size={14} className="mr-2" />
              Clear filters
            </Button>
          </div>
        </form>
      </Card>

      {/* Activity History */}
      <Card
        title="Recent activities"
        subtitle="A simplified overview of actions performed on the platform."
      >

        {query.isLoading ? (
          <div className="py-16 text-center">
            <RefreshCw className="mx-auto animate-spin text-indigo-500" size={25} />
            <p className="mt-3 text-sm text-slate-500">
              Loading activities...
            </p>
          </div>
        ) : query.isError ? (
          <div className="rounded-xl border border-red-100 bg-red-50 p-5">
            <h3 className="font-semibold text-red-800">
              Unable to load activities
            </h3>

            <p className="mt-1 text-sm text-red-600">
              {errorStatus(query.error) === 403
                ? 'You do not have permission to view this activity.'
                : 'Please check your connection and try again.'}
            </p>

            {errorStatus(query.error) !== 403 && (
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => query.refetch()}
              >
                Try again
              </Button>
            )}
          </div>
        ) : events.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
              <ClipboardList size={23} className="text-slate-400" />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-800">
              No activities found
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your filters to see more results.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-3 py-3 text-xs font-semibold text-slate-500">
                      ACTIVITY
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-slate-500">
                      PERFORMED BY
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-slate-500">
                      DATE & TIME
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-slate-500">
                      RELATED TO
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-slate-500 text-right">
                      DETAILS
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      className="border-b border-slate-50 transition hover:bg-slate-50"
                    >
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                            <Activity size={15} />
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {readableAction(event)}
                            </p>

                            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${actionStyle(event.action)}`}>
                              {actorRoleLabel(event)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="rounded-full bg-indigo-50 p-2 text-indigo-600">
                            <UserRound size={14} />
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-44 truncate text-xs font-semibold text-slate-700">
                              {event.actor_user_id == null
                                ? 'System'
                                : show(event.actor_email)}
                            </p>

                            <p className="text-[11px] text-slate-400">
                              {show(event.actor_role)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                        {formatDate(event.created_at)}
                      </td>

                      <td className="px-3 py-3 text-xs text-slate-600">
                        {event.brand_name ||
                          event.subject_email ||
                          (event.post_id != null ? 'Post' : '—')}
                      </td>

                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className={`inline-block rounded-full px-2 py-1 text-[10px] font-semibold ${actionStyle(event.action)}`}>
                        {actorRoleLabel(event)}
                      </span>

                      <h3 className="mt-2 text-sm font-semibold text-slate-800">
                        {readableAction(event)}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedEvent(event)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                      aria-label="View activity details"
                    >
                      <FileText size={17} />
                    </button>
                  </div>

                  <div className="mt-3 space-y-2 text-xs text-slate-500">
                    <p className="flex items-center gap-2">
                      <UserRound size={14} />
                      {event.actor_user_id == null
                        ? 'System'
                        : show(event.actor_email)}
                    </p>

                    <p className="flex items-center gap-2">
                      <CalendarDays size={14} />
                      {formatDate(event.created_at)}
                    </p>
                  </div>

                </article>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {!query.isLoading && !query.isError && total > 0 && (
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing page <strong>{currentPage}</strong> of <strong>{pages}</strong>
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
              >
                <ChevronLeft size={15} className="mr-1" />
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
              >
                Next
                <ChevronRight size={15} className="ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>
      <Modal
        open={selectedEvent != null}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent ? readableAction(selectedEvent) : 'Activity details'}
        panelClassName="max-w-2xl"
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <DetailItem label="Performed by" value={selectedEvent.actor_user_id == null ? 'System' : selectedEvent.actor_email} />
              <DetailItem label="Date" value={formatDate(selectedEvent.created_at)} />
              <DetailItem label="Type" value={actorRoleLabel(selectedEvent)} />
              <DetailItem label="Related item" value={selectedEvent.brand_name || selectedEvent.subject_email || (selectedEvent.post_id != null ? `Post #${selectedEvent.post_id}` : '—')} />
            </div>
            <EventDetails event={selectedEvent} />
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelectedEvent(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function EventDetails({ event }) {
  const details = event.details ?? {};

  const visibleDetails = Object.entries(details).filter(
    ([key]) =>
      !['id', 'user_id', 'actor_user_id', 'brand_id', 'post_id'].includes(
        key.toLowerCase()
      )
  );

  return (
    <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-indigo-700">
        Activity information
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        {event.subject_email && (
          <DetailItem label="Related user" value={event.subject_email} />
        )}

        {event.brand_name && (
          <DetailItem label="Brand" value={event.brand_name} />
        )}

        {event.actor_role && (
          <DetailItem label="Role" value={titleCase(event.actor_role)} />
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

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words text-xs font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}
