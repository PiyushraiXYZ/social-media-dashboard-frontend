import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';

export function Modal({ open, onClose, title, children, footer, panelClassName = '', contentClassName = '', headerClassName = '', footerClassName = '' }) {
  const titleId = useId();
  useEffect(() => {
    const onEsc = (e) => e.key === 'Escape' && onClose?.();
    if (open) document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal((
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-3 sm:p-4">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={`relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full min-h-0 flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)] ${panelClassName || 'max-w-lg'}`}>
        <header className={`shrink-0 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4 ${headerClassName}`}>
          <h3 id={titleId} className="text-base font-semibold">{title}</h3>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4 ${contentClassName}`}>{children}</div>
        {footer && <footer className={`flex shrink-0 justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-5 ${footerClassName}`}>{footer}</footer>}
      </div>
    </div>
  ), document.body);
}
