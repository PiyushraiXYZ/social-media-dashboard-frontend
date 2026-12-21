import { useEffect, useState } from 'react';
import { initials } from '../../../utils/format.js';
import { Modal } from '../Modal/Modal.jsx';
import { Button } from '../Button/Button.jsx';

export function ProfileAvatar({
  user,
  alt,
  className = '',
  fallbackClassName = '',
  imageClassName = '',
  zoomOnClick = false,
}) {
  const imageUrl = user?.profile_image || user?.profileImage || null;
  const [imageFailed, setImageFailed] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => setImageFailed(false), [imageUrl]);

  if (imageUrl && !imageFailed) {
    const image = (
      <img
        src={imageUrl}
        alt={zoomOnClick ? '' : alt || `${user?.name || 'User'} profile picture`}
        onError={() => setImageFailed(true)}
        className={`h-full w-full object-cover ${zoomOnClick ? '' : className} ${imageClassName}`}
      />
    );

    return (
      <>
        {zoomOnClick ? (
          <button
            type="button"
            aria-label={`Enlarge ${user?.name || 'user'} profile picture`}
            onClick={() => setZoomOpen(true)}
            className={`block h-full w-full cursor-zoom-in border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${className}`}
          >
            {image}
          </button>
        ) : image}
        <Modal
          open={zoomOpen}
          onClose={() => setZoomOpen(false)}
          title={`${user?.name || 'User'} profile picture`}
          panelClassName="max-w-3xl"
          contentClassName="flex min-h-[220px] items-center justify-center bg-slate-950 p-3 sm:p-5"
          footer={<Button variant="subtle" size="sm" onClick={() => setZoomOpen(false)}>Close</Button>}
        >
          <img
            src={imageUrl}
            alt={alt || `${user?.name || 'User'} profile picture`}
            className="max-h-[70dvh] max-w-full rounded-lg object-contain"
          />
        </Modal>
      </>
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
