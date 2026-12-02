export function ApprovalPreview({ post }) {
  if (!post) return <p className="text-sm text-slate-500">Post data is unavailable.</p>;
  const image = post.media_url || post.image_url || post.generated_image_url;
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500">Post #{post.id}</div>
      {post.title && <div className="text-lg font-semibold text-slate-900">{post.title}</div>}
      {image && <img src={image} alt="Post media" className="max-h-96 w-full rounded-lg object-contain" />}
      <p className="whitespace-pre-wrap text-sm text-slate-700">{post.content_text || post.caption || 'No caption returned for this post.'}</p>
      <p className="text-xs text-slate-500">Platforms: {Array.isArray(post.platforms) ? post.platforms.flat(Infinity).join(', ') : 'Not provided'}</p>
    </div>
  );
}
