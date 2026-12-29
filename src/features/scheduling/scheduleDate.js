import { parseServerDate } from '../../utils/date.js';

const SCHEDULE_DATE_FIELDS = ['scheduled_at', 'schedule_at', 'scheduled_time'];
const PUBLISHED_STATUSES = new Set([
  'published',
  'posted',
  'publication_success',
  'success',
  'succeeded',
]);

export function getPostCalendarDate(post) {
  for (const field of SCHEDULE_DATE_FIELDS) {
    if (!post?.[field]) continue;
    const date = parseServerDate(post[field]);
    if (!Number.isNaN(date.getTime())) return date;
  }

  const status = String(post?.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (PUBLISHED_STATUSES.has(status)) {
    for (const field of ['published_at', 'posted_at', 'published_on', 'updated_at']) {
      if (!post?.[field]) continue;
      const date = parseServerDate(post[field]);
      if (!Number.isNaN(date.getTime())) return date;
    }
  }

  return new Date(Number.NaN);
}
