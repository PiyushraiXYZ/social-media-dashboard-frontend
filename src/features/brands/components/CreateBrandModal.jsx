import { useState } from 'react';
import { Building2, AlignLeft, Sparkles, Plus } from 'lucide-react';

import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useCreateBrandMutation } from '../api.js';

const fieldBase =
  'w-full rounded-xl border bg-white/80 text-sm text-slate-800 outline-none transition-all duration-200 ' +
  'placeholder:text-slate-400 hover:border-blue-300 hover:bg-white ' +
  'focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

const iconBase =
  'pointer-events-none absolute left-3.5 text-slate-400 transition-colors group-focus-within:text-blue-600 group-hover:text-blue-500';

function getInitials(value) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getCreateBrandErrorMessage(error) {
  const detail = error?.data?.detail || error?.data?.message || error?.error || '';
  const message = typeof detail === 'string' ? detail : JSON.stringify(detail);

  if (/uq_brands_slug|uniqueviolation|duplicate key value|slug.*already exists/i.test(message)) {
    return 'This brand name is already in use by another user. Please choose a different name.';
  }

  return message || 'Failed to create brand';
}

export function CreateBrandModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [touched, setTouched] = useState(false);

  const [createBrand, { isLoading }] = useCreateBrandMutation();

  const trimmedName = name.trim();
  const nameInvalid = touched && trimmedName.length < 2;
  const initials = getInitials(name);

  const reset = () => {
    setName('');
    setDescription('');
    setFeedback(null);
    setTouched(false);
  };

  const handleClose = () => {
    if (isLoading) return;
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    setFeedback(null);
    setTouched(true);

    if (!trimmedName || trimmedName.length < 2) {
      setFeedback({
        tone: 'danger',
        message: 'Brand name required (min 2 chars)',
      });
      return;
    }

    try {
      const res = await createBrand({
        name: trimmedName,
        description: description.trim() || null,
      }).unwrap();

      setFeedback({ tone: 'success', message: 'Brand created ✅' });
      onCreated?.(res);
      setTimeout(() => {
        reset();
        onClose();
      }, 800);
    } catch (err) {
      setFeedback({
        tone: 'danger',
        message: getCreateBrandErrorMessage(err),
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create a new brand"
      footer={
        <div className="flex w-full items-center justify-end gap-2.5">
          <Button
            variant="ghost"
            onClick={handleClose}
            disabled={isLoading}
            className="!rounded-xl transition-all duration-200 hover:!bg-slate-100 hover:!text-slate-900 active:scale-[0.98]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            loading={isLoading}
            disabled={isLoading}
            className="group flex items-center gap-1.5 !rounded-xl !bg-gradient-to-r !from-blue-600 !to-indigo-600 !font-semibold !text-white !shadow-lg !shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 hover:!shadow-xl hover:!shadow-blue-600/35 hover:brightness-110 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {isLoading ? (
              'Creating...'
            ) : (
              <>
                <Plus
                  size={16}
                  className="transition-transform duration-200 group-hover:rotate-90"
                />
                Create brand
              </>
            )}
          </Button>
        </div>
      }
    >
      <div className="brand-modal-enter space-y-4">
        {/* Intro + live preview */}
        <div className="group flex items-center gap-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-indigo-50/60 p-3.5 transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-900/5">
          <div
            className={[
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold transition-all duration-300 group-hover:scale-105',
              initials
                ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25'
                : 'border border-dashed border-blue-300 bg-white text-blue-400',
            ].join(' ')}
          >
            {initials ? (
              <span key={initials} className="brand-pop">
                {initials}
              </span>
            ) : (
              <Sparkles size={20} />
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {trimmedName || 'Your new brand'}
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-500">
              Each brand gets its own workspace: separate social accounts,
              posts, calendar and analytics.
            </p>
          </div>
        </div>

        {/* Brand name */}
        <div>
          <label
            htmlFor="brand-name"
            className="mb-1.5 block text-[13px] font-semibold text-slate-800"
          >
            Brand name
          </label>
          <div className="group relative">
            <Building2 size={17} className={[iconBase, 'top-1/2 -translate-y-1/2'].join(' ')} />
            <input
              id="brand-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Shilsha Technologies"
              disabled={isLoading}
              autoFocus
              aria-invalid={nameInvalid}
              className={[
                fieldBase,
                'h-11 pl-10 pr-4',
                nameInvalid ? 'border-red-400' : 'border-slate-200',
              ].join(' ')}
            />
          </div>
          {nameInvalid && (
            <p className="brand-drop mt-1 text-xs text-red-600">
              Brand name required (min 2 chars)
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="brand-description"
            className="mb-1.5 flex items-center justify-between text-[13px] font-semibold text-slate-800"
          >
            Description
            <span className="text-xs font-normal text-slate-400">Optional</span>
          </label>
          <div className="group relative">
            <AlignLeft size={17} className={[iconBase, 'top-3'].join(' ')} />
            <textarea
              id="brand-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tech education platform for developers"
              disabled={isLoading}
              className={[
                fieldBase,
                'resize-none border-slate-200 py-2.5 pl-10 pr-4 leading-6',
              ].join(' ')}
            />
          </div>
        </div>

        {feedback && (
          <div className="brand-drop">
            <Alert tone={feedback.tone}>{feedback.message}</Alert>
          </div>
        )}
      </div>

      <style>{`
        .brand-modal-enter { animation: brandEnter 0.3s ease-out both; }
        .brand-drop { animation: brandDrop 0.25s ease-out both; }
        .brand-pop { display: inline-block; animation: brandPop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) both; }

        @keyframes brandEnter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes brandDrop {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes brandPop {
          from { opacity: 0; transform: scale(0.6); }
          to { opacity: 1; transform: scale(1); }
        }

        @media (prefers-reduced-motion: reduce) {
          .brand-modal-enter, .brand-drop, .brand-pop { animation: none; }
        }
      `}</style>
    </Modal>
  );
}
