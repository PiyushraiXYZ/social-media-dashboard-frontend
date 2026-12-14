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
  Layers3,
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

const getOrganizationName = (organization) =>
  organization.org_name ||
  organization.organization_name ||
  organization.name ||
  'Unnamed organization';

const getOrganizationEmail = (organization) =>
  organization.admin_email ||
  organization.email ||
  organization.admin?.email ||
  'No email available';

const getUserCount = (organization) =>
  organization.user_count ??
  organization.total_users ??
  organization.users_count ??
  organization.metrics?.users ??
  organization.users?.length;

const getPostCount = (organization) =>
  organization.post_count ??
  organization.total_posts ??
  organization.posts_count ??
  organization.metrics?.posts ??
  organization.posts?.length;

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
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-6 w-48 animate-pulse rounded-lg bg-slate-100" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <Skeleton rows={5} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-white p-5">
        <Alert tone="danger" title="Unable to load organizations">
          {error?.data?.detail || error?.error || 'A network error occurred. Please try again.'}
        </Alert>
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={refetch}>
            <RefreshCw size={14} className="mr-2" />
            Try again
          </Button>
        </div>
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
    ? Object.values(socialTotals).reduce(
        (sum, value) => sum + (Number(value) || 0),
        0,
      )
    : null;

  const columns = [
    {
      key: 'org',
      title: 'ORGANIZATION',
      render: (organization) => (
        <div className="flex min-w-[230px] items-center gap-3 py-1">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <Building2 size={19} strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="max-w-[240px] truncate text-sm font-semibold text-slate-800">
              {getOrganizationName(organization)}
            </p>
            <p className="mt-1 flex max-w-[240px] items-center gap-1.5 truncate text-xs text-slate-500">
              <Mail size={12} className="shrink-0 text-slate-400" />
              <span className="truncate">{getOrganizationEmail(organization)}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'users',
      title: 'USERS',
      render: (organization) => (
        <MetricValue
          icon={Users}
          value={getUserCount(organization)}
          tone="blue"
        />
      ),
    },
    {
      key: 'posts',
      title: 'POSTS',
      render: (organization) => (
        <MetricValue
          icon={FileText}
          value={getPostCount(organization)}
          tone="emerald"
        />
      ),
    },
    {
      key: 'social',
      title: 'CONNECTED CHANNELS',
      render: (organization) => {
        const accounts = organization.social_accounts || {};
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <SocialCount icon={Facebook} value={accounts.facebook} color="blue" label="Facebook" />
            <SocialCount icon={Instagram} value={accounts.instagram} color="pink" label="Instagram" />
            <SocialCount icon={Linkedin} value={accounts.linkedin} color="sky" label="LinkedIn" />
          </div>
        );
      },
    },
    {
      key: 'action',
      title: '',
      render: (organization) => {
        const adminId =
          organization.admin_id ?? organization.admin?.id ?? organization.id;
        return (
          <button
            type="button"
            disabled={adminId == null}
            onClick={() => setSelectedOrganization(organization)}
            aria-label={`View ${getOrganizationName(organization)}`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Eye size={14} />
            View details
            <ArrowUpRight size={13} />
          </button>
        );
      },
    },
  ];

  return (
    <section className="org-management space-y-5">
      {/* Page introduction */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">
            <Layers3 size={14} />
            Workspace overview
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Organizations
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Monitor registered organizations, their teams, content activity and connected social channels.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={refetch}
          loading={isFetching}
          disabled={isFetching}
        >
          <RefreshCw
            size={14}
            className={`mr-2 ${isFetching ? 'animate-spin' : ''}`}
          />
          {isFetching ? 'Refreshing' : 'Refresh data'}
        </Button>
      </div>

      {/* Overview metrics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <OverviewCard
          icon={Building2}
          label="Total organizations"
          value={totalOrganizations}
          helper="Registered workspaces"
          tone="indigo"
        />
        <OverviewCard
          icon={Globe2}
          label="Connected social accounts"
          value={socialAccountTotal ?? '—'}
          helper="Across all organizations"
          tone="emerald"
        />
        <OverviewCard
          icon={Activity}
          label="Data synchronization"
          value={isFetching ? 'Updating' : 'Up to date'}
          helper={isFetching ? 'Fetching latest information' : 'Last available data loaded'}
          tone={isFetching ? 'amber' : 'blue'}
          indicator={!isFetching}
        />
      </div>

      {/* Social channel summary */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Social channel overview</h3>
            <p className="mt-0.5 text-xs text-slate-500">Connected accounts by platform</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SocialSummary icon={Facebook} label="Facebook" value={socialTotals?.facebook} color="blue" />
          <SocialSummary icon={Instagram} label="Instagram" value={socialTotals?.instagram} color="pink" />
          <SocialSummary icon={Linkedin} label="LinkedIn" value={socialTotals?.linkedin} color="sky" />
        </div>
      </div>

      {/* Organization list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">All organizations</h3>
            <p className="mt-1 text-xs text-slate-500">
              A complete list of organizations registered on the platform.
            </p>
          </div>
          <Badge tone="info">{orgs.length} records</Badge>
        </div>

        {orgs.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Building2 size={21} />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">No organizations found</h4>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Organizations will appear here once they have been registered.
            </p>
          </div>
        ) : (
          <div className="org-table-content min-w-0 overflow-x-auto">
            <Table columns={columns} rows={orgs} empty="No organizations yet." />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{orgs.length}</span> organizations
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-500" aria-live="polite">
            <span className={`h-1.5 w-1.5 rounded-full ${isFetching ? 'animate-pulse bg-amber-500' : 'bg-emerald-500'}`} />
            {isFetching ? 'Sync in progress' : 'Automatically syncs every 30 seconds'}
          </p>
        </div>
      </div>

      {selectedOrganization && (
        <OrgDetailModal
          organization={selectedOrganization}
          adminId={
            selectedOrganization.admin_id ??
            selectedOrganization.admin?.id ??
            selectedOrganization.id
          }
          onClose={() => setSelectedOrganization(null)}
        />
      )}

      <style>{`
        .org-management {
          animation: orgManagementEnter 260ms ease-out both;
        }

        .org-table-content thead th {
          background: #f8fafc;
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .08em;
          white-space: nowrap;
        }

        .org-table-content tbody tr {
          transition: background-color 160ms ease;
        }

        .org-table-content tbody tr:hover {
          background: #f8faff;
        }

        @keyframes orgManagementEnter {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .org-management,
          .org-management * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </section>
  );
}

function OverviewCard({ icon: Icon, label, value, helper, tone, indicator }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
          <Icon size={18} strokeWidth={1.8} />
        </div>
        {indicator && (
          <span className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        )}
      </div>
      <p className="mt-4 text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{helper}</p>
    </div>
  );
}

function MetricValue({ icon: Icon, value, tone }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <div className="inline-flex items-center gap-2">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon size={15} />
      </span>
      <span className="text-sm font-semibold tabular-nums text-slate-700">
        {value ?? '—'}
      </span>
    </div>
  );
}

function SocialCount({ icon: Icon, value, color, label }) {
  const colors = {
    blue: 'border-blue-100 bg-blue-50 text-blue-700',
    pink: 'border-pink-100 bg-pink-50 text-pink-700',
    sky: 'border-sky-100 bg-sky-50 text-sky-700',
  };

  return (
    <span
      title={`${label}: ${value ?? '—'}`}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${colors[color]}`}
    >
      <Icon size={12} />
      <span>{value ?? '—'}</span>
    </span>
  );
}

function SocialSummary({ icon: Icon, label, value, color }) {
  const styles = {
    blue: {
      icon: 'bg-blue-50 text-blue-600',
      border: 'hover:border-blue-200',
    },
    pink: {
      icon: 'bg-pink-50 text-pink-600',
      border: 'hover:border-pink-200',
    },
    sky: {
      icon: 'bg-sky-50 text-sky-600',
      border: 'hover:border-sky-200',
    },
  };

  const style = styles[color];

  return (
    <div className={`flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition ${style.border} hover:shadow-md`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${style.icon}`}>
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{value ?? '—'}</p>
        </div>
      </div>
      <ArrowUpRight size={16} className="text-slate-300" />
    </div>
  );
}

function unwrapOrganization(response) {
  const body = response?.data ?? response;
  const organization =
    body?.organization ||
    body?.organization_detail ||
    body?.data?.organization ||
    body?.data ||
    body ||
    {};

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

  const organizationName =
    detail.org_name ||
    detail.organization_name ||
    detail.name ||
    detail.organization?.org_name ||
    detail.organization?.name ||
    getOrganizationName(listedOrganization);

  const adminEmail =
    detail.admin_email ||
    detail.email ||
    detail.admin?.email ||
    listedOrganization.admin_email ||
    listedOrganization.email ||
    listedOrganization.admin?.email;

  const address =
    detail.address ||
    detail.org_address ||
    detail.organization_address ||
    detail.organization?.address ||
    detail.admin?.address ||
    listedOrganization.address ||
    listedOrganization.org_address ||
    listedOrganization.organization_address;

  const userCount =
    getUserCount(detail) ??
    detail.stats?.user_count ??
    detail.stats?.users ??
    getUserCount(listedOrganization);

  const postCount =
    getPostCount(detail) ??
    detail.stats?.post_count ??
    detail.stats?.posts ??
    getPostCount(listedOrganization);

  return (
    <Modal
      open
      onClose={onClose}
      title="Organization details"
      panelClassName="max-w-3xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-5">
        {isLoading && (
          <div className="space-y-3">
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            <Skeleton rows={2} />
          </div>
        )}

        {isError && (
          <Alert tone="danger" title="Could not load the latest details">
            {error?.data?.detail || error?.error || 'Showing the organization information available in the list.'}
          </Alert>
        )}

        <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-4 sm:p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100">
            <Building2 size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-slate-900">
              {organizationName}
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-indigo-700">
              <ShieldCheck size={13} />
              Organization administrator
            </p>
          </div>
          <span className="hidden rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 sm:inline-flex">
            Organization
          </span>
        </div>

        <div>
          <SectionHeading title="Contact information" subtitle="Administrator and organization details" />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <DetailItem icon={Mail} label="Admin email" value={adminEmail} />
            <DetailItem icon={MapPin} label="Address" value={address} />
          </div>
        </div>

        <div>
          <SectionHeading title="Organization activity" subtitle="Current usage overview" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <DetailMetric icon={Users} label="Total users" value={userCount} color="blue" />
            <DetailMetric icon={FileText} label="Total posts" value={postCount} color="emerald" />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function SectionHeading({ title, subtitle }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="mb-2 flex items-center gap-2 text-slate-400">
        <Icon size={14} />
        <span className="text-[10px] font-bold uppercase tracking-[0.1em]">{label}</span>
      </div>
      <p className="break-words text-sm font-semibold text-slate-800">{value || '—'}</p>
    </div>
  );
}

function DetailMetric({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${colors[color]}`}>
        <Icon size={17} />
      </div>
      <p className="text-2xl font-bold tabular-nums tracking-tight text-slate-900">
        {value ?? '—'}
      </p>
      <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}
