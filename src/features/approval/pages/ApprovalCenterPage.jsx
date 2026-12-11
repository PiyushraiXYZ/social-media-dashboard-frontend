import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { AdminPendingTable } from '../../admin/components/AdminPendingTable.jsx';
import { HrApprovalQueue } from '../components/HrApprovalQueue.jsx';
import { PATHS } from '../../../routes/routePaths.js';

export function ApprovalCenterPage() {
  const role = String(useSelector((state) => state.auth.user?.role) || '').toLowerCase();
  const isAdmin = role === 'admin';
  const isUserReviewer = role === 'user' || role === 'hr';

  if (!isAdmin && !isUserReviewer) return <Navigate to={PATHS.overview} replace />;

  return (
    <>
      <PageHeader
        eyebrow={isAdmin ? 'ADMIN · APPROVALS' : 'WORKSPACE · APPROVALS'}
        title={isAdmin ? 'Approval center' : 'Pending review'}
        subtitle={isAdmin
          ? 'Review posts as they move from User approval to final admin review.'
          : 'Review posts waiting for your approval.'}
      />
      <div className="mt-6">
        {isAdmin ? (
          <Card title="Posts in the approval workflow">
            <AdminPendingTable />
          </Card>
        ) : (
          <HrApprovalQueue />
        )}
      </div>
    </>
  );
}
