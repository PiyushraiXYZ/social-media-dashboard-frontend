import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Eye, Facebook, FileText, Instagram, Linkedin, Mail, MapPin, Plus, ShieldCheck, Trash2, Users, UserRound, ClipboardCheck } from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { AllUsersTable } from '../components/AllUsersTable.jsx';
import { AllPostsTable } from '../components/AllPostsTable.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useDeleteManagedUserMutation, useGetOrganizationDetailQuery, useGetManagedUserQuery, useListAllPostsQuery, useListOrganizationsQuery, useListSocialAccountsQuery, useListTemporaryAssignmentsQuery, useReassignManagedUserMutation, useUpdateAdminSelfApprovalMutation, useUpdateManagedUserStatusMutation, useGetUserAssignmentHistoryQuery, useListAllUsersQuery } from '../api.js';
import { AdminPostApprovals } from '../components/AdminPostApprovals.jsx';
import { ManagedUsersModal } from '../components/OrganizationsTable.jsx';
import { ProfileAvatar } from '../../../components/ui/Avatar/ProfileAvatar.jsx';
import { AdminDowngradeFlow } from '../components/AdminDowngradeFlow.jsx';
import { CreateAdminModal } from '../components/CreateAdminModal.jsx';
import { fmtLocal } from '../../../utils/date.js';
import { useListBrandsQuery } from '../../brands/api.js';

const tabs = [
  { value: 'organizations', label: 'Admin', description: 'View admin accounts', icon: Building2 },
  { value: 'users', label: 'All Users', description: 'Browse platform users', icon: Users },
  { value: 'posts', label: 'All Posts', description: 'Review platform posts', icon: FileText },
];

export function SuperAdminManagementWorkspacePage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = tabs.some((tab) => tab.value === requestedTab) ? requestedTab : 'organizations';
  const organizationsQuery = useListOrganizationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <PageHeader
        title="Management Workspace"
        actions={activeTab === 'organizations' && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={17} className="mr-2" />
            Create Admin
          </Button>
        )}
      />

      <Card>
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          {activeTab === 'organizations' && <AdminDetailsList query={organizationsQuery} />}
          {activeTab === 'users' && <AllUsersTable />}
          {activeTab === 'posts' && <AllPostsTable />}
        </div>
      </Card>

      <CreateAdminModal open={createOpen} onClose={() => setCreateOpen(false)} />

    </main>
  );
}

function organizationRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.organizations)) return data.organizations;
  if (Array.isArray(data?.data?.organizations)) return data.data.organizations;
  return [];
}

function postRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.posts)) return data.posts;
  if (Array.isArray(data?.data?.posts)) return data.data.posts;
  return [];
}

function postBelongsToAdmin(post, adminId, adminEmail) {
  const postAdminId = post.admin_id ?? post.admin?.id ?? post.owner_admin_id ??
    post.user?.admin_id ?? post.user?.admin?.id ?? post.managed_by?.id;
  const postAdminEmail = post.admin?.email ?? post.admin_email ?? post.user?.admin?.email ??
    post.user?.email ?? post.author_email ?? post.user_email;
  return (postAdminId != null && String(postAdminId) === String(adminId))
    || Boolean(adminEmail && postAdminEmail && String(postAdminEmail).trim().toLowerCase() === String(adminEmail).trim().toLowerCase());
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

export function TemporaryAssignments() {
  const query = useListTemporaryAssignmentsQuery();
  const orgs = useListOrganizationsQuery();
  const [reassign, mutation] = useReassignManagedUserMutation();
  const [destinations, setDestinations] = useState({});
  const [historyId, setHistoryId] = useState(null);
  const users = query.data?.users || query.data?.data?.users || [];
  const admins = organizationRecords(orgs.data).map((o) => ({ id: o.admin_id ?? o.admin?.id ?? o.id, name: o.admin?.name || o.personal_name || o.admin_email || o.email || `Admin ${o.id}`, org: o.org_name || '', active: (o.is_active ?? o.admin?.is_active) !== false } )).filter((a) => a.active);
  if (query.isLoading) return <Skeleton rows={4} />;
  if (query.isError) return <Alert tone="danger" title="Could not load temporary assignments">{query.error?.data?.detail || query.error?.error || 'Please try again.'}</Alert>;
  if (!users.length) return <p className="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">No users are awaiting permanent assignment.</p>;
  return <div className="divide-y divide-slate-100">{users.map((u) => <TemporaryUserRow key={u.id} user={u} admins={admins} destination={destinations[u.id] || ''} setDestination={(value) => setDestinations({ ...destinations, [u.id]: value })} onReassign={async () => { await reassign({ userId: u.id, newAdminId: Number(destinations[u.id]) }).unwrap(); query.refetch(); }} busy={mutation.isLoading} historyOpen={historyId === u.id} onToggleHistory={() => setHistoryId(historyId === u.id ? null : u.id)} />)}</div>;
}

function TemporaryUserRow({ user, admins, destination, setDestination, onReassign, busy, historyOpen, onToggleHistory }) {
  const [actionMessage, setActionMessage] = useState(null);
  const history = useGetUserAssignmentHistoryQuery(user.id, { skip: !historyOpen });
  const items = history.data?.history || history.data?.data?.history || [];
  return <article className="space-y-2 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-900">{user.name || user.personal_name || user.email || `User ${user.id}`}</p><p className="text-xs text-slate-500">{user.email} · User role · Temporarily assigned to Superadmin</p></div><Button variant="outline" size="sm" onClick={onToggleHistory}>{historyOpen ? 'Hide history' : 'Assignment history'}</Button></div><div className="flex flex-wrap gap-2"><label className="sr-only" htmlFor={`temp-admin-${user.id}`}>Choose Admin for {user.email}</label><select id={`temp-admin-${user.id}`} className="min-w-56 rounded-md border border-slate-300 bg-white p-2 text-sm" value={destination} onChange={(e) => { setDestination(e.target.value); setActionMessage(null); }}><option value="">Select active Admin</option>{admins.map((a) => <option key={a.id} value={a.id}>{a.name}{a.org ? ` · ${a.org}` : ''}</option>)}</select><Button size="sm" disabled={!destination || busy} loading={busy} onClick={async () => { setActionMessage(null); try { await onReassign(); setActionMessage({ ok: true, text: 'User assigned to the selected Admin.' }); } catch (error) { setActionMessage({ ok: false, text: error?.data?.detail || error?.error || 'Could not reassign this user.' }); } }}>Assign to Admin</Button></div>{actionMessage && <Alert tone={actionMessage.ok ? 'success' : 'danger'} title={actionMessage.ok ? 'Assignment updated' : 'Could not reassign user'}>{actionMessage.text}</Alert>}{historyOpen && <div className="rounded-lg bg-slate-50 p-3">{history.isLoading ? <p role="status" className="text-sm">Loading assignment history…</p> : history.isError ? <Alert tone="danger" title="Could not load history">{history.error?.data?.detail || 'Please try again.'}</Alert> : items.length ? <ul className="space-y-2">{items.map((h, i) => <li key={`${h.performed_at}-${i}`} className="text-xs text-slate-700">{h.previous_admin_id ?? 'Unassigned'} → {h.new_admin_id ?? 'Temporary Superadmin'} · {h.method} · actor {h.performed_by} · {h.performed_at ? fmtLocal(h.performed_at, 'dd MMM yyyy · h:mm a') : 'Time unavailable'}</li>)}</ul> : <p className="text-sm text-slate-500">No assignment history.</p>}</div>}</article>;
}

function AdminDetailCard({ organization }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [downgradeOpen, setDowngradeOpen] = useState(false);
  const [confirmStatusChange, setConfirmStatusChange] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [approvalPermissionError, setApprovalPermissionError] = useState('');
  const [approvalPermissionNotice, setApprovalPermissionNotice] = useState('');
  const [approvalPermissionOverride, setApprovalPermissionOverride] = useState(null);
  const [usersOpen, setUsersOpen] = useState(false);
  const [postsOpen, setPostsOpen] = useState(false);
  const [deleteAdmin, { isLoading: isDeleting }] = useDeleteManagedUserMutation();
  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateManagedUserStatusMutation();
  const [updateSelfApproval, { isLoading: isUpdatingApproval }] = useUpdateAdminSelfApprovalMutation();
  const adminId = organization.admin_id ?? organization.admin?.id ?? organization.id;
  const detailQuery = useGetOrganizationDetailQuery(adminId, { skip: adminId == null });
  const managedUsersQuery = useListAllUsersQuery({ page: 1, limit: 100, role: 'USER', adminId }, { skip: !detailsOpen || adminId == null });
  const adminUserQuery = useGetManagedUserQuery(adminId, { skip: !detailsOpen || adminId == null });
  const adminBrandsQuery = useListBrandsQuery(undefined, { skip: !detailsOpen, refetchOnMountOrArgChange: true });
  const allPostsQuery = useListAllPostsQuery(undefined, { refetchOnFocus: true, pollingInterval: 30_000 });
  const socialAccountsQuery = useListSocialAccountsQuery(
    { page: 1, limit: 100, status: 'connected' },
    { skip: !detailsOpen }
  );
  const response = detailQuery.data?.data ?? detailQuery.data ?? {};
  const detail = response.organization || response.organization_detail || response.data?.organization || response.data || response;
  const name = detail.admin?.name || organization.admin?.name || detail.personal_name || organization.personal_name || organization.org_name || organization.name || 'Admin account';
  const orgName = detail.org_name || detail.organization_name || detail.organization?.org_name || organization.org_name || organization.organization_name || 'Organization';
  const email = detail.admin_email || detail.admin?.email || detail.email || organization.admin_email || organization.admin?.email || organization.email;
  const profileImage = detail.profile_image || detail.admin?.profile_image || organization.profile_image || organization.admin?.profile_image;
  const address = detail.address || detail.org_address || detail.organization_address || detail.organization?.address || detail.admin?.address || organization.address;
  const userCount = detail.user_count ?? detail.total_users ?? detail.users_count ?? detail.metrics?.users ?? organization.user_count ?? organization.total_users;
  const summaryPostCount = detail.post_count ?? detail.total_posts ?? detail.posts_count ?? detail.metrics?.posts ?? organization.post_count ?? organization.total_posts;
  const ownedPostCount = postRecords(allPostsQuery.data).filter((post) => postBelongsToAdmin(post, adminId, email)).length;
  const postCount = Math.max(Number(summaryPostCount) || 0, ownedPostCount);
  const listedSocialAccounts = socialAccountsQuery.data?.social_accounts ?? socialAccountsQuery.data?.data?.social_accounts ?? [];
  const adminSocialAccounts = listedSocialAccounts.filter((account) => isAccountForAdmin(account, { adminId, email, name, organization }));
  const socialAccounts = adminSocialAccounts.length
    ? adminSocialAccounts
    : detail.social_accounts ?? detail.connected_accounts ?? organization.social_accounts ?? organization.connected_accounts ?? {};
  const isAdminActive = (detail.is_active ?? detail.admin?.is_active ?? organization.is_active ?? organization.admin?.is_active) !== false
    && (detail.is_active ?? detail.admin?.is_active ?? organization.is_active ?? organization.admin?.is_active) !== 0;
  const canSelfApprovePosts = approvalPermissionOverride ?? Boolean(detail.can_self_approve_posts ?? detail.admin?.can_self_approve_posts ?? organization.can_self_approve_posts ?? organization.admin?.can_self_approve_posts);
  const adminUserData = adminUserQuery.data?.user ?? adminUserQuery.data?.data?.user ?? adminUserQuery.data?.data ?? adminUserQuery.data ?? {};
  const allBrandData = adminBrandsQuery.data;
  const allBrands = allBrandData?.brands ?? allBrandData?.data?.brands ?? (Array.isArray(allBrandData) ? allBrandData : []);
  const adminBrands = allBrands.filter((brand) => {
    const ownerIds = [brand.admin_id, brand.owner_admin_id, brand.user_id, brand.owner_id, brand.user?.id, brand.admin?.id, brand.created_by, brand.created_by_user_id].filter((id) => id != null);
    const brandOrgId = brand.organization_id ?? brand.organization?.id ?? brand.org_id;
    const orgId = detail.organization_id ?? detail.org_id ?? organization.organization_id ?? organization.org_id;
    return ownerIds.some((id) => String(id) === String(adminId)) || (orgId != null && brandOrgId != null && String(orgId) === String(brandOrgId));
  });
  const profileBrandValues = [
    adminUserData.brands,
    adminUserData.brand,
    adminUserData.default_brand,
    adminUserData.default_brand_name,
    detail.admin?.brands,
    detail.admin?.brand,
    detail.admin?.default_brand,
    detail.brands,
    detail.brand,
    detail.default_brand,
    detail.organization?.brands,
    organization.admin?.brands,
    organization.admin?.brand,
    organization.admin?.default_brand,
    organization.brands,
  ].flatMap((value) => value == null ? [] : Array.isArray(value) ? value : [value]);
  const resolvedAdminBrands = [...new Map([...adminBrands, ...profileBrandValues]
    .map((brand) => {
      const name = typeof brand === 'string' ? brand : brand?.name ?? brand?.brand_name;
      const id = typeof brand === 'object' ? brand?.id : null;
      return name ? [String(id ?? name).toLowerCase(), brand] : null;
    }).filter(Boolean)).values()];
  const managedUsers = (managedUsersQuery.data?.users ?? managedUsersQuery.data?.data?.users ?? []).filter((user) => {
    const assignedAdminId = user.admin_id ?? user.admin?.id ?? user.managed_by?.id ?? user.organization_admin_id;
    return assignedAdminId != null && String(assignedAdminId) === String(adminId);
  });
  const userBrands = [...new Map(managedUsers.flatMap((user) => (Array.isArray(user.brands) ? user.brands : [user.default_brand, user.default_brand_name].filter(Boolean)).map((brand) => {
    const brandName = typeof brand === 'string' ? brand : brand?.name;
    const brandId = typeof brand === 'object' ? brand?.id : null;
    return brandName ? [String(brandId ?? brandName).toLowerCase(), { id: brandId, name: brandName }] : null;
  }).filter(Boolean))).values()];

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

  return (
    <article className="grid min-w-0 grid-cols-1 items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm transition hover:border-indigo-200 hover:shadow-md xl:grid-cols-[minmax(190px,1.05fr)_minmax(0,4fr)_40px]">
      <div className="flex min-w-0 items-center gap-2">
        <AdminAvatar image={profileImage} name={name} />
        <div className="min-w-0 flex-1">
          <h2 className="whitespace-normal break-words text-sm font-bold text-slate-900">{name}</h2>
          <p className="mt-0.5 truncate text-xs text-slate-500">{orgName}</p>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-indigo-600">Admin</p>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 items-center gap-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.8fr)_minmax(72px,0.65fr)_minmax(72px,0.65fr)_minmax(0,1.35fr)]">
        <AdminInfo icon={Mail} label="Email" value={email} />
        <AdminInfo icon={Users} label="Users" value={userCount} onView={() => setUsersOpen(true)} />
        <AdminInfo icon={FileText} label="Posts" value={postCount} onView={() => setPostsOpen(true)} />
        <AdminInfo icon={ShieldCheck} label="Post approval" value={canSelfApprovePosts ? 'Self-approval allowed' : 'Superadmin review required'} wrap />
      </div>
      <div className="flex items-center justify-end xl:justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setDetailsOpen(true)}
          aria-label={`View details for ${name}`}
          title="View details"
          className="!inline-flex !h-8 !w-8 !shrink-0 !items-center !justify-center !p-0 !leading-none"
        >
          <Eye size={16} />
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
            <Button variant={isAdminActive ? 'danger' : 'primary'} size="sm" onClick={() => { setStatusError(''); setStatusNotice(''); setConfirmStatusChange(true); }} disabled={isDeleting || isUpdatingStatus}>
              {isAdminActive ? 'Deactivate admin' : 'Activate admin'}
            </Button>
            <Button variant="subtle" size="sm" onClick={() => setDowngradeOpen(true)} disabled={isDeleting || isUpdatingStatus}>
              <UserRound size={14} /> Make user
            </Button>
            <Button variant="danger" size="sm" onClick={() => { setDeleteError(''); setConfirmDelete(true); }} disabled={isDeleting || isUpdatingStatus}>
              <Trash2 size={14} /> Delete admin
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={() => setDetailsOpen(false)} disabled={isDeleting || isUpdatingStatus}>Close</Button>
        </div>}
      >
        <div className="space-y-3">
          {deleteError && <Alert tone="danger" title="Could not delete admin">{deleteError}</Alert>}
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
          <div className="flex items-center gap-3 rounded-xl bg-indigo-50/70 p-3">
            <AdminAvatar image={profileImage} name={name} rounded="rounded-lg" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900"><span className="text-slate-500">Admin Name: </span>{name}</h3>
              <p className="truncate text-xs text-slate-500"><span className="font-semibold text-slate-600">Admin Org: </span>{orgName}</p>
            </div>
          </div>
          {detailQuery.isLoading ? <Skeleton rows={2} /> : detailQuery.isError ? <Alert tone="danger" title="Could not load the latest details">Showing the admin information available in the list.</Alert> : null}
          <dl className="grid gap-2 sm:grid-cols-2">
            <AdminInfo icon={Mail} label="Email" value={email} nowrap />
            <AdminInfo icon={MapPin} label="Address" value={address} />
            <AdminInfo icon={Users} label="Users" value={userCount} onView={() => setUsersOpen(true)} />
            <AdminInfo icon={FileText} label="Posts" value={postCount} onView={() => setPostsOpen(true)} />
            <AdminInfo icon={ShieldCheck} label="Admin ID" value={adminId} />
          </dl>
          <section aria-label="Brands used by admin and managed users" className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
            <h3 className="text-sm font-semibold text-slate-800">Brands</h3>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-500">Admin brands</p>
              <BrandNameList brands={resolvedAdminBrands} loading={detailQuery.isLoading || adminBrandsQuery.isLoading || adminUserQuery.isLoading} />
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-500">Brands used by managed users</p>
              {managedUsersQuery.isLoading ? <p className="text-xs text-slate-500">Loading user brands…</p> : managedUsersQuery.isError ? <p className="text-xs text-amber-700">User brand information is unavailable.</p> : <BrandNameList brands={userBrands} />}
            </div>
          </section>
          <section aria-label="Social account status" className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">Social account status</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              <SocialAccountStatus icon={Facebook} platform="Facebook" value={getPlatformAccountStatus(socialAccounts, 'facebook')} tone="blue" />
              <SocialAccountStatus icon={Instagram} platform="Instagram" value={getPlatformAccountStatus(socialAccounts, 'instagram')} tone="pink" />
              <SocialAccountStatus icon={Linkedin} platform="LinkedIn" value={getPlatformAccountStatus(socialAccounts, 'linkedin')} tone="sky" />
            </div>
          </section>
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
      <Modal
        open={confirmDelete}
        onClose={() => !isDeleting && setConfirmDelete(false)}
        title="Delete this admin?"
        panelClassName="max-w-md"
        footer={<>
          <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)} disabled={isDeleting}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={handleDeleteAdmin} loading={isDeleting} disabled={isDeleting}>Confirm delete</Button>
        </>}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">This removes the admin account and its organization access. This action cannot be undone.</p>
          {deleteError && <Alert tone="danger" title="Could not delete admin">{deleteError}</Alert>}
        </div>
      </Modal>
      {usersOpen && <ManagedUsersModal organization={organization} onClose={() => setUsersOpen(false)} />}
      {downgradeOpen && <AdminDowngradeFlow admin={{ ...detail.admin, id: adminId, name, org_name: orgName }} organization={organization} onClose={() => setDowngradeOpen(false)} />}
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

function getPlatformAccountStatus(accounts, platform) {
  if (Array.isArray(accounts)) {
    return accounts.filter((account) =>
      String(account?.platform ?? account?.provider ?? '').toLowerCase() === platform
      && (account?.is_connected === true || account?.connected === true || account?.status === 'connected')
    ).length;
  }
  return accounts?.[platform] ?? accounts?.[`${platform}_connected`] ?? 0;
}

function isAccountForAdmin(account, { adminId, email, name, organization }) {
  const accountAdminIds = [
    account?.admin_id,
    account?.admin?.id,
    account?.organization_admin_id,
    account?.organization?.admin_id,
    account?.organization?.admin?.id,
    account?.user?.admin_id,
  ].filter((id) => id != null);
  if (accountAdminIds.length) return accountAdminIds.some((id) => String(id) === String(adminId));

  const organizationId = organization?.organization_id ?? organization?.org_id ?? organization?.id;
  const accountOrganizationIds = [account?.organization_id, account?.organization?.id].filter((id) => id != null);
  if (organizationId != null && accountOrganizationIds.length) {
    return accountOrganizationIds.some((id) => String(id) === String(organizationId));
  }

  const ownerEmail = account?.user?.email ?? account?.admin?.email ?? account?.email;
  if (email && ownerEmail) return String(ownerEmail).toLowerCase() === String(email).toLowerCase();
  const ownerName = account?.user?.name ?? account?.admin?.name ?? account?.account_owner;
  return Boolean(name && ownerName && String(ownerName).toLowerCase() === String(name).toLowerCase());
}

function SocialAccountStatus({ icon: Icon, platform, value, tone }) {
  const styles = {
    blue: 'border-blue-100 bg-blue-50 text-blue-700',
    pink: 'border-pink-100 bg-pink-50 text-pink-700',
    sky: 'border-sky-100 bg-sky-50 text-sky-700',
  };
  const count = Array.isArray(value)
    ? value.length
    : typeof value === 'number'
      ? value
      : typeof value === 'boolean'
        ? Number(value)
        : Number(value?.connected_count ?? value?.count ?? value?.total ?? (value?.is_connected || value?.connected ? 1 : 0));
  const connected = count > 0 || value?.is_connected === true || value?.connected === true;
  return (
    <div className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 ${styles[tone]}`}>
      <Icon size={16} className="shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-semibold">{platform}</p>
        <p className="mt-0.5 text-[11px]">{connected ? `${count || 1} connected` : 'Not connected'}</p>
      </div>
    </div>
  );
}

function BrandNameList({ brands, loading = false }) {
  const names = (Array.isArray(brands) ? brands : [])
    .map((brand) => typeof brand === 'string' ? brand : brand?.name ?? brand?.brand_name)
    .filter(Boolean);
  const uniqueNames = [...new Set(names)];
  if (loading) return <p className="text-xs text-slate-500">Loading brands…</p>;
  if (!uniqueNames.length) return <p className="text-xs text-slate-500">No brand names available.</p>;
  return <ul className="flex flex-wrap gap-1.5">{uniqueNames.map((name) => <li key={name} className="rounded-full border border-indigo-100 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700">{name}</li>)}</ul>;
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

function AdminInfo({ icon: Icon, label, value, onView, wrap = false }) {
  return (
    <div className="flex min-h-12 min-w-0 items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1">
      <Icon size={14} className="shrink-0 text-slate-400" />
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <div className={`mt-0.5 min-w-0 ${onView ? 'flex items-center gap-1' : ''}`}>
          <p className={`min-w-0 text-xs font-semibold leading-4 text-slate-700 ${wrap ? 'break-words [overflow-wrap:anywhere]' : 'truncate'}`}>{value ?? '—'}</p>
          {onView && <button type="button" onClick={onView} aria-label={`View ${label.toLowerCase()}`} title={`View ${label.toLowerCase()}`} className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-white hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"><Eye size={14} /></button>}
        </div>
      </div>
    </div>
  );
}
