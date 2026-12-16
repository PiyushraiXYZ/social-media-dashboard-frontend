import { useEffect, useState } from 'react';
import { initials } from '../../../utils/format.js';

export function ProfileAvatar({
  user,
  alt,
  className = '',
  fallbackClassName = '',
  imageClassName = '',
}) {
  const imageUrl = user?.profile_image || user?.profileImage || null;
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => setImageFailed(false), [imageUrl]);

  if (imageUrl && !imageFailed) {
    return (
      <img
        src={imageUrl}
        alt={alt || `${user?.name || 'User'} profile picture`}
        onError={() => setImageFailed(true)}
        className={`h-full w-full object-cover ${className} ${imageClassName}`}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={alt || `${user?.name || 'User'} profile initials`}
      className={`grid h-full w-full place-items-center ${className} ${fallbackClassName}`}
    >
      {initials(user?.name || user?.email || 'U')}
    </span>
  );
}
