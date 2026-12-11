import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Globe,
  ChevronDown,
  Ticket,
  ShieldCheck,
  ArrowRight,
  Check,
} from 'lucide-react';

import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { registerSchema } from '../../../lib/validators.js';
import { useRegisterMutation } from '../api.js';

import {
  setCredentials,
  persistAuth,
  setAuthError,
} from '../authSlice.js';

import { PATHS } from '../../../routes/routePaths.js';

const BROWSER_TIMEZONE =
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'America/New_York', label: 'America/New_York (EST)' },
  { value: 'Europe/London', label: 'Europe/London (GMT)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
];

const fieldBase =
  'h-11 w-full rounded-xl border bg-white/80 pl-10 text-sm text-slate-800 outline-none transition-all duration-200 ' +
  'placeholder:text-slate-400 hover:border-blue-300 hover:bg-white ' +
  'focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15';

const iconBase =
  'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600 group-hover:text-blue-500';

const labelBase = 'text-[13px] font-semibold text-slate-800';

// 0-4 score for the strength bar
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

function PasswordField({
  id,
  label,
  placeholder,
  error,
  registration,
  hint,
  bars,
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex h-[18px] items-center justify-between">
        <label htmlFor={id} className={labelBase}>
          {label}
        </label>
        {hint}
      </div>
      <div className="group relative">
        <LockKeyhole size={17} className={iconBase} />
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder={placeholder}
          aria-invalid={!!error}
          {...registration}
          className={[
            fieldBase,
            'pr-11',
            error ? 'border-red-400' : 'border-slate-200',
          ].join(' ')}
        />
        {bars}
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      timezone: BROWSER_TIMEZONE,
      inviteCode: '',
      keepSignedIn: true,
    },
  });

  const password = watch('password');
  const confirmPassword = watch('confirmPassword');
  const strength = getStrength(password);
  const strengthMeta = STRENGTH_META[strength];
  const passwordsMatch = !!confirmPassword && confirmPassword === password;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await registerUser({
        email: values.email,
        password: values.password,
        timezone: values.timezone,
        role: 'superadmin', // Hardcoded
        inviteCode: values.inviteCode,
      }).unwrap();

      persistAuth(res, values.keepSignedIn);
      dispatch(setCredentials(res));

      // SuperAdmin -> /superadmin dashboard
      navigate(PATHS.superadmin, { replace: true });
    } catch (err) {
      const message =
        err?.data?.detail ||
        err?.error ||
        'Registration failed. Please try again.';
      setServerError(message);
      dispatch(setAuthError(message));
    }
  };

  const hasCustomTz = !TIMEZONES.some((t) => t.value === BROWSER_TIMEZONE);

  return (
    <>
      {/* Full-screen loader */}
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="reg-fade fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-slate-900/60 backdrop-blur-md"
        >
          <div className="relative flex h-20 w-20 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-4 border-white/15" />
            <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-r-blue-400/60 border-t-blue-400" />
            <img src="/socialdesk-full-logo.png" alt="" className="h-11 w-11 rounded-lg object-contain" />
          </div>
          <div className="text-center">
            <p className="text-base font-semibold text-white">Creating your account</p>
            <p className="mt-1 text-sm text-slate-300">Setting up your workspace...</p>
          </div>
        </div>
      )}

      <div className="reg-enter relative w-full">
        {/* Brand (small screens only) */}
        <div className="mb-3 flex items-center justify-center gap-2.5 lg:hidden">
          <img
            src="/socialdesk-full-logo.png"
            alt="SocialDesk by Shilsha Technologies"
            className="h-20 w-20 rounded-lg object-contain transition-transform duration-300 hover:scale-105"
          />
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.25)] backdrop-blur-xl transition-shadow duration-300 hover:shadow-[0_28px_70px_-15px_rgba(30,64,175,0.32)] sm:p-6">
          <div className="mb-3 text-center">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-slate-500 [@media(max-height:680px)]:hidden">
              Set up your SocialDesk workspace in a few seconds.
            </p>
          </div>

          {/* Info banner (one line) */}
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-800 transition-colors duration-200 hover:border-amber-300 hover:bg-amber-50">
            <ShieldCheck size={15} className="shrink-0 text-amber-600" />
            <p>
              Accounts are created as <strong>SuperAdmin</strong> (internal team only).
            </p>
          </div>

          {serverError && (
            <div className="reg-drop mb-3">
              <Alert tone="danger" title="Registration failed">
                {serverError}
              </Alert>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
            {/* Email */}
            <div>
              <label
                htmlFor="reg-email"
                className={[labelBase, 'mb-1.5 block'].join(' ')}
              >
                Work email
              </label>
              <div className="group relative">
                <Mail size={17} className={iconBase} />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  aria-invalid={!!errors.email}
                  {...register('email')}
                  className={[
                    fieldBase,
                    'pr-4',
                    errors.email ? 'border-red-400' : 'border-slate-200',
                  ].join(' ')}
                />
              </div>
              {errors.email?.message && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            {/* Password + Confirm side by side */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <PasswordField
                id="reg-password"
                label="Password"
                placeholder="Min. 8 characters"
                error={errors.password?.message}
                registration={register('password')}
                hint={
                  strength ? (
                    <span className={['text-xs font-semibold', strengthMeta.text].join(' ')}>
                      {strengthMeta.label}
                    </span>
                  ) : null
                }
                bars={
                  password ? (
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
                  ) : null
                }
              />

              <PasswordField
                id="reg-confirm"
                label="Confirm"
                placeholder="Re-enter password"
                error={errors.confirmPassword?.message}
                registration={register('confirmPassword')}
                hint={
                  passwordsMatch ? (
                    <span className="reg-drop flex items-center gap-1 text-xs font-semibold text-emerald-600">
                      <Check size={12} strokeWidth={3} />
                      Match
                    </span>
                  ) : null
                }
              />
            </div>

            {/* Timezone + Invite code side by side */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="reg-timezone"
                  className={[labelBase, 'mb-1.5 block'].join(' ')}
                >
                  Timezone
                </label>
                <div className="group relative">
                  <Globe size={17} className={iconBase} />
                  <select
                    id="reg-timezone"
                    {...register('timezone')}
                    className={[
                      fieldBase,
                      'cursor-pointer appearance-none truncate border-slate-200 pr-9',
                    ].join(' ')}
                  >
                    {hasCustomTz && (
                      <option value={BROWSER_TIMEZONE}>{BROWSER_TIMEZONE}</option>
                    )}
                    {TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-hover:text-blue-500"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="reg-invite"
                  className={[labelBase, 'mb-1.5 block'].join(' ')}
                >
                  Invite code <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <div className="group relative">
                  <Ticket size={17} className={iconBase} />
                  <input
                    id="reg-invite"
                    placeholder="INVITE-XXXX"
                    aria-invalid={!!errors.inviteCode}
                    {...register('inviteCode')}
                    className={[
                      fieldBase,
                      'pr-4',
                      errors.inviteCode ? 'border-red-400' : 'border-slate-200',
                    ].join(' ')}
                  />
                </div>
                {errors.inviteCode?.message && (
                  <p className="mt-1 text-xs text-red-600">{errors.inviteCode.message}</p>
                )}
              </div>
            </div>

            {/* Keep signed in */}
            <label className="group flex w-fit cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                {...register('keepSignedIn')}
                className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600 transition-transform group-hover:scale-110 focus:ring-2 focus:ring-blue-500/30"
              />
              <span className="text-[13px] text-slate-500 transition-colors group-hover:text-slate-800">
                Keep me signed in
              </span>
            </label>

            {/* Submit */}
            <Button
              type="submit"
              loading={isLoading}
              disabled={isLoading}
              className="group flex h-11 w-full items-center justify-center gap-2 !rounded-xl !bg-gradient-to-r !from-blue-600 !to-indigo-600 !text-sm font-semibold !text-white !shadow-lg !shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 hover:!shadow-xl hover:!shadow-blue-600/35 hover:brightness-110 active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isLoading ? 'Creating account...' : 'Create SuperAdmin account'}
              {!isLoading && (
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              )}
            </Button>
          </form>

          <p className="mt-4 border-t border-slate-100 pt-3 text-center text-[13px] text-slate-500">
            Already have an account?{' '}
            <Link
              to={PATHS.login}
              className="font-bold text-blue-600 underline decoration-transparent underline-offset-4 transition-all hover:text-blue-800 hover:decoration-current"
            >
              Sign in
            </Link>
          </p>
        </div>

        <p className="mt-3 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} SocialDesk
        </p>
      </div>

      <style>{`
        .reg-enter { animation: regEnter 0.5s ease-out both; }
        .reg-drop { animation: regDrop 0.25s ease-out both; }
        .reg-fade { animation: regFade 0.2s ease-out both; }

        @keyframes regEnter {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes regDrop {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes regFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </>
  );
}
