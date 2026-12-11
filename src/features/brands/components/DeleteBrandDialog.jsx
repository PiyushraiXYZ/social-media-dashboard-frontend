import { useEffect, useRef } from 'react';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';
export function DeleteBrandDialog({ brand, isDeleting, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    cancelRef.current?.focus();
    return () => previousFocus?.isConnected && previousFocus.focus();
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!isDeleting) onCancel();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...(dialogRef.current?.querySelectorAll('button:not([disabled])') || [])];
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onKeyDown={handleKeyDown}>
      <div className="absolute inset-0 bg-slate-900/50" aria-hidden="true" />
      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-brand-title"
        aria-describedby="delete-brand-description"
        className="relative z-10 w-full max-w-lg rounded-xl bg-white shadow-xl"
      >
        <header className="border-b border-slate-100 px-5 py-4">
          <h2 id="delete-brand-title" className="text-base font-semibold text-slate-900">Delete {brand.name}?</h2>
        </header>
        <div className="space-y-3 px-5 py-4 text-sm text-slate-600">
          <p id="delete-brand-description">This permanently deletes the brand and removes its connected social accounts and their post targets. This action cannot be undone.</p>
        </div>
        <footer className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <button ref={cancelRef} type="button" className="btn btn-ghost" onClick={onCancel} disabled={isDeleting}>Cancel</button>
          <button type="button" aria-label={`Permanently delete ${brand.name}`} aria-busy={isDeleting || undefined} className="btn bg-red-600 text-white hover:bg-red-700" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting && <Spinner size={14} />}{isDeleting ? 'Deleting…' : 'Delete brand permanently'}
          </button>
        </footer>
      </section>
    </div>
  );
}
