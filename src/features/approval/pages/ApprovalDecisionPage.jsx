import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { ApprovalPreview } from '../components/ApprovalPreview.jsx';
import { ApprovalActions } from '../components/ApprovalActions.jsx';
import { useGetPostQuery } from '../../posts/api.js';
import { useAdminApprovePostMutation } from '../../admin/api.js';
import { PATHS } from '../../../routes/routePaths.js';

export function ApprovalDecisionPage() {
  const navigate = useNavigate();
  const { postId } = useParams();
  const [feedback, setFeedback] = useState('');
  const { data, isLoading, isError, error } = useGetPostQuery(postId, { skip: !postId });
  const [approvePost, { isLoading: isApproving }] = useAdminApprovePostMutation();
  const post = data?.post || data?.data || data;

  const approve = async () => {
    try {
      await approvePost(postId).unwrap();
      navigate(PATHS.posts);
    } catch (approveError) {
      setFeedback(approveError?.data?.detail || approveError?.error || 'Could not approve this post.');
    }
  };

  return <>
    <PageHeader
      eyebrow="Review and approval"
      title={post?.title || `Post #${postId}`}
      subtitle={post ? `Post #${post.id || postId} · ${post.status || 'Status unavailable'}` : 'Review this post using the data returned by the server.'}
    />
    {isLoading ? <Card className="mt-4"><Skeleton rows={5} /></Card> : isError ? <Alert tone="danger" title="Could not load post">{error?.data?.detail || error?.error || 'Network error'}</Alert> : (
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><Card title="Post preview"><ApprovalPreview post={post} /></Card></div>
        <Card title="Approval decision">
          {feedback && <div className="mb-3"><Alert tone="danger">{feedback}</Alert></div>}
          <ApprovalActions
            platforms={Array.isArray(post?.platforms) ? post.platforms : []}
            onApprove={approve}
            onReturn={() => navigate(PATHS.postEditor(postId))}
            disabled={isApproving}
            loading={isApproving}
          />
        </Card>
      </div>
    )}
  </>;
}
