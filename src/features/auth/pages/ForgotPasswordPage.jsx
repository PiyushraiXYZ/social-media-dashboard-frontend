import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';

import { Button } from '../../../components/ui/Button/Button.jsx';
import { forgotPasswordSchema } from '../../../lib/validators.js';
import { PATHS } from '../../../routes/routePaths.js';
import { useForgotPasswordMutation } from '../api.js';

const fieldBase =
  'h-11 w-full rounded-xl border bg-white/80 pl-10 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-blue-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/15';

const GENERIC_SUCCESS_MESSAGE = 'If an account matches this email, we will send password reset instructions.';

export function ForgotPasswordPage() {
  const location = useLocation();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [successMessage, setSuccessMessage] = useState('');
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: location.state?.email || '' },
  });

  useEffect(() => {
    if (location.state?.email) setValue('email', location.state.email);
  }, [location.state?.email, setValue]);

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      await forgotPassword({ email: email.trim() }).unwrap();
    } catch {
      // Keep the response identical so this page cannot reveal whether an account exists.
    }
    setSuccessMessage(GENERIC_SUCCESS_MESSAGE);
  };

  return (
    <div className="login-enter mx-auto w-full max-w-[440px]">
      <div className="rounded-2xl border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_-15px_rgba(30,64,175,0.25)] backdrop-blur-xl sm:p-6">
        <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
          <Mail size={20} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Forgot your password?
        </h1>
        <p className="mt-1 text-sm leading-5 text-slate-500">
          {location.state?.temporaryPasswordExpired
            ? 'Your temporary password has expired. Enter your email to receive password reset instructions.'
            : 'Enter your email and we will send password reset instructions if an account matches.'}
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
        ) : (
          <>
            {serverError && (
              <p role="alert" aria-live="assertive" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                {serverError}
              </p>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-[13px] font-semibold text-slate-800">
                  Work email
                </label>
                <div className="group relative">
                  <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'forgot-email-error' : undefined}
                    {...register('email')}
                    className={`${fieldBase} ${errors.email ? 'border-red-400' : 'border-slate-200'}`}
                  />
                </div>
                {errors.email && (
                  <p id="forgot-email-error" role="alert" className="mt-1 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                loading={isLoading}
                className="flex h-11 w-full items-center justify-center !rounded-xl !bg-gradient-to-r !from-blue-600 !to-indigo-600 !text-sm font-semibold !text-white !shadow-lg !shadow-blue-600/20"
              >
                Send reset instructions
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
