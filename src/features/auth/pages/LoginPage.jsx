import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';

import {
  UserRound,
  ShieldCheck,
  Crown,
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  CircleCheck,
} from 'lucide-react';

import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { loginSchema } from '../../../lib/validators.js';
import { useLoginMutation } from '../api.js';

import {
  setCredentials,
  persistAuth,
  setAuthError,
} from '../authSlice.js';

import { PATHS } from '../../../routes/routePaths.js';

// Icon-only roles. The label is used for the tooltip, screen readers and the small caption.
const ROLES = [
  { value: 'user', label: 'User', icon: UserRound },
  { value: 'admin', label: 'Admin', icon: ShieldCheck },
  { value: 'superadmin', label: 'Super Admin', icon: Crown },
];

const fieldBase =
  'h-11 w-full rounded-xl border bg-white/80 pl-10 text-sm text-slate-800 outline-none transition-all duration-200 ' +
  'placeholder:text-slate-400 hover:border-blue-300 hover:bg-white ' +
  'focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15';

const iconBase =
  'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600 group-hover:text-blue-500';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const [login, { isLoading }] = useLoginMutation();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      role: 'user',
      keepSignedIn: true,
    },
  });

  const selectedRole = watch('role');
  const selectedIndex = Math.max(
    0,
    ROLES.findIndex((r) => r.value === selectedRole),
  );
  const selectedLabel = ROLES[selectedIndex].label;

  const redirectTo = location.state?.from?.pathname || PATHS.overview;
  const onboardingMessage = location.state?.onboardingMessage;

  const onSubmit = async (values) => {
    setServerError('');

    try {
      const res = await login({
        email: values.email,
        password: values.password,
        role: values.role,
      }).unwrap();

      if (res?.otp_required === true) {
        navigate(PATHS.onboardingVerify, { replace: true, state: { email: res.email || values.email.trim().toLowerCase(), role: res.role || values.role, resendAt: Date.now() + 120_000 } });
        return;
      }

      persistAuth(res, values.keepSignedIn);
      dispatch(setCredentials(res));

      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message =
        err?.data?.detail || err?.error || 'Login failed. Please try again.';

      const normalizedMessage = String(message).toLowerCase();
      if (
        values.role === 'admin' &&
        normalizedMessage.includes('temporar') &&
        normalizedMessage.includes('password') &&
        normalizedMessage.includes('expir')
      ) {
        navigate(PATHS.forgotPassword, {
          replace: true,
          state: { email: values.email.trim().toLowerCase(), temporaryPasswordExpired: true },
        });
        return;
      }

      setServerError(message);
      dispatch(setAuthError(message));
    }
  };

  return (
    <>
      {/* Full-screen loader */}
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="loader-fade fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-slate-900/60 backdrop-blur-md"
        >
          <div className="relative flex h-20 w-20 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-4 border-white/15" />
            <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-400 border-r-blue-400/60" />
            <img src="/socialdesk-full-logo.png" alt="" className="h-11 w-11 rounded-lg object-contain" />
          </div>
          <div className="text-center">
            <p className="text-base font-semibold text-white">Signing you in</p>
            <p className="mt-1 text-sm text-slate-300">Preparing your workspace...</p>
          </div>
        </div>
      )}

      <div className="login-enter relative mx-auto w-full max-w-[440px]">
        {/* Brand (small screens only, sidebar carries it on desktop) */}
        <div className="mb-3 flex items-center justify-center gap-2.5 lg:hidden">
          <img
            src="/socialdesk-full-logo.png"
            alt="SocialDesk by Shilsha Technologies"
            className="h-20 w-20 rounded-lg object-contain transition-transform duration-300 hover:scale-105"
          />
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.25)] backdrop-blur-xl transition-shadow duration-300 hover:shadow-[0_28px_70px_-15px_rgba(30,64,175,0.32)] sm:p-6">
          <div className="mb-4 text-center">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-slate-500 [@media(max-height:680px)]:hidden">
              Sign in to continue to your workspace.
            </p>
          </div>

          {onboardingMessage && <div className="mb-4" role="status"><Alert tone="success">{onboardingMessage}</Alert></div>}

          {serverError && (
            <div className="error-enter mb-4">
              <Alert tone="danger" title="Unable to sign in">
                {serverError}
              </Alert>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
            {/* Role selector: icons only, sliding highlight */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span
                  id="role-label"
                  className="text-[13px] font-semibold text-slate-800"
                >
                  Sign in as
                </span>
                <span
                  key={selectedLabel}
                  className="error-enter text-xs font-semibold text-blue-600"
                  aria-live="polite"
                >
                  {selectedLabel}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="role-label"
                className="relative grid grid-cols-3 rounded-xl bg-slate-100/90 p-1"
              >
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-1 top-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-white shadow-md shadow-blue-900/10 ring-1 ring-blue-500/20 transition-transform duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
                  style={{ transform: `translateX(${selectedIndex * 100}%)` }}
                />

                {ROLES.map((role) => {
                  const Icon = role.icon;
                  const isActive = selectedRole === role.value;

                  return (
                    <button
                      key={role.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={role.label}
                      onClick={() =>
                        setValue('role', role.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      className={[
                        'group relative z-10 flex h-10 items-center justify-center rounded-lg transition-colors duration-200',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                        isActive
                          ? 'text-blue-700'
                          : 'text-slate-400 hover:text-blue-600',
                      ].join(' ')}
                    >
                      <Icon
                        size={20}
                        strokeWidth={1.9}
                        className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-110"
                      />

                      {/* Tooltip */}
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
                      >
                        {role.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <input type="hidden" {...register('role')} />

              {errors.role?.message && (
                <p className="mt-1.5 text-xs text-red-600">{errors.role.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-[13px] font-semibold text-slate-800"
              >
                Work email
              </label>
              <div className="group relative">
                <Mail size={17} className={iconBase} />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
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

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label
                  htmlFor="login-password"
                  className="block text-[13px] font-semibold text-slate-800"
                >
                  Password
                </label>
                <Link
                  to={PATHS.forgotPassword}
                  className="text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="group relative">
                <LockKeyhole size={17} className={iconBase} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                  className={[
                    fieldBase,
                    'pr-11',
                    errors.password ? 'border-red-400' : 'border-slate-200',
                  ].join(' ')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password?.message && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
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
              {isLoading ? 'Signing in...' : 'Sign in'}
              {!isLoading && (
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              )}
            </Button>
          </form>

          {selectedRole === 'superadmin' && (
            <p className="mt-4 border-t border-slate-100 pt-3 text-center text-[13px] text-slate-500">
              Don&apos;t have an account?{' '}
              <Link
                to={PATHS.register}
                className="font-bold text-blue-600 underline decoration-transparent underline-offset-4 transition-all hover:text-blue-800 hover:decoration-current"
              >
                Create an account
              </Link>
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <CircleCheck size={13} className="text-emerald-500" />
          Secure access · © {new Date().getFullYear()} SocialDesk
        </div>
      </div>

      <style>{`
        .login-enter { animation: loginEnter 0.5s ease-out both; }
        .error-enter { animation: errorEnter 0.25s ease-out both; }
        .loader-fade { animation: loaderFade 0.2s ease-out both; }
        @keyframes loaderFade { from { opacity: 0; } to { opacity: 1; } }

        @keyframes loginEnter {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes errorEnter {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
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
