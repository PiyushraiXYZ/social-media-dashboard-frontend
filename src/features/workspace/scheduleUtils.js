import { parseServerDate } from '../../utils/date.js';

const UPCOMING_STATUSES = new Set(['approved', 'scheduled']);

export function isUpcomingApprovedPost(post, now = Date.now()) {
  if (!post?.scheduled_at) return false;
  const status = String(post.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!UPCOMING_STATUSES.has(status)) return false;
  const scheduledAt = parseServerDate(post.scheduled_at);
  return !Number.isNaN(scheduledAt.getTime()) && scheduledAt.getTime() > now;
}
