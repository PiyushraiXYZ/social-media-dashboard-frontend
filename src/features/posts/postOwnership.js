export function isPostOwnedByUser(post, user) {
  if (!post || !user) return false;

  const creator = post.created_by && typeof post.created_by === 'object'
    ? post.created_by
    : null;
  const postOwnerId = post.user_id ?? post.owner_id ?? post.author_id ?? post.created_by_id
    ?? creator?.id ?? creator?.user_id;
  if (postOwnerId != null && user.id != null) {
    return String(postOwnerId) === String(user.id);
  }

  const postOwnerEmail = post.author_email || post.user_email || creator?.email;
  return Boolean(postOwnerEmail && user.email
    && String(postOwnerEmail).toLowerCase() === String(user.email).toLowerCase());
}
