
import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useUpdateOverlayMutation } from '../api.js';
import { setOverlay } from '../brandSlice.js';

import {
  Check,
  RotateCcw,
  Type,
  Palette,
  SlidersHorizontal,
  Sun,
  Moon,
  Eye,
  ChevronDown,
  Loader2,
  Pipette,
} from 'lucide-react';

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

const isValidHex = (value) =>
  /^#([0-9A-F]{3}|[0-9A-F]{6})$/i.test(value);

const normalizeHex = (value) => {
  if (!isValidHex(value)) return '#ffffff';

  if (value.length === 4) {
    return (
      '#' +
      value[1] + value[1] +
      value[2] + value[2] +
      value[3] + value[3]
    );
  }

  return value;
};

function getLuminance(hex) {
  const clean = normalizeHex(hex).replace('#', '');

  const rgb = [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16),
  ].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });

  return (
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2]
  );
}

function FieldLabel({ icon: Icon, children, right }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        {Icon && (
          <Icon size={14} className="text-slate-400" />
        )}
        {children}
      </label>

      {right}
    </div>
  );
}

export function BrandingControls() {
  const overlay = useSelector((s) => s.brand.overlay);
  const dispatch = useDispatch();

  const [updateOverlay, { isLoading }] =
    useUpdateOverlayMutation();

  const [feedback, setFeedback] = useState(null);

  const currentColor = normalizeHex(overlay.color || '#ffffff');
  const isLight = getLuminance(currentColor) > 0.6;

  const textSize = Math.min(
    100,
    Math.max(10, Number(overlay.text_size) || 40)
  );

  const positionClass =
    POSITION_CLASSES[overlay.position] ||
    POSITION_CLASSES['bottom-center'];

  const changeColor = (color) => {
    dispatch(setOverlay({ color: normalizeHex(color) }));
  };

  const handleSave = async () => {
    setFeedback(null);

    try {
      await updateOverlay({
        text: overlay.text || '',
        position: overlay.position || 'bottom-center',
        text_size: Number(overlay.text_size) || 40,
        color: currentColor,
      }).unwrap();

      setFeedback({
        tone: 'success',
        message: 'Your branding settings have been saved successfully.',
      });
    } catch (err) {
      setFeedback({
        tone: 'danger',
        message: err?.data?.detail || 'Unable to save branding settings.',
      });
    }
  };

  return (
    <div className="branding-controls">
      <Card title="Overlay text">
        <div className="space-y-5">

          {/* LIVE PREVIEW */}
          <div className="group relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#111827] shadow-lg transition-all duration-300 hover:shadow-xl hover:shadow-indigo-200/30">

            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-transparent to-violet-600/20" />

            <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl transition-transform duration-700 group-hover:scale-125" />

            <div className="absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl" />

            <div className="relative flex min-h-[145px] flex-col">

              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                  <Eye size={14} className="text-indigo-300" />
                  Design preview
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  LIVE
                </span>
              </div>

              <div
                className={`flex min-h-[105px] flex-1 p-5 ${positionClass}`}
              >
                <div
                  className="max-w-full break-words font-bold tracking-tight drop-shadow-lg transition-all duration-200"
                  style={{
                    color: currentColor,
                    fontSize: `clamp(18px, ${Math.min(textSize, 38)}px, 38px)`,
                    lineHeight: 1.2,
                    textShadow: '0 3px 15px rgba(0,0,0,0.35)',
                  }}
                >
                  {overlay.text || 'Preview your text'}
                </div>
              </div>

            </div>
          </div>

          {/* TEXT INPUT */}
          <div>
            <FieldLabel icon={Type}>Overlay text</FieldLabel>

            <div className="relative">
              <input
                type="text"
                value={overlay.text || ''}
                onChange={(e) =>
                  dispatch(setOverlay({ text: e.target.value }))
                }
                placeholder="Build. Learn. Grow."
                maxLength={150}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 pr-14 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />

              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium tabular-nums text-slate-400">
                {(overlay.text || '').length}/150
              </span>
            </div>
          </div>

          {/* POSITION AND SIZE */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div>
              <FieldLabel icon={SlidersHorizontal}>
                Text position
              </FieldLabel>

              <div className="relative">
                <select
                  value={overlay.position || 'bottom-center'}
                  onChange={(e) =>
                    dispatch(setOverlay({ position: e.target.value }))
                  }
                  className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3 pr-9 text-sm font-medium capitalize text-slate-700 outline-none transition-all hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                >
                  {POSITIONS.map((position) => (
                    <option key={position} value={position}>
                      {position.replaceAll('-', ' ')}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>

              {/* Position mini indicator */}
              <div className="mt-2 flex items-center justify-center rounded-lg border border-slate-100 bg-slate-50 p-2">
                <div className="grid h-10 w-16 grid-cols-3 grid-rows-3 gap-1">
                  {POSITIONS.map((position) => (
                    <div
                      key={position}
                      className={`rounded-[3px] transition-all duration-200 ${
                        overlay.position === position
                          ? 'scale-110 bg-indigo-500 shadow-sm shadow-indigo-300'
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="ml-2 text-[10px] font-medium text-slate-500">
                  Position guide
                </span>
              </div>
            </div>

            <div>
              <FieldLabel icon={Type}>
                Font size
                <span className="rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-600">
                  {overlay.text_size || 40}px
                </span>
              </FieldLabel>

              <input
                type="number"
                min="10"
                max="100"
                value={overlay.text_size ?? 40}
                onChange={(e) =>
                  dispatch(setOverlay({ text_size: e.target.value }))
                }
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-700 outline-none transition-all hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />

              <div className="mt-3">
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={Math.min(
                    100,
                    Math.max(10, Number(overlay.text_size) || 40)
                  )}
                  onChange={(e) =>
                    dispatch(setOverlay({ text_size: Number(e.target.value) }))
                  }
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-indigo-600"
                />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>10px</span>
                  <span>100px</span>
                </div>
              </div>
            </div>

          </div>

          {/* COLOR PICKER */}
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/80 p-4">

            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <FieldLabel icon={Palette}>
                  Text color
                </FieldLabel>
                <p className="text-[11px] text-slate-400">
                  Choose a color for your brand text
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-medium text-slate-500">
                {isLight ? (
                  <Sun size={12} className="text-amber-500" />
                ) : (
                  <Moon size={12} className="text-indigo-500" />
                )}
                {isLight ? 'Light' : 'Dark'}
              </span>
            </div>

            {/* COLOR PICKER AND SELECTED COLOR */}
            <div className="flex items-center gap-2">

              <label
                className="group relative grid h-12 w-12 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                title="Choose custom color"
              >
                <span
                  className="absolute inset-1 rounded-lg"
                  style={{ backgroundColor: currentColor }}
                />

                <Pipette
                  size={17}
                  className={`relative z-10 drop-shadow ${
                    isLight ? 'text-slate-700' : 'text-white'
                  }`}
                />

                <input
                  type="color"
                  value={currentColor}
                  onChange={(e) => changeColor(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-label="Choose text color"
                />
              </label>

              <div
                role="img"
                aria-label="Selected text color"
                title="Selected text color"
                className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 shadow-inner transition-colors duration-200"
                style={{ backgroundColor: currentColor }}
              />

              <button
                type="button"
                onClick={() => changeColor('#ffffff')}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 hover:shadow-sm active:scale-95"
                title="Reset color"
              >
                <RotateCcw size={16} />
              </button>
            </div>

          </div>

          {/* FEEDBACK */}
          {feedback && (
            <Alert tone={feedback.tone}>
              {feedback.message}
            </Alert>
          )}

          {/* SAVE BUTTON */}
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Ready to apply?
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                Save your overlay settings.
              </p>
            </div>

            <Button
              onClick={handleSave}
              loading={isLoading}
              disabled={isLoading}
              className="w-full justify-center gap-2 sm:w-auto"
            >
              {isLoading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check size={15} />
                  Apply branding
                </>
              )}
            </Button>
          </div>

        </div>
      </Card>

      {/* Local animations */}
      <style>{`
        .branding-controls input,
        .branding-controls select,
        .branding-controls button {
          -webkit-tap-highlight-color: transparent;
        }

        .branding-controls input[type="range"] {
          accent-color: #6366f1;
        }

        .branding-controls input[type="range"]::-webkit-slider-thumb {
          cursor: pointer;
          transition: box-shadow .2s ease;
        }

        .branding-controls input[type="range"]::-webkit-slider-thumb:hover {
          box-shadow: 0 0 0 5px rgba(99, 102, 241, .12);
        }

        @media (prefers-reduced-motion: reduce) {
          .branding-controls *,
          .branding-controls *::before,
          .branding-controls *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
