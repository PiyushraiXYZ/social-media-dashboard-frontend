import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import { AdminPostApprovals } from '../components/AdminPostApprovals.jsx';

export function SuperAdminAdminPostApprovalsPage() {
  const navigate = useNavigate();

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <PageHeader
        title="Admin Post Approvals"
        actions={(
          <Button variant="outline" onClick={() => navigate(PATHS.superadminManagement)}>
            <ArrowLeft size={16} className="mr-2" />
            Management
          </Button>
        )}
      />
      <Card>
        <AdminPostApprovals />
      </Card>
    </main>
  );
}
