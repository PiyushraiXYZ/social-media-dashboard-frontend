import { useState } from 'react';
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Wand2,
  Copy,
  Check,
  UserPlus,
  Plus,
  Info,
  TriangleAlert,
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

const PASSWORD_CHARS =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';

function generatePassword(length = 12) {
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => PASSWORD_CHARS[v % PASSWORD_CHARS.length]).join('');
}

function getStrength(pw = '') {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return pw ? Math.max(score, 1) : 0;
}

const STRENGTH_META = [
  { label: '', bar: 'bg-slate-200', text: 'text-slate-400' },
  { label: 'Weak', bar: 'bg-red-400', text: 'text-red-500' },
  { label: 'Fair', bar: 'bg-amber-400', text: 'text-amber-500' },
  { label: 'Good', bar: 'bg-blue-500', text: 'text-blue-600' },
  { label: 'Strong', bar: 'bg-emerald-500', text: 'text-emerald-600' },
];

function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable, ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className={[
        'flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all duration-200 active:scale-95',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
        copied
          ? 'bg-emerald-50 text-emerald-600'
          : 'text-slate-500 hover:bg-blue-50 hover:text-blue-600',
      ].join(' ')}
    >
      {copied ? <Check size={14} strokeWidth={3} /> : <Copy size={14} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function CredentialRow({ icon: Icon, label, value, copyable = true, mono = true }) {
  return (
    <div className="group flex items-center gap-3 rounded-xl border border-transparent bg-white px-3 py-2.5 shadow-sm shadow-slate-900/5 transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-900/5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-transform duration-200 group-hover:scale-105">
        <Icon size={17} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p
          className={[
            'truncate text-sm font-semibold text-slate-800',
            mono ? 'font-mono' : '',
          ].join(' ')}
        >
          {value}
        </p>
      </div>
      {copyable && <CopyButton text={String(value)} label={label} />}
    </div>
  );
}

export function CreateUserModal({ open, onClose }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [createdInfo, setCreatedInfo] = useState(null);

  const [createUser, { isLoading }] = useCreateManagedUserMutation();

  const strength = getStrength(password);
  const strengthMeta = STRENGTH_META[strength];

  const reset = () => {
    setEmail('');
    setPassword('');
    setShowPassword(true);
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
    if (!password || password.length < 8) {
      setFeedback({
        tone: 'danger',
        message: 'Password must be at least 8 characters',
      });
      return;
    }

    try {
      const res = await createUser({
        email: email.trim().toLowerCase(),
        password,
      }).unwrap();

      setCreatedInfo({
        email: res.email,
        userId: res.user_id,
        password: res.password || password, // backend returns same password in response
      });

      setFeedback({
        tone: 'success',
        message: 'User created successfully ✅',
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
              This user will be linked to your admin account. Share the
              credentials with them securely. They can log in and start using
              SocialDesk immediately.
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

          {/* Password */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="user-password" className="text-[13px] font-semibold text-slate-800">
                Password
              </label>
              {strength > 0 && (
                <span className={['text-xs font-semibold', strengthMeta.text].join(' ')}>
                  {strengthMeta.label}
                </span>
              )}
            </div>

            <div className="group relative">
              <LockKeyhole size={17} className={iconBase} />
              <input
                id="user-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Min 8 characters"
                disabled={isLoading}
                autoComplete="new-password"
                className={[fieldBase, 'border-slate-200 pr-[5.5rem]'].join(' ')}
              />

              {password && (
                <span className="pointer-events-none absolute inset-x-3 bottom-[3px] flex gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className={[
                        'h-[3px] flex-1 rounded-full transition-all duration-300',
                        i <= strength ? strengthMeta.bar : 'bg-slate-200',
                      ].join(' ')}
                    />
                  ))}
                </span>
              )}

              <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setPassword(generatePassword())}
                  disabled={isLoading}
                  aria-label="Generate a strong password"
                  title="Generate password"
                  className="group/gen rounded-lg p-1.5 text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
                >
                  <Wand2
                    size={17}
                    className="transition-transform duration-200 group-hover/gen:rotate-12 group-hover/gen:scale-110"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="rounded-lg p-1.5 text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          </div>

          {/* Tip */}
          <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-500 transition-colors duration-200 hover:bg-slate-100/80">
            <Info size={15} className="mt-0.5 shrink-0 text-blue-500" />
            <p>
              Save this password. You'll need to share it with the user, and
              they can change it after logging in.
            </p>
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
              Share these credentials with your new user securely.
            </Alert>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-2.5">
            <CredentialRow icon={Mail} label="Email" value={createdInfo.email} mono={false} />
            <CredentialRow icon={LockKeyhole} label="Password" value={createdInfo.password} />
            <CredentialRow
              icon={UserPlus}
              label="User ID"
              value={`#${createdInfo.userId}`}
              copyable={false}
              mono={false}
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-xs leading-5 text-amber-800">
            <TriangleAlert size={15} className="mt-0.5 shrink-0 text-amber-600" />
            <p>Password won't be shown again after closing this modal.</p>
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