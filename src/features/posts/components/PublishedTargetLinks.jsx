import { ExternalLink } from 'lucide-react';

const SUCCESS_STATUSES = new Set(['posted', 'published', 'publication_success', 'success', 'succeeded']);

function safePublishedUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function PublishedTargetLinks({ targets }) {
  const links = (Array.isArray(targets) ? targets : [])
    .filter((target) => {
      const platform = String(target?.platform || '').trim().toLowerCase();
      const status = String(target?.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
      return platform === 'linkedin' && SUCCESS_STATUSES.has(status) && safePublishedUrl(target?.published_url);
    })
    .map((target, index) => ({ url: safePublishedUrl(target.published_url), key: `${target.platform}-${target.status}-${index}` }));

  if (!links.length) return null;

  return (
    <section aria-label="Published post links" className="border-t border-slate-100 pt-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-800">Published post</h3>
      <div className="flex flex-wrap gap-2">
        {links.map(({ key, url }) => (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View on LinkedIn (opens in a new tab)"
            className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-700 transition-colors hover:border-sky-300 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
          >
            View on LinkedIn <ExternalLink size={15} aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  );
}
