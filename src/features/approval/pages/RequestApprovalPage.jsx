import { useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { ApprovalPreview } from '../components/ApprovalPreview.jsx';
import { ApprovalRequestForm } from '../components/ApprovalRequestForm.jsx';

export function RequestApprovalPage() {
  const { postId } = useParams();
  const { data, isLoading, isError, error } = useGetPostQuery(postId, { skip: !postId });
  const post = data?.post || data?.data || data;
  return (
    <>
      <PageHeader
        eyebrow="04 / Review & Approval · Request"
        title="Send this post for confirmation."
        subtitle="Review the exact content and selected destinations before requesting approval."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Preview being requested">
          {isLoading ? <Skeleton rows={4} /> : isError ? <Alert tone="danger" title="Could not load post">{error?.data?.detail || error?.error || 'Network error'}</Alert> : <ApprovalPreview post={post} />}
        </Card>
        <Card title="Request approval">
          <ApprovalRequestForm postId={postId} />
        </Card>
      </div>
    </>
  );
}
