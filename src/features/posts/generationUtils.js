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
