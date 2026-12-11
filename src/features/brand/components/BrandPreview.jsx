
import { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import html2canvas from 'html2canvas';
import {
  Move,
  RotateCcw,
  Check,
  Download,
  Image as ImageIcon,
  Sparkles,
  SlidersHorizontal,
  Maximize2,
} from 'lucide-react';

import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { setProfile } from '../brandSlice.js';
import { TemplateSelector } from './TemplateSelector.jsx';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';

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

const DEFAULT_TEMPLATE = {
  id: 'default',
  name: 'Default',
  bg: 'from-indigo-600 via-purple-700 to-slate-900',
  bgImage: null,
  emoji: null,
  overlayPos: 'bottom-center',
  overlayColor: '#ffffff',
  logoPos: { x: 4, y: 4 },
};

const panelClass =
  'rounded-2xl border border-slate-200/80 bg-white p-4 ' +
  'shadow-sm transition-all duration-300 hover:border-violet-200 ' +
  'hover:shadow-lg hover:shadow-violet-100/40';

function AdjustmentPanel({
  title,
  icon: Icon,
  changed,
  onReset,
  onSave,
  children,
}) {
  return (
    <div className={`${panelClass} group`}>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-colors group-hover:bg-violet-100">
            <Icon size={17} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">{title}</h4>
            <p className="text-[11px] text-slate-400">Fine-tune appearance</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          title={`Reset ${title}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all hover:bg-slate-100 hover:text-violet-600 active:scale-95"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      <div className="space-y-4">{children}</div>

      {changed && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/80 px-3 py-2.5 animate-in fade-in duration-200">
          <span className="text-xs font-medium text-amber-700">
            Unsaved changes
          </span>
          <Button size="sm" onClick={onSave}>
            <Check size={13} />
            Save changes
          </Button>
        </div>
      )}
    </div>
  );
}

function RangeControl({ label, value, min, max, unit = '', onChange }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-600">
          {label}
        </label>
        <span className="rounded-md bg-violet-50 px-2 py-1 text-[11px] font-bold tabular-nums text-violet-700">
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={onChange}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-violet-600"
      />
    </div>
  );
}

export function BrandPreview() {
  const dispatch = useDispatch();

  const profile = useSelector((s) => s.brand.profile);
  const footerUrl = useSelector((s) => s.brand.footer_url);
  const overlay = useSelector((s) => s.brand.overlay);
  const appliedTemplate = useSelector((s) => s.brand.appliedTemplate);

  const activeTemplate = appliedTemplate || DEFAULT_TEMPLATE;

  const logoUrl = profile.logo_url;
  const overlayText = overlay?.text || '';
  const overlayPosition = overlay?.position || 'top-center';
  const overlayTextSize = Number(overlay?.text_size) || 40;
  const overlayColor = overlay?.color || '#ffffff';

  const positionClass =
    POSITION_CLASSES[overlayPosition] || POSITION_CLASSES['top-center'];

  const [logoSize, setLogoSize] = useState(profile.logo_size || 60);
  const [logoX, setLogoX] = useState(profile.logo_position_x ?? 4);
  const [logoY, setLogoY] = useState(profile.logo_position_y ?? 4);

  const [footerHeight, setFooterHeight] = useState(profile.footer_height ?? 60);
  const [footerWidth, setFooterWidth] = useState(profile.footer_width ?? 100);
  const [footerX, setFooterX] = useState(profile.footer_position_x ?? 0);
  const [footerY, setFooterY] = useState(profile.footer_position_y ?? 0);

  const containerRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [logoChanged, setLogoChanged] = useState(false);
  const [footerChanged, setFooterChanged] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (appliedTemplate) {
      setLogoX(profile.logo_position_x ?? 4);
      setLogoY(profile.logo_position_y ?? 4);
      setFooterX(profile.footer_position_x ?? 0);
      setFooterY(profile.footer_position_y ?? 0);
    }
  }, [appliedTemplate, profile]);

  const handleMouseDown = (e) => {
    if (!logoUrl || !containerRef.current) return;

    e.preventDefault();
    setDragging(true);

    const rect = containerRef.current.getBoundingClientRect();

    const currentLogoX = (logoX / 100) * rect.width;
    const currentLogoY = (logoY / 100) * rect.height;

    setDragOffset({
      x: e.clientX - rect.left - currentLogoX,
      y: e.clientY - rect.top - currentLogoY,
    });
  };

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();

      const rawX = e.clientX - rect.left - dragOffset.x;
      const rawY = e.clientY - rect.top - dragOffset.y;

      setLogoX(Math.round(Math.max(0, Math.min(100, (rawX / rect.width) * 100))));
      setLogoY(Math.round(Math.max(0, Math.min(100, (rawY / rect.height) * 100))));
      setLogoChanged(true);
    };

    const handleUp = () => setDragging(false);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [dragging, dragOffset]);

  const handleResetLogo = () => {
    setLogoSize(60);
    setLogoX(4);
    setLogoY(4);
    setLogoChanged(false);
  };

  const handleResetFooter = () => {
    setFooterHeight(60);
    setFooterWidth(100);
    setFooterX(0);
    setFooterY(0);
    setFooterChanged(false);
  };

  const handleSaveLogo = () => {
    dispatch(setProfile({
      logo_size: logoSize,
      logo_position_x: logoX,
      logo_position_y: logoY,
    }));
    setLogoChanged(false);
  };

  const handleSaveFooter = () => {
    dispatch(setProfile({
      footer_height: footerHeight,
      footer_width: footerWidth,
      footer_position_x: footerX,
      footer_position_y: footerY,
    }));
    setFooterChanged(false);
  };

  const handleDownload = async () => {
    if (!containerRef.current) return;

    setDownloading(true);

    try {
      const canvas = await html2canvas(containerRef.current, {
        backgroundColor: null,
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        ignoreElements: (element) =>
          element.hasAttribute('data-html2canvas-ignore'),
      });

      canvas.toBlob((blob) => {
        if (!blob) {
          setDownloading(false);
          return;
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `brand-preview-${Date.now()}.png`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
        setDownloading(false);
      }, 'image/png', 0.95);
    } catch (err) {
      console.error('Download failed:', err);
      setDownloading(false);
    }
  };

  const hasLogo = Boolean(logoUrl);
  const hasFooter = Boolean(footerUrl);
  const hasOverlay = Boolean(overlayText);
  const hasAnything = hasLogo || hasFooter || hasOverlay || appliedTemplate;

  return (
    <div className="brand-editor space-y-5">

      {/* Template Gallery */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Sparkles size={19} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Quick templates
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Choose a design for your brand
              </p>
            </div>
          </div>

          <span className="max-w-[110px] truncate rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-[11px] font-bold text-violet-700">
            {activeTemplate.name}
          </span>
        </div>

        <TemplateSelector />
      </section>

      {/* Preview Canvas */}
      {!hasAnything ? (
        <div className="rounded-2xl border border-dashed border-violet-200 bg-gradient-to-br from-violet-50/70 to-white p-8 text-center sm:p-12">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-violet-500 shadow-md shadow-violet-100">
            <ImageIcon size={27} />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Your brand canvas is ready
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
            Upload a logo, add a footer or choose a template to start creating your branded design.
          </p>
        </div>
      ) : (
        <div className="space-y-5">

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <ImageIcon size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Live Preview
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Your branded design
                  </p>
                </div>
              </div>

              <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Live canvas
              </span>
            </div>

            <div className="p-3 sm:p-5">
              <div
                ref={containerRef}
                className={`relative mx-auto aspect-square w-full max-w-[620px] select-none overflow-hidden rounded-xl bg-white shadow-xl shadow-slate-300/40 ${
                  !activeTemplate.bgImage
                    ? `bg-gradient-to-br ${activeTemplate.bg}`
                    : ''
                }`}
                style={
                  activeTemplate.bgImage
                    ? {
                        backgroundImage: `url(${activeTemplate.bgImage})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                      }
                    : {}
                }
              >
                {activeTemplate.bgImage && (
                  <div className="absolute inset-0 bg-black/40" />
                )}

                {activeTemplate.emoji && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span
                      style={{
                        fontSize: 'min(180px, 30vw)',
                        lineHeight: 1,
                        opacity: 0.85,
                        filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.5))',
                      }}
                    >
                      {activeTemplate.emoji}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  data-html2canvas-ignore="true"
                  onClick={handleDownload}
                  disabled={downloading}
                  aria-busy={downloading || undefined}
                  className="absolute right-3 top-3 z-20 inline-flex items-center gap-2 rounded-xl bg-slate-950/85 px-4 py-2.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-xl active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Download as PNG"
                >
                  {downloading ? (
                    <Spinner size={14} />
                  ) : (
                    <Download size={14} />
                  )}
                  {downloading ? 'Saving...' : 'Download'}
                </button>

                {hasLogo && (
                  <div
                    onMouseDown={handleMouseDown}
                    className={`absolute z-10 cursor-move rounded-lg transition-shadow ${
                      dragging
                        ? 'ring-2 ring-violet-400 shadow-2xl'
                        : 'hover:ring-2 hover:ring-violet-300'
                    }`}
                    style={{
                      left: `${logoX}%`,
                      top: `${logoY}%`,
                      width: `${logoSize}px`,
                      touchAction: 'none',
                    }}
                  >
                    <img
                      src={logoUrl}
                      alt="Logo"
                      draggable={false}
                      className="pointer-events-none block h-auto w-full select-none drop-shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />

                    <div className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-violet-600 text-white shadow-md">
                      <Move size={11} />
                    </div>
                  </div>
                )}

                {hasOverlay && (
                  <div
                    className={`pointer-events-none absolute inset-0 flex p-6 ${positionClass}`}
                  >
                    <div
                      className="text-center font-bold drop-shadow-lg"
                      style={{
                        fontSize: `${overlayTextSize}px`,
                        lineHeight: 1.1,
                        color: overlayColor,
                      }}
                    >
                      {overlayText}
                    </div>
                  </div>
                )}

                {hasFooter && footerHeight > 0 && (
                  <div
                    className="absolute overflow-hidden bg-black/40 backdrop-blur-sm"
                    style={{
                      left: `${footerX}%`,
                      bottom: `${footerY}%`,
                      width: `${footerWidth}%`,
                      height: `${footerHeight}px`,
                    }}
                  >
                    <img
                      src={footerUrl}
                      alt="Footer"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  </div>
                )}

                {dragging && (
                  <div className="pointer-events-none absolute inset-0 bg-violet-500/5" />
                )}

                <div
                  data-html2canvas-ignore="true"
                  className="absolute bottom-3 right-3 rounded-lg border border-white/20 bg-slate-950/75 px-3 py-1.5 text-[10px] font-medium text-white shadow-lg backdrop-blur-md"
                >
                  <Move size={11} className="mr-1 inline" />
                  Drag logo to reposition
                </div>
              </div>
            </div>
          </div>

          {/* Adjustment Panels */}
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <SlidersHorizontal size={17} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Design adjustments
              </h3>
              <p className="text-[11px] text-slate-500">
                Fine-tune your branding elements
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {hasLogo && (
              <AdjustmentPanel
                title="Logo settings"
                icon={ImageIcon}
                changed={logoChanged}
                onReset={handleResetLogo}
                onSave={handleSaveLogo}
              >
                <RangeControl
                  label="Logo size"
                  value={logoSize}
                  min={20}
                  max={300}
                  unit="px"
                  onChange={(e) => {
                    setLogoSize(Number(e.target.value));
                    setLogoChanged(true);
                  }}
                />

                <div className="grid grid-cols-2 gap-3">
                  <RangeControl
                    label="Horizontal (X)"
                    value={logoX}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(e) => {
                      setLogoX(Number(e.target.value));
                      setLogoChanged(true);
                    }}
                  />
                  <RangeControl
                    label="Vertical (Y)"
                    value={logoY}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(e) => {
                      setLogoY(Number(e.target.value));
                      setLogoChanged(true);
                    }}
                  />
                </div>
              </AdjustmentPanel>
            )}

            {hasFooter && (
              <AdjustmentPanel
                title="Footer settings"
                icon={Maximize2}
                changed={footerChanged}
                onReset={handleResetFooter}
                onSave={handleSaveFooter}
              >
                <RangeControl
                  label="Footer height"
                  value={footerHeight}
                  min={0}
                  max={200}
                  unit="px"
                  onChange={(e) => {
                    setFooterHeight(Number(e.target.value));
                    setFooterChanged(true);
                  }}
                />

                <RangeControl
                  label="Footer width"
                  value={footerWidth}
                  min={20}
                  max={100}
                  unit="%"
                  onChange={(e) => {
                    setFooterWidth(Number(e.target.value));
                    setFooterChanged(true);
                  }}
                />

                <div className="grid grid-cols-2 gap-3">
                  <RangeControl
                    label="Horizontal (X)"
                    value={footerX}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(e) => {
                      setFooterX(Number(e.target.value));
                      setFooterChanged(true);
                    }}
                  />
                  <RangeControl
                    label="Vertical (Y)"
                    value={footerY}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(e) => {
                      setFooterY(Number(e.target.value));
                      setFooterChanged(true);
                    }}
                  />
                </div>
              </AdjustmentPanel>
            )}
          </div>
        </div>
      )}

      <style>{`
        .brand-editor {
          animation: editorEnter .45s ease-out both;
        }

        @keyframes editorEnter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .brand-editor input[type="range"] {
          transition: opacity .2s ease;
        }

        .brand-editor input[type="range"]:hover {
          opacity: .8;
        }

        @media (prefers-reduced-motion: reduce) {
          .brand-editor,
          .brand-editor * {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
