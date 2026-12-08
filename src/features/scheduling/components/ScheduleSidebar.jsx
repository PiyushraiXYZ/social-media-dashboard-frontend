import { Link } from 'react-router-dom';
import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';

export function ScheduleSidebar({ date, posts = [] }) {
  const title = date.toLocaleDateString(undefined, { weekday: 'long', day: '2-digit', month: 'long' });

  return (
    <div className="max-h-[35rem] overflow-y-auto">
      <Card title={title}>
        <p className="mb-2 text-xs font-medium text-slate-500">{posts.length} scheduled {posts.length === 1 ? 'post' : 'posts'}</p>
        {posts.length === 0 && <p className="py-4 text-sm text-slate-500">Nothing scheduled for this day.</p>}
        <div className="space-y-2">
          {posts.map((post) => {
            const platforms = (Array.isArray(post.platforms) ? post.platforms : [post.platform]).flat(Infinity).filter(Boolean);
            const postDate = parseServerDate(post.scheduled_at);
            const imageUrl = post.media_url || post.image_url || post.media?.url;
            const platformsLabel = platforms.map((platform) => {
              const name = String(platform);
              return name.toLowerCase() === 'linkedin' ? 'LinkedIn' : name.charAt(0).toUpperCase() + name.slice(1);
            }).join(', ');
            const normalizedStatus = String(post.status || 'scheduled').toLowerCase().replaceAll('_', ' ');
            const statusLabel = normalizedStatus.includes('approval')
              ? 'Awaiting approval'
              : normalizedStatus.replace(/\b\w/g, (letter) => letter.toUpperCase());
            return (
              <Link
                key={post.id}
                to={PATHS.postEditor(post.id)}
                className="group flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                aria-label={`Open ${post.title || 'scheduled post'} in the post editor`}
              >
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-indigo-50 text-indigo-500">
                  {imageUrl
                    ? <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                    : <ImageIcon size={21} aria-hidden="true" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm font-semibold leading-5 text-slate-800 group-hover:text-indigo-800">
                    {post.title || post.content_text || 'Untitled post'}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-indigo-700">
                      {Number.isNaN(postDate.getTime()) ? 'Time unavailable' : postDate.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                    </span>
                    {platformsLabel && <span className="truncate">{platformsLabel}</span>}
                    <Badge tone="info">{statusLabel}</Badge>
                  </div>
                </div>
                <ArrowUpRight size={16} className="shrink-0 text-slate-400 transition group-hover:text-indigo-600" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
