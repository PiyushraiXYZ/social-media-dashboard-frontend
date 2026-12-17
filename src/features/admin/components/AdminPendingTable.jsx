
import {
  useAdminApprovePostMutation,
  useAdminRejectPostMutation,
  useListAdminPendingQuery,
} from '../api.js';

import { PostApprovalQueue } from '../../approval/components/PostApprovalQueue.jsx';

function getPendingResponse(data) {
  const response = data?.data ?? data ?? {};
  const pending = Array.isArray(response)
    ? response
    : response.pending || response.posts || response.items || [];

  return {
    pending,
    count: Number.isFinite(response.count)
      ? response.count
      : pending.length,
  };
}

export function AdminPendingTable() {
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useListAdminPendingQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    pollingInterval: 30_000,
  });

  const [approvePost] = useAdminApprovePostMutation();
  const [rejectPost] = useAdminRejectPostMutation();

  const { pending, count } = getPendingResponse(data);

  return (
    <>
      <style>{`
        .admin-pending-section {
          width: 100%;
          min-width: 0;
        }

        .admin-pending-section * {
          box-sizing: border-box;
        }

        .admin-pending-section .approval-queue {
          width: 100%;
          min-width: 0;
        }

        .admin-pending-section button {
          transition: background-color .2s ease,
            border-color .2s ease,
            color .2s ease,
            box-shadow .2s ease,
            transform .2s ease;
        }

        .admin-pending-section button:focus-visible {
          outline: 2px solid #818cf8;
          outline-offset: 2px;
        }

        .admin-pending-section button:active:not(:disabled) {
          transform: scale(.98);
        }

        @media (max-width: 640px) {
          .admin-pending-section {
            overflow-x: hidden;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-pending-section *,
          .admin-pending-section *::before,
          .admin-pending-section *::after {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>

      <section
        className="admin-pending-section"
        aria-label="Pending post approvals"
      >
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
          onReject={({ postId, reason }) =>
            rejectPost({ postId, reason }).unwrap()
          }
        />
      </section>
    </>
  );
}
