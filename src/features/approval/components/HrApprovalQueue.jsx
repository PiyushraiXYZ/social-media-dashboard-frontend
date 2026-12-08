import { Card } from '../../../components/ui/Card/Card.jsx';
import { useHrApprovePostMutation, useHrRejectPostMutation, useListHrPendingApprovalsQuery } from '../api.js';
import { PostApprovalQueue } from './PostApprovalQueue.jsx';

function getPendingResponse(data) {
  const response = data?.data ?? data ?? {};
  const pending = Array.isArray(response) ? response : response.pending || [];
  return {
    pending,
    count: Number.isFinite(response.count) ? response.count : pending.length,
  };
}

export function HrApprovalQueue() {
  const { data, isLoading, isError, error, refetch } = useListHrPendingApprovalsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const [approvePost] = useHrApprovePostMutation();
  const [rejectPost] = useHrRejectPostMutation();
  const { pending, count } = getPendingResponse(data);

  return (
    <Card
      title="Posts awaiting your approval"
      subtitle="Review the content before it moves to admin review."
      className="border-amber-100 bg-amber-50/30 [&>header]:bg-amber-100/50"
    >
      <PostApprovalQueue
        stage="hr"
        posts={pending}
        count={count}
        isLoading={isLoading}
        isError={isError}
        error={error}
        refetch={refetch}
        onApprove={(postId) => approvePost(postId).unwrap()}
        onReject={({ postId, reason }) => rejectPost({ postId, reason }).unwrap()}
      />
    </Card>
  );
}
