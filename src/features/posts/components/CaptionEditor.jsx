import {
  MAX_CAPTION_LENGTH,
  MIN_AI_CAPTION_LENGTH,
  countCaptionCharacters,
} from '../captionUtils.js';

export function CaptionEditor({ value, onChange, platform, rows = 10, placeholder = 'Write your caption...', minimumLength = null, allowEmpty = false }) {
  const caption = typeof value === 'string' ? value : '';
  const characterCount = countCaptionCharacters(caption);
  const minimum = minimumLength === MIN_AI_CAPTION_LENGTH ? minimumLength : null;

  return (
    <div className="space-y-2">
      {platform && <div className="text-sm font-medium text-slate-600">{platform.toLowerCase() === 'linkedin' ? 'LinkedIn' : platform.charAt(0).toUpperCase() + platform.slice(1)} caption</div>}
      <textarea
        rows={rows}
        className="input"
        aria-label={`${platform ? (platform.toLowerCase() === 'linkedin' ? 'LinkedIn' : platform.charAt(0).toUpperCase() + platform.slice(1)) : 'Post'} caption`}
        placeholder={placeholder}
        value={caption}
        onChange={(event) => {
          const nextCaption = event.target.value;
          const nextCount = countCaptionCharacters(nextCaption);
          if (nextCount <= MAX_CAPTION_LENGTH || nextCount < characterCount) {
            onChange?.(nextCaption);
          }
        }}
      />
      <div className="text-xs text-slate-500" aria-live="polite">
        {characterCount} / {MAX_CAPTION_LENGTH} characters
        {minimum && allowEmpty && characterCount === 0
          ? ` (optional; otherwise ${minimum}-${MAX_CAPTION_LENGTH})`
          : minimum && ` (required range: ${minimum}-${MAX_CAPTION_LENGTH})`}
      </div>
      {minimum && characterCount > 0 && characterCount < minimum && (
        <p className="text-xs text-rose-700" role="status">
          AI-generated captions must contain at least {minimum} characters.
        </p>
      )}
      {characterCount > MAX_CAPTION_LENGTH && (
        <p className="text-xs text-rose-700" role="status">
          Caption exceeds the {MAX_CAPTION_LENGTH}-character limit. Shorten it before saving.
        </p>
      )}
    </div>
  );
}
