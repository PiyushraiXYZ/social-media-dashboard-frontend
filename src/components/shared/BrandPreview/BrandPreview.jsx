
import { useState } from 'react';
import { Download, Image as ImageIcon, Sparkles } from 'lucide-react';
import { MediaPreview } from '../MediaPreview/MediaPreview.jsx';

const POSITION_CLASSES = {
  'top-left': 'items-start justify-start',
  'top-center': 'items-start justify-center',
  'top-right': 'items-start justify-end',
  'center-left': 'items-center justify-start',
  center: 'items-center justify-center',
  'center-right': 'items-center justify-end',
  'bottom-left': 'items-end justify-start',
  'bottom-center': 'items-end justify-center',
  'bottom-right': 'items-end justify-end',
};

export function BrandPreview({
  src,
  text,
  position = 'top-center',
  footer,
}) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const posClass =
    POSITION_CLASSES[position] || POSITION_CLASSES['top-center'];

  const handleDownload = async () => {
    if (!src) return;

    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `brand-preview-${Date.now()}.png`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Unable to download preview:', error);
      window.open(src, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/40">

      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-all duration-300 group-hover:bg-violet-100">
            <Sparkles size={19} />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-800">
              Brand Preview
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Your branded visual appearance
            </p>
          </div>
        </div>

        {src && !imageError && (
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-violet-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-lg active:scale-95"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Download</span>
          </button>
        )}
      </div>

      {/* Preview Area */}
      <div className="bg-gradient-to-br from-slate-50 via-white to-violet-50/50 p-3 sm:p-5">
        {src && !imageError ? (
          <div className="relative mx-auto w-full max-w-[650px] overflow-hidden rounded-xl bg-white shadow-lg shadow-slate-200/70 transition-shadow duration-300 group-hover:shadow-xl">

            {!imageLoaded && (
              <div className="absolute inset-0 z-10 flex min-h-48 items-center justify-center bg-slate-100">
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <ImageIcon size={25} />
                  <span className="text-xs">Loading preview...</span>
                </div>
              </div>
            )}

            <img
              src={src}
              alt="Brand preview"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
              className={`block h-auto w-full transition-all duration-500 ${
                imageLoaded
                  ? 'scale-100 opacity-100'
                  : 'scale-[1.02] opacity-0'
              }`}
            />

            {text && (
              <div
                className={`pointer-events-none absolute inset-0 flex p-5 sm:p-7 ${posClass}`}
              >
                <div className="max-w-full break-words text-2xl font-bold leading-tight text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.6)] sm:text-3xl">
                  {text}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
              <ImageIcon size={25} />
            </div>

            <h4 className="text-sm font-bold text-slate-800">
              Preview unavailable
            </h4>

            <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
              The brand image could not be loaded. Please check the image source.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      {footer && (
        <div className="flex items-center gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:px-5">
          <div className="h-2 w-2 shrink-0 rounded-full bg-violet-500" />
          <p className="text-xs leading-5 text-slate-500">
            {footer}
          </p>
        </div>
      )}
    </div>
  );
}
