export const MAX_CAPTION_LENGTH = 2000;
export const MIN_AI_CAPTION_LENGTH = 1001;

export function countCaptionCharacters(caption) {
  return Array.from(typeof caption === 'string' ? caption : '').length;
}

export function getGeneratedCaptionLengthError(caption) {
  if (typeof caption !== 'string' || caption.length === 0) {
    return 'The generation task returned no caption. Retry generation to get a valid caption.';
  }

  const count = countCaptionCharacters(caption);
  if (count < MIN_AI_CAPTION_LENGTH) {
    return `The generated caption has ${count} characters. AI captions must contain ${MIN_AI_CAPTION_LENGTH}-${MAX_CAPTION_LENGTH} characters. Retry generation or edit the caption to meet this range.`;
  }
  if (count > MAX_CAPTION_LENGTH) {
    return `The generated caption has ${count} characters, above the ${MAX_CAPTION_LENGTH}-character limit. Retry generation or edit the caption to meet the ${MIN_AI_CAPTION_LENGTH}-${MAX_CAPTION_LENGTH} range.`;
  }
  return '';
}

export function getGeneratedCaption(result) {
  return typeof result?.caption === 'string' ? result.caption : null;
}
