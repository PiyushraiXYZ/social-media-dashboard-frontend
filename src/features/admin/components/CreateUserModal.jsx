import { useState } from 'react';
import {
  Mail,
  UserPlus,
  Plus,
} from 'lucide-react';

import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useCreateManagedUserMutation } from '../api.js';

const fieldBase =
  'h-11 w-full rounded-xl border bg-white/80 pl-10 text-sm text-slate-800 outline-none transition-all duration-200 ' +
  'placeholder:text-slate-400 hover:border-blue-300 hover:bg-white ' +
  'focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

const iconBase =
  'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600 group-hover:text-blue-500';

const labelBase = 'mb-1.5 block text-[13px] font-semibold text-slate-800';

const primaryBtn =
  'group flex items-center gap-1.5 !rounded-xl !bg-gradient-to-r !from-blue-600 !to-indigo-600 !font-semibold !text-white !shadow-lg !shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 hover:!shadow-xl hover:!shadow-blue-600/35 hover:brightness-110 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

const ghostBtn =
  '!rounded-xl transition-all duration-200 hover:!bg-slate-100 hover:!text-slate-900 active:scale-[0.98]';

export function CreateUserModal({ open, onClose }) {
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [createdInfo, setCreatedInfo] = useState(null);

  const [createUser, { isLoading }] = useCreateManagedUserMutation();


  const reset = () => {
    setEmail('');
    setFeedback(null);
    setCreatedInfo(null);
  };

  const handleClose = () => {
    if (isLoading) return;
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    setFeedback(null);
    setCreatedInfo(null);

    if (!email.trim()) {
      setFeedback({ tone: 'danger', message: 'Email required' });
      return;
    }
    if (!email.includes('@')) {
      setFeedback({ tone: 'danger', message: 'Invalid email' });
      return;
    }

    try {
      const res = await createUser({
        email: email.trim().toLowerCase(),
      }).unwrap();

      setCreatedInfo({
        email: res.email,
        userId: res.user_id,
      });

      setFeedback({
        tone: 'success',
        message: 'User account created. A temporary password was emailed to the registered address.',
      });
    } catch (err) {
      const message =
        err?.data?.detail || err?.error || 'Failed to create user. Try again.';
      setFeedback({ tone: 'danger', message });
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create managed user"
      footer={
        createdInfo ? (
          <div className="flex w-full items-center justify-end gap-2.5">
            <Button variant="ghost" onClick={handleClose} className={ghostBtn}>
              Close
            </Button>
            <Button
              onClick={() => {
                reset();
                // Keep modal open for creating another
              }}
              className={primaryBtn}
            >
              <Plus
                size={16}
                className="transition-transform duration-200 group-hover:rotate-90"
              />
              Create another
            </Button>
          </div>
        ) : (
          <div className="flex w-full items-center justify-end gap-2.5">
            <Button
              variant="ghost"
              onClick={handleClose}
              disabled={isLoading}
              className={ghostBtn}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              loading={isLoading}
              disabled={isLoading}
              className={primaryBtn}
            >
              {isLoading ? (
                'Creating...'
              ) : (
                <>
                  <UserPlus
                    size={16}
                    className="transition-transform duration-200 group-hover:scale-110"
                  />
                  Create user
                </>
              )}
            </Button>
          </div>
        )
      }
    >
      {!createdInfo ? (
        <div className="user-enter space-y-4">
          {/* Intro */}
          <div className="group flex items-start gap-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-indigo-50/60 p-3.5 transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-900/5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
              <UserPlus size={19} />
            </div>
            <p className="text-xs leading-5 text-slate-600">
              This user will be linked to your admin account. They will receive a temporary password by email and set a permanent password on first sign in.
            </p>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="user-email" className={labelBase}>
              Email
            </label>
            <div className="group relative">
              <Mail size={17} className={iconBase} />
              <input
                id="user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="user@company.com"
                disabled={isLoading}
                autoFocus
                autoComplete="off"
                className={[fieldBase, 'border-slate-200 pr-4'].join(' ')}
              />
            </div>
          </div>

          {feedback && (
            <div className="user-drop">
              <Alert tone={feedback.tone}>{feedback.message}</Alert>
            </div>
          )}
        </div>
      ) : (
        <div className="user-enter space-y-4">
          <div className="user-drop">
            <Alert tone="success" title="User created successfully ✅">
              A temporary password was emailed to {createdInfo.email}.
            </Alert>
          </div>

        </div>
      )}

      <style>{`
        .user-enter { animation: userEnter 0.3s ease-out both; }
        .user-drop { animation: userDrop 0.25s ease-out both; }

        @keyframes userEnter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes userDrop {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .user-enter, .user-drop { animation: none; }
        }
      `}</style>
    </Modal>
  );
}
