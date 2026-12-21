import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Eye, FileText, Mail, MapPin, ShieldCheck, Trash2, Users, UserRound, ClipboardCheck } from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { AllUsersTable } from '../components/AllUsersTable.jsx';
import { AllPostsTable } from '../components/AllPostsTable.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useDeleteManagedUserMutation, useGetOrganizationDetailQuery, useListOrganizationsQuery, useUpdateAdminSelfApprovalMutation, useUpdateManagedUserRoleMutation, useUpdateManagedUserStatusMutation } from '../api.js';
import { AdminPostApprovals } from '../components/AdminPostApprovals.jsx';
import { ManagedUsersModal } from '../components/OrganizationsTable.jsx';
import { ProfileAvatar } from '../../../components/ui/Avatar/ProfileAvatar.jsx';

const tabs = [
  { value: 'organizations', label: 'Admin', description: 'View admin accounts', icon: Building2 },
  { value: 'users', label: 'All Users', description: 'Browse platform users', icon: Users },
  { value: 'posts', label: 'All Posts', description: 'Review platform posts', icon: FileText },
  { value: 'approvals', label: 'Admin Post Approvals', description: 'Review admin-created posts', icon: ClipboardCheck },
];

export function SuperAdminManagementWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = tabs.some((tab) => tab.value === requestedTab) ? requestedTab : 'organizations';
  const organizationsQuery = useListOrganizationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  const changeTab = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'organizations') next.delete('tab');
    else next.set('tab', value);
    setSearchParams(next);
  };

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <PageHeader
        eyebrow="SUPER ADMIN"
        title="Management Workspace"
        subtitle="Manage admins, review users, and monitor posts across your platform."
      />

      <section aria-label="Management sections" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tabs.map(({ value, label, description, icon: Icon }) => {
          const active = activeTab === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => changeTab(value)}
              aria-pressed={active}
              className={`flex items-center gap-3 rounded-xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${active ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-indigo-200'}`}
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${active ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-500'}`}>
                <Icon size={19} />
              </span>
              <span className="min-w-0">
                <span className={`block text-sm font-semibold ${active ? 'text-indigo-700' : 'text-slate-800'}`}>{label}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{description}</span>
              </span>
            </button>
          );
        })}
      </section>

      <Card>
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-100 bg-white">
          {activeTab === 'organizations' && <AdminDetailsList query={organizationsQuery} />}
          {activeTab === 'users' && <AllUsersTable />}
          {activeTab === 'posts' && <AllPostsTable />}
          {activeTab === 'approvals' && <AdminPostApprovals />}
        </div>
      </Card>

    </main>
  );
}

function organizationRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.organizations)) return data.organizations;
  if (Array.isArray(data?.data?.organizations)) return data.data.organizations;
  return [];
}

function AdminDetailsList({ query }) {
  if (query.isLoading) return <Skeleton rows={4} />;
  if (query.isError) {
    return <Alert tone="danger" title="Could not load admin details">
      {query.error?.data?.detail || query.error?.error || 'Please try again.'}
    </Alert>;
  }

  const organizations = organizationRecords(query.data);
  if (!organizations.length) {
    return <p className="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">No admins found.</p>;
  }

  return (
    <section aria-label="Admin details" className="grid grid-cols-1 gap-2">
      {organizations.map((organization, index) => (
        <AdminDetailCard key={organization.admin_id ?? organization.admin?.id ?? organization.id ?? index} organization={organization} />
      ))}
    </section>
  );
}

function AdminDetailCard({ organization }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [confirmDowngrade, setConfirmDowngrade] = useState(false);
  const [confirmStatusChange, setConfirmStatusChange] = useState(false);
  const [roleError, setRoleError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [approvalPermissionError, setApprovalPermissionError] = useState('');
  const [approvalPermissionNotice, setApprovalPermissionNotice] = useState('');
  const [approvalPermissionOverride, setApprovalPermissionOverride] = useState(null);
  const [usersOpen, setUsersOpen] = useState(false);
  const [postsOpen, setPostsOpen] = useState(false);
  const [deleteAdmin, { isLoading: isDeleting }] = useDeleteManagedUserMutation();
  const [updateRole, { isLoading: isDowngrading }] = useUpdateManagedUserRoleMutation();
  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateManagedUserStatusMutation();
  const [updateSelfApproval, { isLoading: isUpdatingApproval }] = useUpdateAdminSelfApprovalMutation();
  const adminId = organization.admin_id ?? organization.admin?.id ?? organization.id;
  const detailQuery = useGetOrganizationDetailQuery(adminId, { skip: adminId == null });
  const response = detailQuery.data?.data ?? detailQuery.data ?? {};
  const detail = response.organization || response.organization_detail || response.data?.organization || response.data || response;
  const name = detail.admin?.name || organization.admin?.name || detail.personal_name || organization.personal_name || organization.org_name || organization.name || 'Admin account';
  const orgName = detail.org_name || detail.organization_name || detail.organization?.org_name || organization.org_name || organization.organization_name || 'Organization';
  const email = detail.admin_email || detail.admin?.email || detail.email || organization.admin_email || organization.admin?.email || organization.email;
  const profileImage = detail.profile_image || detail.admin?.profile_image || organization.profile_image || organization.admin?.profile_image;
  const address = detail.address || detail.org_address || detail.organization_address || detail.organization?.address || detail.admin?.address || organization.address;
  const userCount = detail.user_count ?? detail.total_users ?? detail.users_count ?? detail.metrics?.users ?? organization.user_count ?? organization.total_users;
  const postCount = detail.post_count ?? detail.total_posts ?? detail.posts_count ?? detail.metrics?.posts ?? organization.post_count ?? organization.total_posts;
  const isAdminActive = (detail.is_active ?? detail.admin?.is_active ?? organization.is_active ?? organization.admin?.is_active) !== false
    && (detail.is_active ?? detail.admin?.is_active ?? organization.is_active ?? organization.admin?.is_active) !== 0;
  const canSelfApprovePosts = approvalPermissionOverride ?? Boolean(detail.can_self_approve_posts ?? detail.admin?.can_self_approve_posts ?? organization.can_self_approve_posts ?? organization.admin?.can_self_approve_posts);

  const handleToggleSelfApproval = async () => {
    if (adminId == null || isUpdatingApproval) return;
    const nextValue = !canSelfApprovePosts;
    setApprovalPermissionError('');
    setApprovalPermissionNotice('');
    try {
      await updateSelfApproval({ adminId, can_self_approve_posts: nextValue }).unwrap();
      setApprovalPermissionOverride(nextValue);
      setApprovalPermissionNotice(`Self-approval ${nextValue ? 'enabled' : 'disabled'} successfully.`);
    } catch (error) {
      setApprovalPermissionError(error?.data?.detail || error?.error || 'Could not update this admin’s self-approval permission. Please try again.');
    }
  };

  const handleToggleAdminStatus = async () => {
    if (adminId == null || isUpdatingStatus) return;
    setStatusError('');
    setStatusNotice('');
    try {
      await updateStatus({ id: adminId, isActive: !isAdminActive }).unwrap();
      setConfirmStatusChange(false);
      setStatusNotice(`Admin ${isAdminActive ? 'deactivated' : 'activated'} successfully.`);
    } catch (error) {
      setStatusError(error?.data?.detail || error?.error || `Could not ${isAdminActive ? 'deactivate' : 'activate'} this admin. Please try again.`);
      setConfirmStatusChange(false);
    }
  };

  const handleDeleteAdmin = async () => {
    if (adminId == null || isDeleting) return;
    setDeleteError('');
    try {
      await deleteAdmin(adminId).unwrap();
      setDetailsOpen(false);
    } catch (error) {
      setDeleteError(error?.data?.detail || error?.error || 'Could not delete this admin. Please try again.');
    }
  };

  const handleDowngradeAdmin = async () => {
    if (adminId == null || isDowngrading) return;
    setRoleError('');
    try {
      await updateRole({ id: adminId, role: 'USER' }).unwrap();
      setDetailsOpen(false);
    } catch (error) {
      setRoleError(error?.data?.detail || error?.error || 'Could not change this account to a User. Please try again.');
    }
  };

  return (
    <article className="grid items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-200 hover:shadow-md lg:grid-cols-[minmax(210px,1.1fr)_minmax(0,3fr)_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <AdminAvatar image={profileImage} name={name} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold text-slate-900">{name}</h2>
          <p className="mt-0.5 truncate text-xs text-slate-500">{orgName}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700"><ShieldCheck size={12} />Admin</span>
      </div>

      <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <AdminInfo icon={Mail} label="Email" value={email} />
        <AdminInfo icon={MapPin} label="Address" value={address} />
        <AdminInfo icon={Users} label="Managed users" value={userCount} onView={() => setUsersOpen(true)} />
        <AdminInfo icon={FileText} label="Posts" value={postCount} onView={() => setPostsOpen(true)} />
        <AdminInfo icon={ShieldCheck} label="Post approval" value={canSelfApprovePosts ? 'Self-approval allowed' : 'Superadmin review required'} />
      </div>
      <div className="flex justify-end lg:pl-1">
        <Button variant="outline" size="sm" onClick={() => setDetailsOpen(true)}>
          <Eye size={14} />
          View details
        </Button>
      </div>
      {detailQuery.isError && <p className="text-xs text-amber-700 lg:col-span-3">Showing the admin information available in the list.</p>}

      {detailsOpen && <Modal
        open
        onClose={() => setDetailsOpen(false)}
        title="Admin details"
        panelClassName="max-w-xl"
        footer={<div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button variant={isAdminActive ? 'danger' : 'primary'} size="sm" onClick={() => { setStatusError(''); setStatusNotice(''); setConfirmStatusChange(true); }} disabled={isDeleting || isDowngrading || isUpdatingStatus}>
              {isAdminActive ? 'Deactivate admin' : 'Activate admin'}
            </Button>
            <Button variant="subtle" size="sm" onClick={() => { setRoleError(''); setConfirmDowngrade(true); }} disabled={isDeleting || isDowngrading || isUpdatingStatus}>
              <UserRound size={14} /> Make user
            </Button>
            <Button variant="danger" size="sm" onClick={() => { setDeleteError(''); setConfirmDelete(true); }} disabled={isDeleting || isDowngrading || isUpdatingStatus}>
              <Trash2 size={14} /> Delete admin
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={() => setDetailsOpen(false)} disabled={isDeleting || isDowngrading || isUpdatingStatus}>Close</Button>
        </div>}
      >
        <div className="space-y-3">
          {deleteError && <Alert tone="danger" title="Could not delete admin">{deleteError}</Alert>}
          {roleError && <Alert tone="danger" title="Could not change role">{roleError}</Alert>}
          {statusError && <Alert tone="danger" title="Could not update admin status">{statusError}</Alert>}
          {statusNotice && <Alert tone="success" title="Admin status updated">{statusNotice}</Alert>}
          {approvalPermissionError && <Alert tone="danger" title="Could not update approval permission">{approvalPermissionError}</Alert>}
          {approvalPermissionNotice && <Alert tone="success" title="Approval permission updated">{approvalPermissionNotice}</Alert>}
          {confirmStatusChange && <Alert tone={isAdminActive ? 'warning' : 'info'} title={`${isAdminActive ? 'Deactivate' : 'Activate'} this admin?`}>
            <p>{isAdminActive ? 'The admin will no longer be able to sign in until the account is activated again.' : 'The admin will be able to sign in again.'}</p>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmStatusChange(false)} disabled={isUpdatingStatus}>Cancel</Button>
              <Button variant={isAdminActive ? 'danger' : 'primary'} size="sm" onClick={handleToggleAdminStatus} loading={isUpdatingStatus} disabled={isUpdatingStatus}>{isAdminActive ? 'Deactivate admin' : 'Activate admin'}</Button>
            </div>
          </Alert>}
          {confirmDowngrade && <Alert tone="info" title="Change this admin to a User?">
            <p>This removes Admin permissions from the account. The account will have User access.</p>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmDowngrade(false)} disabled={isDowngrading}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleDowngradeAdmin} loading={isDowngrading} disabled={isDowngrading}>Confirm change</Button>
            </div>
          </Alert>}
          {confirmDelete && <Alert tone="danger" title="Delete this admin?">
            <p>This removes the admin account and its organization access. This action cannot be undone.</p>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)} disabled={isDeleting}>Cancel</Button>
              <Button variant="danger" size="sm" onClick={handleDeleteAdmin} loading={isDeleting} disabled={isDeleting}>Confirm delete</Button>
            </div>
          </Alert>}
          <div className="flex items-center gap-3 rounded-xl bg-indigo-50/70 p-3">
            <AdminAvatar image={profileImage} name={name} rounded="rounded-lg" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">{name}</h3>
              <p className="truncate text-xs text-slate-500">{orgName}</p>
            </div>
          </div>
          {detailQuery.isLoading ? <Skeleton rows={2} /> : detailQuery.isError ? <Alert tone="danger" title="Could not load the latest details">Showing the admin information available in the list.</Alert> : null}
          <dl className="grid gap-2 sm:grid-cols-2">
            <AdminInfo icon={Mail} label="Email" value={email} />
            <AdminInfo icon={MapPin} label="Address" value={address} />
            <AdminInfo icon={Users} label="Managed users" value={userCount} />
            <AdminInfo icon={FileText} label="Posts" value={postCount} />
            <AdminInfo icon={ShieldCheck} label="Admin ID" value={adminId} />
          </dl>
          <div className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-800">Admin post approval permission</p>
              <p className="mt-0.5 text-xs text-slate-600">{canSelfApprovePosts ? 'This admin can approve their own posts.' : 'Posts from this admin require superadmin approval.'}</p>
            </div>
            <Button variant={canSelfApprovePosts ? 'outline' : 'primary'} size="sm" onClick={handleToggleSelfApproval} loading={isUpdatingApproval} disabled={isUpdatingApproval}>
              {canSelfApprovePosts ? 'Require superadmin review' : 'Allow self-approval'}
            </Button>
          </div>
        </div>
      </Modal>}
      {usersOpen && <ManagedUsersModal organization={organization} onClose={() => setUsersOpen(false)} />}
      {postsOpen && <Modal
        open
        onClose={() => setPostsOpen(false)}
        title={`Posts for ${name}`}
        panelClassName="max-w-6xl"
        contentClassName="px-3 py-3 sm:px-5"
        footer={<Button variant="outline" size="sm" onClick={() => setPostsOpen(false)}>Close</Button>}
      >
        <AllPostsTable adminId={adminId} adminEmail={email} />
      </Modal>}
    </article>
  );
}

function AdminAvatar({ image, name, rounded = 'rounded-xl' }) {
  return (
    <span className={`grid h-10 w-10 shrink-0 place-items-center overflow-hidden ${rounded} bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100`}>
      {image ? (
        <ProfileAvatar
          user={{ profile_image: image, name }}
          alt={`${name} profile picture`}
          zoomOnClick
        />
      ) : (
        <Building2 size={19} />
      )}
    </span>
  );
}

function AdminInfo({ icon: Icon, label, value, onView }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
      <Icon size={14} className="mt-0.5 shrink-0 text-slate-400" />
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">{value ?? '—'}</p>
      </div>
      {onView && <button type="button" onClick={onView} aria-label="View managed users" title="View managed users" className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-white hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"><Eye size={15} /></button>}
    </div>
  );
}
