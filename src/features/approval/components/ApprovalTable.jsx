import { useNavigate } from 'react-router-dom';
import { Table } from '../../../components/ui/Table/Table.jsx';
import { StatusBadge } from '../../../components/shared/StatusBadge/StatusBadge.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useListApprovalsQuery } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { fmtLocal } from '../../../utils/date.js';

export function ApprovalTable() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useListApprovalsQuery();
  const rows = Array.isArray(data) ? data : data?.approvals || data?.items || [];
  const columns = [
    { key: 'title', title: 'Post / Content', render: (row) => <div><div className="font-medium text-slate-800">{row.title || row.content_text || 'Untitled post'}</div><div className="text-xs text-slate-500">Post #{row.id}</div></div> },
    { key: 'status', title: 'Status', render: (row) => <StatusBadge status={row.status || 'Unknown'} /> },
    { key: 'when', title: 'Activity / Schedule', render: (row) => <span className="text-xs text-slate-500">{row.scheduled_at || row.updated_at || row.created_at ? fmtLocal(row.scheduled_at || row.updated_at || row.created_at) : 'No timestamp returned'}</span> },
    { key: 'action', title: 'Action', render: (row) => <Button variant="ghost" size="sm" onClick={() => navigate(PATHS.approvalDecision(row.post_id || row.id))}>View</Button> },
  ];
  if (isLoading) return <Skeleton rows={5} />;
  if (isError) return <Alert tone="danger" title="Could not load approvals">{error?.data?.detail || error?.error || 'Network error'}</Alert>;
  return <Table columns={columns} rows={rows} empty="No approval records were returned." />;
}
