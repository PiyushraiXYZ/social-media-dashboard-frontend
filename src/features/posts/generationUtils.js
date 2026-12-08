import { countCaptionCharacters } from './captionUtils.js';

export const MAX_GENERATION_TITLE_LENGTH = 500;

export function getPostGenerationTitle(post) {
  const shortCandidates = [post?.generation_title, post?.original_title, post?.prompt, post?.topic, post?.title]
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim());
  const shortTitle = shortCandidates.find(
    (value) => countCaptionCharacters(value) <= MAX_GENERATION_TITLE_LENGTH
  );
  return shortTitle || '';
}

export function getPostDisplayTitle(post) {
  const candidates = [post, post?.post].filter(Boolean);
  for (const candidate of candidates) {
    const title = getPostGenerationTitle(candidate);
    if (title) return title.replace(/\s+/g, ' ');
  }

  try {
    for (const candidate of candidates) {
      if (!candidate?.id) continue;
      const cachedTitle = window.localStorage.getItem(`post-generation-title:${candidate.id}`)?.trim();
      if (cachedTitle) return cachedTitle.replace(/\s+/g, ' ');
    }
  } catch {
    // Storage may be unavailable; use the post content as a fallback.
  }

  for (const candidate of candidates) {
    const content = [candidate?.content_text, candidate?.caption, candidate?.text, candidate?.content]
      .find((value) => typeof value === 'string' && value.trim());
    if (content) return content.trim().replace(/\s+/g, ' ');
  }

  return 'Untitled post';
}
