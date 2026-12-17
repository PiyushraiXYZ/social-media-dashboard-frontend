import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { AdminPendingTable } from '../../admin/components/AdminPendingTable.jsx';

export function ApprovalCenterPage() {
  return (
    <>
      <PageHeader
        eyebrow="ADMIN · APPROVALS"
        title="Approval center"
        subtitle="Review and decide on posts submitted for admin approval."
      />
      <div className="mt-6">
        <Card title="Posts awaiting admin approval">
          <AdminPendingTable />
        </Card>
      </div>
    </>
  );
}
