import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, LockKeyhole } from 'lucide-react';

import { Button } from '../../../components/ui/Button/Button.jsx';
import { resetPasswordSchema } from '../../../lib/validators.js';
import { PATHS } from '../../../routes/routePaths.js';
import { useResetPasswordMutation } from '../api.js';

const fieldBase =
  'h-11 w-full rounded-xl border bg-white/80 px-3 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-blue-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15';

function getPasswordStrength(password = '') {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.max(score, 1);
}

const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthColors = ['bg-slate-200', 'bg-red-400', 'bg-amber-400', 'bg-blue-500', 'bg-emerald-500'];

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState(() => {
    return new URLSearchParams(location.search).get('token') || '';
  });
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [successMessage, setSuccessMessage] = useState('');
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const password = watch('password');
  const strength = getPasswordStrength(password);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has('token')) return;

    params.delete('token');
    const search = params.toString();
    navigate(
      { pathname: location.pathname, search: search ? `?${search}` : '', hash: location.hash },
      { replace: true, state: location.state },
    );
  }, [location.hash, location.pathname, location.search, location.state, navigate]);

  const onSubmit = async ({ password }) => {
    if (!token) return;

    const submittedToken = token;
    setServerError('');
    try {
      const result = await resetPassword({
        token: submittedToken,
        newPassword: password,
      }).unwrap();
      setSuccessMessage(result?.message || 'Your password has been reset. You can now sign in.');
    } catch (error) {
      setServerError(
        error?.data?.detail ||
          error?.error ||
          'This reset link is invalid, expired, or has already been used. Request a new reset link.',
      );
    } finally {
      setToken('');
    }
  };

  const unavailableMessage = token
    ? ''
    : serverError || 'This reset link is missing, invalid, expired, or has already been used.';

  return (
    <div className="login-enter mx-auto w-full max-w-[440px]">
      <div className="rounded-2xl border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.25)] backdrop-blur-xl sm:p-6">
        <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
          <LockKeyhole size={20} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Reset your password
        </h1>
        <p className="mt-1 text-sm leading-5 text-slate-500">
          Choose a new password with at least 8 characters.
        </p>

        {successMessage ? (
          <div className="mt-5 space-y-4">
            <p role="status" aria-live="polite" className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {successMessage}
            </p>
            <Link
              to={PATHS.login}
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Return to sign in
            </Link>
          </div>
        ) : unavailableMessage ? (
          <div className="mt-5 space-y-4">
            <p role="alert" aria-live="assertive" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {unavailableMessage}
            </p>
            <Link
              to={PATHS.forgotPassword}
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Request another reset link
            </Link>
          </div>
        ) : (
          <>
            {serverError && (
              <p role="alert" aria-live="assertive" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                {serverError}
              </p>
            )}
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
              <div>
                <label htmlFor="new-password" className="mb-1.5 block text-[13px] font-semibold text-slate-800">
                  New password
                </label>
                <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'new-password-error' : undefined}
                  {...register('password')}
                  className={`${fieldBase} pr-11 ${errors.password ? 'border-red-400' : 'border-slate-200'}`}
                />
                  <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {password && <div className="mt-2" aria-live="polite">
                  <div className="flex gap-1" aria-label={`Password strength: ${strengthLabels[strength]}`}>
                    {[1, 2, 3, 4].map((level) => <span key={level} className={`h-1 flex-1 rounded-full ${level <= strength ? strengthColors[strength] : 'bg-slate-200'}`} />)}
                  </div>
                  <p className={`mt-1 text-xs ${strength === 1 ? 'text-red-500' : strength === 2 ? 'text-amber-500' : strength === 3 ? 'text-blue-600' : 'text-emerald-600'}`}>{strengthLabels[strength]}</p>
                </div>}
                {errors.password && (
                  <p id="new-password-error" role="alert" className="mt-1 text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirm-password" className="mb-1.5 block text-[13px] font-semibold text-slate-800">
                  Confirm new password
                </label>
                <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
                  {...register('confirmPassword')}
                  className={`${fieldBase} pr-11 ${errors.confirmPassword ? 'border-red-400' : 'border-slate-200'}`}
                />
                  <button type="button" onClick={() => setShowConfirmPassword((shown) => !shown)} aria-label={showConfirmPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p id="confirm-password-error" role="alert" className="mt-1 text-xs text-red-600">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                loading={isLoading}
                className="flex h-11 w-full items-center justify-center !rounded-xl !bg-gradient-to-r !from-blue-600 !to-indigo-600 !text-sm font-semibold !text-white !shadow-lg !shadow-blue-600/20"
              >
                Update password
              </Button>
            </form>
          </>
        )}

        {!successMessage && (
          <Link
            to={PATHS.login}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-blue-700"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to sign in
          </Link>
        )}
      </div>
    </div>
  );
}
