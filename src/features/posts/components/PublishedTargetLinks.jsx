import { ExternalLink } from 'lucide-react';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';

const SUCCESS_STATUSES = new Set(['posted', 'published', 'publication_success', 'success', 'succeeded']);
const PLATFORM_LINK_STYLES = {
  linkedin: 'border-[#0A66C2] bg-[#0A66C2] text-white hover:border-[#004182] hover:bg-[#004182]',
  facebook: 'border-[#1877F2] bg-[#1877F2] text-white hover:border-[#0C5FD7] hover:bg-[#0C5FD7]',
  instagram: 'border-fuchsia-600 bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white hover:brightness-95',
};

function safePublishedUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function platformName(platform) {
  const name = String(platform || '');
  return name.toLowerCase() === 'linkedin'
    ? 'LinkedIn'
    : name.charAt(0).toUpperCase() + name.slice(1);
}

export function getPublishedTargetUrl(targets, platform) {
  if (!Array.isArray(targets)) return null;
  const matchingTarget = targets.find((target) =>
    String(target?.platform || '').trim().toLowerCase() === String(platform || '').trim().toLowerCase()
      && SUCCESS_STATUSES.has(String(target?.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_'))
      && safePublishedUrl(target?.published_url));
  return safePublishedUrl(matchingTarget?.published_url);
}

export function PublishedTargetLinks({ targets, platform, compact = false }) {
  if (!platform) {
    const platforms = [...new Set((Array.isArray(targets) ? targets : [])
      .filter((target) => SUCCESS_STATUSES.has(String(target?.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_')) && safePublishedUrl(target?.published_url))
      .map((target) => String(target?.platform || '').trim())
      .filter(Boolean))];
    if (!platforms.length) return null;
    return (
      <section aria-label="Published post links" className="mt-3 flex flex-wrap gap-2">
        {platforms.map((targetPlatform) => (
          <PublishedTargetLinks key={targetPlatform} targets={targets} platform={targetPlatform} />
        ))}
      </section>
    );
  }

  const url = getPublishedTargetUrl(targets, platform);
  if (!url) return null;

  const name = platformName(platform);
  const platformStyle = PLATFORM_LINK_STYLES[String(platform).toLowerCase()]
    || 'border-indigo-600 bg-indigo-600 text-white hover:border-indigo-700 hover:bg-indigo-700';
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View on ${name} (opens in a new tab)`}
      className={`${compact ? 'mt-0' : 'mt-2'} inline-flex min-w-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition duration-150 hover:-translate-y-px hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${platformStyle}`}
    >
      <PlatformIcon platform={platform} size={14} className="shrink-0" />
      <span>View {name}</span>
      <ExternalLink size={11} className="shrink-0 text-white/80" aria-hidden="true" />
    </a>
  );
}
