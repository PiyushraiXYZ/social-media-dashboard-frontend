import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import { TemporaryAssignments } from './SuperAdminManagementWorkspacePage.jsx';

export function SuperAdminTemporaryAssignmentsPage() {
  const navigate = useNavigate();

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <PageHeader
        title="Temporary Assignments"
        actions={(
          <Button variant="outline" onClick={() => navigate(PATHS.superadminManagement)}>
            <ArrowLeft size={16} className="mr-2" />
            Management
          </Button>
        )}
      />
      <Card>
        <TemporaryAssignments />
      </Card>
    </main>
  );
}
