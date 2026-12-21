import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { PATHS } from '../../../routes/routePaths.js';
import { useCreateOnboardingPasswordMutation, useLoginMutation, useResendOnboardingOtpMutation, useVerifyOnboardingOtpMutation } from '../api.js';
import { persistAuth, setCredentials } from '../authSlice.js';

const field = 'h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15';

function errorMessage(error, fallback) {
  const detail = error?.data?.detail;
  const message = Array.isArray(detail) ? detail.map((item) => item.msg).filter(Boolean).join(' ') : detail;
  return message || error?.data?.message || error?.error || fallback;
}

export function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { email, role } = location.state || {};
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [resendMessage, setResendMessage] = useState('');
  const [resendAt, setResendAt] = useState(() => location.state?.resendAt || Date.now() + 120_000);
  const [secondsRemaining, setSecondsRemaining] = useState(() => Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
  const [verifyOtp, { isLoading: busy }] = useVerifyOnboardingOtpMutation();
  const [resendOtp, { isLoading: isResending }] = useResendOnboardingOtpMutation();

  useEffect(() => {
    const updateCountdown = () => setSecondsRemaining(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    updateCountdown();
    const interval = window.setInterval(updateCountdown, 250);
    return () => window.clearInterval(interval);
  }, [resendAt]);

  if (!email || !role) return <Navigate to={PATHS.login} replace />;

  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (!/^\d{6}$/.test(otp)) { setError('Enter the six digit code from your email.'); return; }
    try {
      const result = await verifyOtp({ email, otp }).unwrap();
      if (!result.setup_token) throw new Error('Verification could not be completed. Sign in again to request a new code.');
      navigate(PATHS.onboardingPassword, { replace: true, state: { setupToken: result.setup_token, email: result.email || email, role: result.role || role } });
    } catch (err) {
      const message = errorMessage(err, 'Unable to verify the code. Check your connection and try again.');
      setError(/expired|invalid|incorrect|wrong|code/i.test(message)
        ? 'That code is invalid or expired. Request a fresh temporary password to start again.'
        : message === 'Failed to fetch' ? 'Unable to reach the service. Check your connection and try again.' : message);
      setOtp('');
    }
  };

  const resendCode = async () => {
    setError('');
    setResendMessage('');
    try {
      await resendOtp({ email }).unwrap();
      setOtp('');
      setResendAt(Date.now() + 120_000);
      setResendMessage('If this account can receive a code, a new verification code has been sent.');
    } catch (err) {
      setError(errorMessage(err, 'Unable to resend the code. Please try again.'));
    }
  };

  return <section className="mx-auto w-full max-w-[440px] rounded-2xl border border-white/70 bg-white/80 p-5 shadow-xl sm:p-6">
    <h1 className="text-center text-2xl font-bold text-slate-900">Verify your email</h1>
    <p className="mb-5 mt-2 text-center text-sm text-slate-600">Enter the six digit code sent to <strong>{email}</strong>. It expires in 10 minutes.</p>
    {error && <div className="mb-4" role="alert"><Alert tone="danger" title="Unable to verify">{error}</Alert></div>}
    <form onSubmit={submit} className="space-y-4">
      <div><label htmlFor="onboarding-otp" className="mb-1.5 block text-sm font-semibold text-slate-800">Email verification code</label>
        <input id="onboarding-otp" className={`${field} text-center text-lg tracking-[0.35em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-describedby={error ? 'otp-error' : undefined} aria-invalid={!!error} disabled={busy} />
      </div>
      <Button type="submit" disabled={busy} loading={busy} className="w-full">{busy ? 'Verifying…' : 'Verify code'}</Button>
    </form>
    <div className="mt-3">
      <Button type="button" variant="outline" className="w-full" disabled={secondsRemaining > 0 || isResending || busy} loading={isResending} onClick={resendCode}>
        {isResending ? 'Resending code…' : secondsRemaining > 0 ? `Resend code in ${secondsRemaining}s` : 'Resend code'}
      </Button>
      {resendMessage && <p className="mt-2 text-center text-xs text-emerald-700" role="status">{resendMessage}</p>}
    </div>
    <Link className="mt-3 block text-center text-sm font-semibold text-slate-500 hover:text-blue-700" to={PATHS.login}>Cancel and return to sign in</Link>
  </section>;
}

export function CreateOnboardingPasswordPage() {
  const location = useLocation(); const navigate = useNavigate();
  const dispatch = useDispatch();
  const setupToken = location.state?.setupToken;
  const email = location.state?.email;
  const role = String(location.state?.role || 'user').toLowerCase().replace(/[\s_-]/g, '');
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false); const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [createPassword, { isLoading: busy }] = useCreateOnboardingPasswordMutation();
  const [login, { isLoading: isSigningIn }] = useLoginMutation();
  if (!setupToken) return <Navigate to={PATHS.login} replace state={{ onboardingMessage: 'Your verification has expired. Sign in again to restart setup.' }} />;
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password.length > 72) { setError('Password is too long.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    try {
      await createPassword({ setup_token: setupToken, new_password: password }).unwrap();
      setPassword(''); setConfirm('');
      if (email) {
        try {
          const auth = await login({ email, password, role }).unwrap();
          if (auth?.access_token) {
            persistAuth(auth, true);
            dispatch(setCredentials(auth));
            navigate(PATHS.overview, { replace: true });
            return;
          }
        } catch {
          // Password creation already succeeded; fall back to regular sign-in.
        }
      }
      navigate(PATHS.login, { replace: true, state: { onboardingMessage: 'Password created. Sign in with your new password.' } });
    } catch (err) {
      const message = errorMessage(err, 'Unable to create your password. Please try again.');
      if (/expired|invalid.*token|token.*invalid/i.test(message)) navigate(PATHS.login, { replace: true, state: { onboardingMessage: 'Your verification has expired. Sign in again to restart setup.' } });
      else setError(message === 'Failed to fetch' ? 'Unable to reach the service. Check your connection and try again.' : message);
    }
  };
  return <section className="mx-auto w-full max-w-[440px] rounded-2xl border border-white/70 bg-white/80 p-5 shadow-xl sm:p-6">
    <h1 className="text-center text-2xl font-bold text-slate-900">Create your password</h1>
    <p className="mb-5 mt-2 text-center text-sm text-slate-600">Choose a permanent password with at least eight characters.</p>
    {error && <div className="mb-4" role="alert"><Alert tone="danger" title="Unable to set password">{error}</Alert></div>}
    <form onSubmit={submit} className="space-y-4">
      <div><label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-slate-800">New password</label><div className="relative">
        <input id="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className={`${field} pr-11`} value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
        <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">{showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
      </div></div>
      <div><label htmlFor="confirm-password" className="mb-1.5 block text-sm font-semibold text-slate-800">Confirm new password</label><div className="relative">
        <input id="confirm-password" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" className={`${field} pr-11`} value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={busy} />
        <button type="button" onClick={() => setShowConfirm((shown) => !shown)} aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'} aria-pressed={showConfirm} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">{showConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
      </div></div>
      <Button type="submit" disabled={busy || isSigningIn} loading={busy || isSigningIn} className="w-full">{isSigningIn ? 'Signing you in...' : busy ? 'Saving…' : 'Create password'}</Button>
    </form>
    <Link className="mt-4 block text-center text-sm font-semibold text-blue-600" to={PATHS.login}>Cancel and return to sign in</Link>
  </section>;
}
