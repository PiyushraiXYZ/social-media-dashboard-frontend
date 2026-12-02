import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { AdminPendingTable } from '../../admin/components/AdminPendingTable.jsx';

export function ApprovalCenterPage() {
  return (
    <>
      <PageHeader
        eyebrow="04 / Administration · Approvals"
        title="Approval Center"
        subtitle="Review live posts awaiting admin approval and record an approval decision."
      />
      <div className="mt-6">
        <Card title="Pending approval requests">
          <AdminPendingTable />
        </Card>
      </div>
    </>
  );
}
