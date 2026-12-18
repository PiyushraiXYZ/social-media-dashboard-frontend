import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { PATHS } from '../../../routes/routePaths.js';

const field = 'h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15';
const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';

async function onboardingRequest(path, body) {
  const response = await fetch(`${apiBase.replace(/\/$/, '')}${path}`, {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((item) => item.msg).filter(Boolean).join(' ')
      : data.detail;
    throw new Error(detail || data.message || 'The request could not be completed. Please try again.');
  }
  return data;
}

export function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { email, role } = location.state || {};
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!email || !role) return <Navigate to={PATHS.login} replace />;

  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (!/^\d{6}$/.test(otp)) { setError('Enter the six digit code from your email.'); return; }
    setBusy(true);
    try {
      const result = await onboardingRequest('/auth/onboarding/verify-otp', { email, otp });
      if (!result.setup_token) throw new Error('Verification could not be completed. Please sign in and request a new code.');
      navigate('/onboarding/create-password', { replace: true, state: { setupToken: result.setup_token } });
    } catch (err) { setError(err.message === 'Failed to fetch' ? 'Unable to reach the service. Check your connection and try again.' : err.message || 'Unable to verify the code. Check your connection and try again.'); setOtp(''); }
    finally { setBusy(false); }
  };

  return <section className="mx-auto w-full max-w-[440px] rounded-2xl border border-white/70 bg-white/80 p-6 shadow-xl">
    <h1 className="text-center text-2xl font-bold text-slate-900">Verify your email</h1>
    <p className="mb-5 mt-2 text-center text-sm text-slate-600">Enter the six digit code sent to <strong>{email}</strong>.</p>
    {error && <div className="mb-4" role="alert"><Alert tone="danger" title="Unable to verify">{error}</Alert></div>}
    <form onSubmit={submit} className="space-y-4">
      <div><label htmlFor="onboarding-otp" className="mb-1.5 block text-sm font-semibold text-slate-800">Email verification code</label>
        <input id="onboarding-otp" className={field} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-describedby={error ? 'otp-error' : undefined} aria-invalid={!!error} disabled={busy} />
      </div>
      <Button type="submit" disabled={busy} loading={busy} className="w-full">{busy ? 'Verifying…' : 'Verify code'}</Button>
    </form>
    <Link className="mt-4 block text-center text-sm font-semibold text-blue-600 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" to={PATHS.login} state={{ onboardingMessage: 'Sign in again to request a new verification code.' }}>Return to sign in</Link>
  </section>;
}

export function CreateOnboardingPasswordPage() {
  const location = useLocation(); const navigate = useNavigate();
  const setupToken = location.state?.setupToken;
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false); const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (!setupToken) return <Navigate to={PATHS.login} replace state={{ onboardingMessage: 'Your verification has expired. Sign in again to restart setup.' }} />;
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (password.length < 8) { setError('Password must be at least eight characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await onboardingRequest('/auth/onboarding/create-password', { setup_token: setupToken, new_password: password });
      setPassword(''); setConfirm('');
      navigate(PATHS.login, { replace: true, state: { onboardingMessage: 'Password created. Sign in with your new password.' } });
    } catch (err) {
      const message = err.message || 'Unable to create your password. Please try again.';
      if (/expired|invalid.*token|token.*invalid/i.test(message)) navigate(PATHS.login, { replace: true, state: { onboardingMessage: 'Your verification has expired. Sign in again to restart setup.' } });
      else setError(message === 'Failed to fetch' ? 'Unable to reach the service. Check your connection and try again.' : message);
    } finally { setBusy(false); }
  };
  return <section className="mx-auto w-full max-w-[440px] rounded-2xl border border-white/70 bg-white/80 p-6 shadow-xl">
    <h1 className="text-center text-2xl font-bold text-slate-900">Create your password</h1>
    <p className="mb-5 mt-2 text-center text-sm text-slate-600">Choose a permanent password with at least eight characters.</p>
    {error && <div className="mb-4" role="alert"><Alert tone="danger" title="Unable to set password">{error}</Alert></div>}
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-slate-800">New password</label>
        <div className="relative">
          <input id="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className={`${field} pr-11`} value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
          <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <div>
        <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-semibold text-slate-800">Confirm new password</label>
        <div className="relative">
          <input id="confirm-password" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" className={`${field} pr-11`} value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={busy} />
          <button type="button" onClick={() => setShowConfirm((shown) => !shown)} aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'} aria-pressed={showConfirm} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            {showConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <Button type="submit" disabled={busy} loading={busy} className="w-full">{busy ? 'Saving…' : 'Create password'}</Button>
    </form>
    <Link className="mt-4 block text-center text-sm font-semibold text-blue-600" to={PATHS.login} state={{ onboardingMessage: 'Sign in again to restart password setup.' }}>Return to sign in</Link>
  </section>;
}
