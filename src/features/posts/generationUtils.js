import { countCaptionCharacters } from './captionUtils.js';

export const MAX_GENERATION_TITLE_LENGTH = 500;

export function getPostGenerationTitle(post) {
  const shortCandidates = [post?.prompt, post?.topic, post?.title]
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim());
  const shortTitle = shortCandidates.find(
    (value) => countCaptionCharacters(value) <= MAX_GENERATION_TITLE_LENGTH
  );
  if (shortTitle) return shortTitle;

  const sourceText = [post?.content_text, post?.caption]
    .find((value) => typeof value === 'string' && value.trim());
  if (!sourceText) return '';

  return Array.from(sourceText.trim())
    .slice(0, MAX_GENERATION_TITLE_LENGTH)
    .join('')
    .trim();
}
