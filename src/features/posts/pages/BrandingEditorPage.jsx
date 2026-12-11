import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useGetPostQuery } from '../api.js';
import { useUpdateOverlayMutation } from '../../brand/api.js';
import { setOverlay } from '../../brand/brandSlice.js';
import { PATHS } from '../../../routes/routePaths.js';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';

const POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'center-left',
  'center',
  'center-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

const POSITION_LABELS = {
  'top-left': 'Top left',
  'top-center': 'Top center',
  'top-right': 'Top right',
  'center-left': 'Middle left',
  center: 'Center',
  'center-right': 'Middle right',
  'bottom-left': 'Bottom left',
  'bottom-center': 'Bottom center',
  'bottom-right': 'Bottom right',
};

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

export function BrandingEditorPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Brand profile (logo + footer come from here)
  const profile = useSelector((s) => s.brand.profile);
  const footerUrl = useSelector((s) => s.brand.footer_url);
  const overlay = useSelector((s) => s.brand.overlay);

  const logoUrl = profile.logo_url;

  // Load post
  const { data: post, isLoading } = useGetPostQuery(postId);

  // Overlay update mutation
  const [updateOverlay, { isLoading: savingOverlay }] = useUpdateOverlayMutation();

  // Local overlay state
  const [overlayText, setOverlayText] = useState(overlay?.text || '');
  const [overlayPosition, setOverlayPosition] = useState(
    overlay?.position || 'top-center'
  );
  const [overlaySize, setOverlaySize] = useState(
    overlay?.text_size || 40
  );

  const [feedback, setFeedback] = useState(null);

  // Sync from Redux on load
  useEffect(() => {
    if (overlay) {
      setOverlayText(overlay.text || '');
      setOverlayPosition(overlay.position || 'top-center');
      setOverlaySize(overlay.text_size || 40);
    }
  }, [overlay]);

  // Post media
  const postMediaUrl = post?.media_url || post?.image_url;

  const positionClass = POSITION_CLASSES[overlayPosition] || POSITION_CLASSES['top-center'];

  const handleSaveOverlay = async () => {
    setFeedback(null);
    try {
      const res = await updateOverlay({
        text: overlayText,
        position: overlayPosition,
        text_size: Number(overlaySize) || 40,
      }).unwrap();

      // Sync to Redux
      dispatch(
        setOverlay({
          text: res.overlay_text || overlayText,
          position: res.overlay_position || overlayPosition,
          text_size: res.overlay_text_size || Number(overlaySize),
        })
      );

      setFeedback({
        tone: 'success',
        message: 'Your changes have been saved.',
      });
    } catch {
      setFeedback({
        tone: 'danger',
        message: 'We couldn’t save your changes. Please try again.',
      });
    }
  };

  const handleReset = () => {
    setOverlayText(overlay?.text || '');
    setOverlayPosition(overlay?.position || 'top-center');
    setOverlaySize(overlay?.text_size || 40);
    setFeedback(null);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700">Post design</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Customize your post image</h1>
          <p className="mt-1 text-sm text-slate-500">Add a message to your image and choose where it appears.</p>
        </div>
        <Button variant="ghost" onClick={() => navigate(`/posts/${postId}/edit`)}>
          Back to editor
        </Button>
      </div>

      {feedback && (
        <div className="mb-4">
          <Alert tone={feedback.tone}>{feedback.message}</Alert>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {/* ─── LEFT: Live Preview ─── */}
        <div className="lg:col-span-2">
          <Card
            title="Live preview"
            subtitle="See how your image will look with your changes."
            className="border-indigo-100"
          >
            {isLoading && (
              <div className="flex items-center gap-2 text-sm text-slate-500"><Spinner size={14} />Loading preview…</div>
            )}

            {!isLoading && !postMediaUrl && (
              <Alert tone="info" title="No media">
                This post has no image. Branding is only available for
                image posts.
              </Alert>
            )}

            {postMediaUrl && (
              <div className="space-y-4">
                {/* Live preview canvas */}
                <div className="rounded-xl bg-gradient-to-br from-indigo-100 via-slate-100 to-violet-100 p-1">
                <div className="relative w-full overflow-hidden rounded-lg border border-white bg-slate-900">
                  {/* Base image */}
                  <img
                    src={postMediaUrl}
                    alt="Post image preview"
                    className="block w-full"
                  />

                  {/* Logo overlay (top-left) */}
                  {logoUrl && (
                    <img
                      src={logoUrl}
                      alt="logo"
                      className="absolute left-4 top-4 h-10 w-auto object-contain drop-shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}

                  {/* Custom text overlay */}
                  {overlayText && (
                    <div
                      className={`pointer-events-none absolute inset-0 flex p-8 ${positionClass}`}
                    >
                      <div
                        className="text-center font-bold text-white drop-shadow-lg"
                        style={{
                          fontSize: `${overlaySize}px`,
                          lineHeight: 1.1,
                        }}
                      >
                        {overlayText}
                      </div>
                    </div>
                  )}

                  {/* Footer overlay (bottom) */}
                  {footerUrl && (
                    <div className="absolute bottom-0 left-0 right-0">
                      <img
                        src={footerUrl}
                        alt="footer"
                        className="h-12 w-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={handleReset}
                  >
                    Reset changes
                  </Button>
                </div>
              </div>
            )}
          </Card>

        </div>

        {/* ─── RIGHT: Overlay Controls Only ─── */}
        <div className="space-y-3 self-start lg:sticky lg:top-4">
          <Card title="Image text" subtitle="Add a short message to your image." className="border-indigo-100">
            <div className="space-y-3">
              {/* Text input */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Message
                </label>
                <input
                  type="text"
                  className="input"
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="e.g. Build. Learn. Grow."
                />
              </div>

              {/* Position */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Placement
                </label>
                <select
                  className="input"
                  value={overlayPosition}
                  onChange={(e) => setOverlayPosition(e.target.value)}
                >
                  {POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {POSITION_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message size */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Message size (px)
                </label>
                <input
                  type="number"
                  className="input"
                  min={10}
                  max={120}
                  aria-label="Message size in pixels"
                  value={overlaySize}
                  onChange={(e) => setOverlaySize(e.target.value)}
                />
              </div>

              {/* Save */}
              <div className="flex gap-2">
                <Button
                  onClick={handleSaveOverlay}
                  loading={savingOverlay}
                  disabled={savingOverlay}
                  className="flex-1 justify-center"
                >
                  {savingOverlay ? 'Saving…' : 'Save changes'}
                </Button>
                <Button variant="ghost" onClick={handleReset}>
                  Reset
                </Button>
              </div>

            </div>
          </Card>
          <div className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2.5 text-sm text-indigo-900">
            Your logo and footer are managed in{' '}
            <button className="font-semibold underline underline-offset-2" onClick={() => navigate(PATHS.brandSettings)}>
              Brand settings
            </button>.
          </div>
        </div>
      </div>
    </>
  );
}
