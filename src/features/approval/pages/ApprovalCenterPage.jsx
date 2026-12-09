import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { AdminPendingTable } from '../../admin/components/AdminPendingTable.jsx';

export function ApprovalCenterPage() {
  return (
    <>
      <PageHeader
        eyebrow="ADMIN · APPROVALS"
        title="Approval center"
        subtitle="Review posts as they move from User approval to final admin review."
      />
      <div className="mt-6">
        <Card title="Posts in the approval workflow">
          <AdminPendingTable />
        </Card>
      </div>
    </>
  );
}
