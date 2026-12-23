import { useMemo, useState } from 'react';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useDowngradeAdminMutation, useGetAdminDowngradeRecommendationQuery, useListAllUsersQuery } from '../api.js';

const usersFrom = (data) => data?.users || data?.data?.users || (Array.isArray(data) ? data : []);
const adminsFrom = (data) => (data?.eligible_admins || data?.data?.eligible_admins || []).map((o) => ({ id: o.id, name: o.name || o.personal_name || o.email || `Admin ${o.id}`, org: o.org_name || o.organization_name || '', assignedUserCount: o.assigned_user_count }));
const nameOf = (u) => u.personal_name || u.name || u.email || `User ${u.id}`;

export function AdminDowngradeFlow({ admin, organization, onClose }) {
  const adminId = admin?.id ?? admin?.admin_id ?? organization?.admin_id ?? organization?.id;
  const [strategy, setStrategy] = useState('manual');
  const [mapping, setMapping] = useState({});
  const [successorId, setSuccessorId] = useState('');
  const [review, setReview] = useState(false);
  const [result, setResult] = useState(null);
  const usersQuery = useListAllUsersQuery({ adminId, role: 'USER', limit: 100 }, { skip: adminId == null });
  const recommendationQuery = useGetAdminDowngradeRecommendationQuery(adminId, { skip: adminId == null });
  const [downgrade, mutation] = useDowngradeAdminMutation();
  const sourceOrg = admin?.org_name || admin?.organization_name || organization?.org_name || organization?.organization_name || '';
  const sourceOrgId = admin?.organization_id ?? admin?.org_id ?? organization?.organization_id ?? organization?.org_id;
  const users = usersFrom(usersQuery.data).filter((user) => {
    const userOrgId = user.organization_id ?? user.org_id ?? user.organization?.id;
    const userOrg = user.org_name || user.organization_name || user.organization?.org_name || user.admin?.org_name || user.admin?.organization_name;
    const userAdminId = user.admin_id ?? user.admin?.id;
    if (sourceOrgId != null && userOrgId != null) return String(userOrgId) === String(sourceOrgId);
    if (sourceOrg && userOrg) return userOrg.trim().toLowerCase() === sourceOrg.trim().toLowerCase();
    if (userAdminId != null) return String(userAdminId) === String(adminId);
    return false;
  });
  const candidates = useMemo(() => adminsFrom(recommendationQuery.data).filter((a) => String(a.id) !== String(adminId)), [recommendationQuery.data, adminId]);
  const complete = users.every((u) => candidates.some((a) => String(a.id) === String(mapping[u.id]))) && candidates.some((a) => String(a.id) === String(successorId));
  const counts = users.reduce((out, u) => { if (mapping[u.id]) out[mapping[u.id]] = (out[mapping[u.id]] || 0) + 1; return out; }, {});

  const submit = async () => {
    setResult(null);
    try {
      const body = strategy === 'manual'
        ? { strategy, assignments: Object.fromEntries(users.map((u) => [String(u.id), Number(mapping[u.id])])), successor_admin_id: Number(successorId) }
        : { strategy };
      await downgrade({ adminId, ...body }).unwrap();
      setResult({ ok: true, message: strategy === 'temporary' ? `Admin downgraded. ${users.length} managed users and the former Admin are temporarily assigned to Superadmin; their account roles remain User.` : `Admin downgraded. ${users.length} managed user${users.length === 1 ? '' : 's'} reassigned using the ${strategy} strategy; the former Admin is now a regular user.` });
    } catch (error) {
      const detail = error?.data?.detail || error?.error;
      setResult({ ok: false, message: detail || 'Could not downgrade this Admin. Refresh the data and try again.' });
    }
  };

  return <Modal open title={`Downgrade Admin: ${admin?.name || admin?.personal_name || organization?.personal_name || 'Admin'}`} onClose={onClose} panelClassName="max-w-3xl" footer={<><Button variant="outline" onClick={onClose}>Close</Button>{!result?.ok && <Button disabled={mutation.isLoading || usersQuery.isLoading || recommendationQuery.isLoading || (strategy === 'manual' && !complete)} loading={mutation.isLoading} onClick={() => review ? submit() : setReview(true)}>{review ? 'Confirm downgrade' : 'Review downgrade'}</Button>}</>}>
    <div className="space-y-4">
      <p className="text-sm text-slate-600">{sourceOrg || 'Organization'} · {usersQuery.isLoading ? 'Loading assigned users…' : `${users.length} assigned user${users.length === 1 ? '' : 's'} must be handled.`}</p>
      {result && <Alert tone={result.ok ? 'success' : 'danger'} title={result.ok ? 'Downgrade complete' : 'Downgrade failed'}>{result.message}</Alert>}
      {usersQuery.isError && <Alert tone="danger" title="Could not load assigned users">{usersQuery.error?.data?.detail || 'Try again before continuing.'}</Alert>}
      {usersQuery.isLoading && <Skeleton rows={3} />}
      {!result?.ok && !usersQuery.isLoading && !usersQuery.isError && <>
        <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 text-sm font-semibold text-slate-800">Choose how to handle these users</legend>{[['manual', 'Manual reassignment'], ['temporary', 'Temporary assignment']].map(([value, label]) => <label key={value} className={`cursor-pointer rounded-lg border p-3 text-sm ${strategy === value ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'}`}><input type="radio" name={`strategy-${adminId}`} value={value} checked={strategy === value} onChange={() => { setStrategy(value); setReview(false); setResult(null); }} className="mr-2" />{label}</label>)}</fieldset>
        {strategy === 'manual' && <div className="space-y-2">{recommendationQuery.isError ? <Alert tone="danger" title="Could not load eligible Admins">{recommendationQuery.error?.data?.detail || recommendationQuery.error?.error || 'Try again.'}</Alert> : recommendationQuery.isLoading ? <Skeleton rows={3} /> : <><p className="text-xs text-slate-500">Select destinations from {sourceOrg || 'the same organization'}.</p>{users.map((u) => <label key={u.id} className="grid items-center gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_2fr]"><span className="text-sm font-medium">{nameOf(u)}</span><select aria-label={`Admin for ${nameOf(u)}`} className="rounded-md border border-slate-300 bg-white p-2 text-sm" value={mapping[u.id] || ''} onChange={(e) => { setMapping({ ...mapping, [u.id]: e.target.value }); setReview(false); }}><option value="">Select eligible Admin</option>{candidates.map((a) => <option key={a.id} value={a.id}>{a.name}{Number.isFinite(Number(a.assignedUserCount)) ? ` · ${a.assignedUserCount} users` : ''}</option>)}</select></label>)}{!candidates.length && <p className="text-sm text-amber-700">No eligible Admin is available in this organization. Choose temporary assignment.</p>}<label className="block text-sm font-medium">Successor Admin for the former Admin<select aria-label="Successor Admin for former Admin" className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2" value={successorId} onChange={(e) => { setSuccessorId(e.target.value); setReview(false); }}><option value="">Select eligible successor Admin</option>{candidates.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>{!complete && <p className="text-sm text-amber-700">Assign every managed user and select a successor Admin to continue.</p>}</>}</div>}
        {strategy === 'temporary' && <Alert tone="info" title="Users will be temporarily assigned to Superadmin">Their account roles remain User. They will not become Superadmins; you can assign them to an active Admin later.</Alert>}
        {review && <Alert tone="warning" title="Review this downgrade before confirming">{strategy === 'manual' ? <p>{users.map((u) => `${nameOf(u)} → ${candidates.find((a) => String(a.id) === String(mapping[u.id]))?.name || 'Unassigned'}`).join(' · ') || 'No managed users'} · Former Admin successor: {candidates.find((a) => String(a.id) === String(successorId))?.name || 'Unselected'}</p> : <p>Temporarily place the former Admin and {users.length} managed users under Superadmin responsibility. Their account roles remain User.</p>}</Alert>}
      </>}
    </div>
  </Modal>;
}
