
import { useState } from 'react';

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
} from 'lucide-react';

import {
  useListOrganizationsQuery,
  useGetOrganizationDetailQuery,
} from '../api.js';

import { Table } from '../../../components/ui/Table/Table.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';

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

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton rows={5} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4">
        <Alert tone="danger" title="Could not load organizations">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      </div>
    );
  }

  const orgs = Array.isArray(data)
    ? data
    : Array.isArray(data?.organizations)
      ? data.organizations
      : Array.isArray(data?.data?.organizations)
        ? data.data.organizations
        : [];

  const totalOrganizations =
    data?.total ??
    data?.count ??
    data?.data?.total ??
    data?.data?.count ??
    orgs.length;

  const socialTotals = data?.social_totals || data?.data?.social_totals;
  const socialAccountTotal = socialTotals
    ? Object.values(socialTotals).reduce((sum, value) => sum + (Number(value) || 0), 0)
    : null;
  const organizationUserCount = (organization) => organization.user_count ?? organization.total_users ?? organization.users_count ?? organization.metrics?.users ?? organization.users?.length;
  const organizationPostCount = (organization) => organization.post_count ?? organization.total_posts ?? organization.posts_count ?? organization.metrics?.posts ?? organization.posts?.length;

  const columns = [
    {
      key: 'org',
      title: 'ORGANIZATION',
      render: (r) => (
        <div className="group/org flex min-w-[210px] items-center gap-3 py-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 transition-all duration-300 group-hover/org:scale-110 group-hover/org:border-indigo-200 group-hover/org:shadow-md group-hover/org:shadow-indigo-100">
            <Building2 size={19} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 transition-colors duration-200 group-hover/org:text-indigo-700">
              <span className="truncate">
                {r.org_name || r.organization_name || r.name || 'Unnamed org'}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-1 text-xs text-slate-400">
              <Mail size={11} />
              <span className="max-w-[190px] truncate">
                {r.admin_email || r.email || r.admin?.email || 'No email'}
              </span>
            </div>
          </div>
        </div>
      ),
    },

    {
      key: 'users',
      title: 'USERS',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-all duration-200 hover:scale-110 hover:bg-blue-100">
            <Users size={15} />
          </div>
          <span className="font-semibold tabular-nums text-slate-700">
            {organizationUserCount(r) ?? '—'}
          </span>
        </div>
      ),
    },

    {
      key: 'posts',
      title: 'POSTS',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 transition-all duration-200 hover:scale-110 hover:bg-emerald-100">
            <FileText size={15} />
          </div>
          <span className="font-semibold tabular-nums text-slate-700">
            {organizationPostCount(r) ?? '—'}
          </span>
        </div>
      ),
    },

    {
      key: 'social',
      title: 'SOCIAL ACCOUNTS',
      render: (r) => {
        const sa = r.social_accounts || {};

        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <SocialCount
              icon={Facebook}
              value={sa.facebook}
              color="blue"
              label="Facebook"
            />

            <SocialCount
              icon={Instagram}
              value={sa.instagram}
              color="pink"
              label="Instagram"
            />

            <SocialCount
              icon={Linkedin}
              value={sa.linkedin}
              color="sky"
              label="LinkedIn"
            />
          </div>
        );
      },
    },

    {
      key: 'action',
      title: 'ACTION',
      render: (r) => (
        <button
          type="button"
          disabled={r.admin_id == null && r.admin?.id == null && r.id == null}
          onClick={() => setSelectedOrganization(r)}
          className="group/view inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-md active:translate-y-0"
        >
          <Eye
            size={14}
            className="transition-transform duration-200 group-hover/view:scale-110"
          />
          View
          <ArrowUpRight
            size={13}
            className="transition-transform duration-200 group-hover/view:translate-x-0.5 group-hover/view:-translate-y-0.5"
          />
        </button>
      ),
    },
  ];

  return (
    <div className="org-table space-y-4">

      {/* Summary Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-100 bg-gradient-to-r from-slate-50/90 to-white p-4 sm:flex-row sm:items-center">

        <div className="flex flex-wrap items-center gap-3 sm:gap-5">

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Building2 size={17} />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Organizations
              </p>
              <p className="text-sm font-bold tabular-nums text-slate-800">
                {totalOrganizations}
              </p>
            </div>
          </div>

          <div className="hidden h-8 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Globe2 size={17} />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Social Platforms
              </p>
              <p className="text-sm font-bold text-slate-800">
                {socialAccountTotal ?? '—'}
              </p>
            </div>
          </div>

          <div className="hidden h-8 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Activity size={17} />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Data Sync
              </p>
              <p className={`flex items-center gap-1.5 text-xs font-semibold ${isFetching ? 'text-indigo-600' : 'text-emerald-600'}`} aria-live="polite">
                <span className={`h-1.5 w-1.5 rounded-full ${isFetching ? 'animate-pulse bg-indigo-500' : 'bg-emerald-500'}`} />
                {isFetching ? 'Syncing' : 'Up to date'}
              </p>
            </div>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={refetch}
          loading={isFetching}
          disabled={isFetching}
        >
          <RefreshCw
            size={14}
            className={`mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
          />
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Social Platform Breakdown */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

        <SocialSummary
          icon={Facebook}
          label="Facebook"
          value={socialTotals?.facebook}
          color="blue"
        />

        <SocialSummary
          icon={Instagram}
          label="Instagram"
          value={socialTotals?.instagram}
          color="pink"
        />

        <SocialSummary
          icon={Linkedin}
          label="LinkedIn"
          value={socialTotals?.linkedin}
          color="sky"
        />

      </div>

      {/* Organizations Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              All Organizations
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Complete overview of registered organizations
            </p>
          </div>

          <Badge tone="info">
            {orgs.length} Records
          </Badge>
        </div>

        <div className="org-table-content min-w-0 overflow-x-auto">
          <Table
            columns={columns}
            rows={orgs}
            empty="No organizations yet."
          />
        </div>
      </div>

      {/* Detail Modal */}
      {selectedOrganization && (
        <OrgDetailModal
          organization={selectedOrganization}
          adminId={selectedOrganization.admin_id ?? selectedOrganization.admin?.id ?? selectedOrganization.id}
          onClose={() => setSelectedOrganization(null)}
        />
      )}

      <style>{`
        .org-table {
          animation: orgFadeIn 0.4s ease both;
        }

        .org-table-content {
          animation: orgTableIn 0.4s ease both;
        }

        .org-table-content tbody tr {
          transition:
            background-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .org-table-content tbody tr:hover {
          background-color: #f8faff;
          box-shadow: inset 3px 0 0 #6366f1;
        }

        .org-table-content button,
        .org-table-content a {
          transition: all 0.2s ease;
        }

        @keyframes orgFadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes orgTableIn {
          from {
            opacity: 0;
            transform: translateY(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .org-table,
          .org-table-content,
          .org-table-content * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────
   SOCIAL COUNT
───────────────────────────────────── */

function SocialCount({ icon: Icon, value, color, label }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100',
    pink: 'bg-pink-50 text-pink-600 border-pink-100 hover:bg-pink-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100',
  };

  return (
    <span
      title={label}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${colors[color]}`}
    >
      <Icon size={12} />
      {value ?? '—'}
    </span>
  );
}

/* ─────────────────────────────────────
   SOCIAL SUMMARY CARD
───────────────────────────────────── */

function SocialSummary({ icon: Icon, label, value, color }) {
  const styles = {
    blue: {
      icon: 'bg-blue-50 text-blue-600',
      hover: 'hover:border-blue-200 hover:shadow-blue-100/70',
    },
    pink: {
      icon: 'bg-pink-50 text-pink-600',
      hover: 'hover:border-pink-200 hover:shadow-pink-100/70',
    },
    sky: {
      icon: 'bg-sky-50 text-sky-600',
      hover: 'hover:border-sky-200 hover:shadow-sky-100/70',
    },
  };

  const style = styles[color];

  return (
    <div className={`group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${style.hover}`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-300 group-hover:rotate-[-6deg] group-hover:scale-110 ${style.icon}`}>
          <Icon size={19} />
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">
            {label}
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-800">
            {value ?? '—'}
          </p>
        </div>
      </div>

      <ArrowUpRight
        size={16}
        className="text-slate-300 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-indigo-500"
      />
    </div>
  );
}

/* ─────────────────────────────────────
   ORGANIZATION DETAIL MODAL
───────────────────────────────────── */

function unwrapOrganization(response) {
  const body = response?.data ?? response;
  const organization = body?.organization || body?.organization_detail || body?.data?.organization || body?.data || body || {};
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
  const organizationName = detail.org_name || detail.organization_name || detail.name || detail.organization?.org_name || detail.organization?.name
    || listedOrganization.org_name || listedOrganization.organization_name || listedOrganization.name;
  const adminEmail = detail.admin_email || detail.email || detail.admin?.email || listedOrganization.admin_email || listedOrganization.email || listedOrganization.admin?.email;
  const address = detail.address || detail.org_address || detail.organization_address || detail.organization?.address || detail.admin?.address
    || listedOrganization.address || listedOrganization.org_address || listedOrganization.organization_address;
  const userCount = detail.user_count ?? detail.total_users ?? detail.users_count ?? detail.metrics?.users ?? detail.stats?.user_count ?? detail.stats?.users ?? detail.users?.length
    ?? listedOrganization.user_count ?? listedOrganization.total_users ?? listedOrganization.users_count ?? listedOrganization.metrics?.users ?? listedOrganization.users?.length;
  const postCount = detail.post_count ?? detail.total_posts ?? detail.posts_count ?? detail.metrics?.posts ?? detail.stats?.post_count ?? detail.stats?.posts ?? detail.posts?.length
    ?? listedOrganization.post_count ?? listedOrganization.total_posts ?? listedOrganization.posts_count ?? listedOrganization.metrics?.posts ?? listedOrganization.posts?.length;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Organization detail · #${adminId}`}
      panelClassName="max-w-3xl"
      footer={
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      }
    >
      {isLoading && <div className="mb-3"><Skeleton rows={2} /></div>}

      {isError && (
        <Alert tone="danger" title="Could not load detail">
          {error?.data?.detail || error?.error || 'Showing the organization information available in the list.'}
        </Alert>
      )}

      {listedOrganization && (
        <div className="org-detail space-y-5">

          {/* Organization Identity */}
          <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
              <Building2 size={23} />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900">
                {organizationName || 'Organization name unavailable'}
              </h3>

              <div className="mt-1 flex items-center gap-1.5 text-xs text-indigo-600">
                <ShieldCheck size={13} />
                Organization Administrator
              </div>
            </div>
          </div>

          {/* Admin Details */}
          <div className="grid gap-3 sm:grid-cols-2">

            <DetailItem
              icon={Mail}
              label="Admin Email"
              value={adminEmail}
            />

            <DetailItem
              icon={MapPin}
              label="Address"
              value={address}
            />

          </div>

          {/* Metrics */}
          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              Organization Overview
            </h4>

            <div className="grid grid-cols-2 gap-3">

              <DetailMetric
                icon={Users}
                label="Total Users"
                value={userCount}
                color="blue"
              />

              <DetailMetric
                icon={FileText}
                label="Total Posts"
                value={postCount}
                color="emerald"
              />

            </div>
          </div>

        </div>
      )}

      <style>{`
        .org-detail {
          animation: orgDetailIn 0.3s ease both;
        }

        @keyframes orgDetailIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .org-detail {
            animation: none;
          }
        }
      `}</style>
    </Modal>
  );
}

/* ─────────────────────────────────────
   DETAIL ITEM
───────────────────────────────────── */

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="group rounded-xl border border-slate-200 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/40 hover:shadow-sm">
      <div className="mb-2 flex items-center gap-2 text-slate-400">
        <Icon size={14} />
        <span className="text-[10px] font-bold uppercase tracking-wider">
          {label}
        </span>
      </div>

      <p className="break-words text-sm font-semibold text-slate-800">
        {value || '—'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────
   DETAIL METRIC
───────────────────────────────────── */

function DetailMetric({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <div className="group rounded-xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md">
      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110 ${colors[color]}`}>
        <Icon size={17} />
      </div>

      <p className="text-2xl font-bold tabular-nums text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs font-medium text-slate-500">
        {label}
      </p>
    </div>
  );
}
