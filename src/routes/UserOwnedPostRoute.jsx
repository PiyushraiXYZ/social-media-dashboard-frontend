import { Navigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useGetPostQuery } from '../features/posts/api.js';
import { isPostOwnedByUser } from '../features/posts/postOwnership.js';
import { PATHS } from './routePaths.js';
import { Card } from '../components/ui/Card/Card.jsx';
import { Skeleton } from '../components/ui/Skeleton/Skeleton.jsx';

export function UserOwnedPostRoute({ children }) {
  const { postId } = useParams();
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role || '').toLowerCase();
  const { data, isLoading } = useGetPostQuery(postId, {
    skip: role !== 'user' || !postId,
  });

  if (role !== 'user') return children;
  if (isLoading) {
    return <Card><Skeleton rows={4} /></Card>;
  }

  const post = data?.post || data?.data || (data?.id ? data : null);
  if (!isPostOwnedByUser(post, user)) {
    return <Navigate to={PATHS.posts} replace />;
  }

  return children;
}
