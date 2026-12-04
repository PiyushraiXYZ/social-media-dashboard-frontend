import { useNavigate } from 'react-router-dom';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';

export function ScheduleSidebar({ date, posts = [], timezone }) {
  const navigate = useNavigate();
  const title = date.toLocaleDateString(undefined, { weekday: 'long', day: '2-digit', month: 'long' });

  return (
    <div className="space-y-4 max-h-[35rem] overflow-y-auto">
      <Card title={title} subtitle={`Selected day · ${timezone}`}>
        <p className="mb-3 text-xs text-slate-500">{posts.length} scheduled {posts.length === 1 ? 'post' : 'posts'}</p>
        {posts.length === 0 && <p className="py-4 text-sm text-slate-500">Nothing scheduled for this day.</p>}
        <div className="space-y-4">
          {posts.map((post) => {
            const platforms = (Array.isArray(post.platforms) ? post.platforms : [post.platform]).flat(Infinity).filter(Boolean);
            const postDate = parseServerDate(post.scheduled_at);
            return <article key={post.id} className="border-t border-slate-100 pt-3 first:border-0 first:pt-0">
              <Badge tone="info">{postDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</Badge>
              <div className="mt-2 text-sm font-semibold text-slate-800">{post.title || post.content_text || `Post #${post.id}`}</div>
              {post.status && <div className="mt-2"><Badge tone="info">{String(post.status).replaceAll('_', ' ')}</Badge></div>}
              {platforms.length > 0 && <ul className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">{platforms.map((platform, index) => <li key={`${platform}-${index}`} className="flex items-center gap-1"><PlatformIcon platform={platform} /><span className="capitalize">{platform}</span></li>)}</ul>}
              <Button className="mt-3 w-full" onClick={() => navigate(PATHS.postEditor(post.id))}>Open post</Button>
            </article>;
          })}
        </div>
      </Card>
      <Card title="Plan ahead">
        <p className="text-sm text-slate-600">Scheduled posts are shown in your device's local time. Drafts without a schedule are not placed on the calendar.</p>
        <Button variant="ghost" className="mt-3" onClick={() => navigate(PATHS.createPost)}>Create post</Button>
      </Card>
    </div>
  );
}
