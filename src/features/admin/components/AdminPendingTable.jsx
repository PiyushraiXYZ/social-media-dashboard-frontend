import {
  useAdminApprovePostMutation,
  useAdminRejectPostMutation,
  useListAdminPendingQuery,
} from '../api.js';
import { PostApprovalQueue } from '../../approval/components/PostApprovalQueue.jsx';

function getPendingResponse(data) {
  const response = data?.data ?? data ?? {};
  const pending = Array.isArray(response) ? response : response.pending || [];
  return {
    pending,
    count: Number.isFinite(response.count) ? response.count : pending.length,
  };
}

export function AdminPendingTable() {
  const { data, isLoading, isFetching, isError, error, refetch } = useListAdminPendingQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });
  const [approvePost] = useAdminApprovePostMutation();
  const [rejectPost] = useAdminRejectPostMutation();
  const { pending, count } = getPendingResponse(data);

  return (
    <PostApprovalQueue
      stage="admin"
      posts={pending}
      count={count}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      error={error}
      refetch={refetch}
      onApprove={(postId) => approvePost(postId).unwrap()}
      onReject={({ postId, reason }) => rejectPost({ postId, reason }).unwrap()}
    />
  );
}
