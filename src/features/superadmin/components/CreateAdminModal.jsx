import { useState } from 'react';
import {
  Mail,
  UserRound,
  Building2,
  MapPin,
  Ticket,
  ShieldCheck,
  Hash,
  Copy,
  Check,
  Plus,
} from 'lucide-react';

import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useCreateAdminAccountMutation } from '../api.js';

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

function getCreateErrorMessage(err) {
  const detail = err?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => {
      const field = Array.isArray(item.loc) ? item.loc.at(-1) : '';
      const label = { email: 'Email', personal_name: 'Personal name', org_name: 'Organization name' }[field];
      return `${label ? `${label}: ` : ''}${item.msg || 'Invalid value'}`;
    }).join(' ');
  }
  if (typeof detail === 'string' && detail.trim()) {
    if (/already|duplicate|exists/i.test(detail)) return 'An account with this email already exists.';
    return detail;
  }
  if (err?.status === 401 || err?.status === 403) return 'You are not authorized to create admin accounts. Sign in with a SuperAdmin account and try again.';
  if (err?.status === 422) return 'Some submitted details are invalid. Check the required fields and try again.';
  if (err?.status === 409) return 'An account with this email already exists.';
  return 'Could not create the admin account. Please try again.';
}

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

function InfoRow({ icon: Icon, label, value, mono = false, copyable = true }) {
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

function TextField({ id, label, optional, icon: Icon, children }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 flex items-center justify-between text-[13px] font-semibold text-slate-800"
      >
        {label}
        {optional && (
          <span className="text-xs font-normal text-slate-400">Optional</span>
        )}
      </label>
      <div className="group relative">
        <Icon size={17} className={iconBase} />
        {children}
      </div>
    </div>
  );
}

export function CreateAdminModal({ open, onClose }) {
  const [email, setEmail] = useState('');
  const [personalName, setPersonalName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [address, setAddress] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [canSelfApprovePosts, setCanSelfApprovePosts] = useState(false);

  const [feedback, setFeedback] = useState(null);
  const [created, setCreated] = useState(null);

  const [createAdmin, { isLoading }] = useCreateAdminAccountMutation();


  const reset = () => {
    setEmail('');
    setPersonalName('');
    setOrgName('');
    setAddress('');
    setInviteCode('');
    setCanSelfApprovePosts(false);
    setFeedback(null);
    setCreated(null);
  };

  const handleClose = () => {
    if (isLoading) return;
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    setFeedback(null);
    setCreated(null);

    const trimmedEmail = email.trim();
    const trimmedPersonalName = personalName.trim();
    const trimmedOrgName = orgName.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFeedback({ tone: 'danger', message: 'Enter a valid email address.' });
      return;
    }
    if (!trimmedPersonalName) {
      setFeedback({ tone: 'danger', message: 'Personal name is required.' });
      return;
    }
    if (!trimmedOrgName) {
      setFeedback({ tone: 'danger', message: 'Organization name is required.' });
      return;
    }

    try {
      const res = await createAdmin({
        email: trimmedEmail.toLowerCase(),
        personal_name: trimmedPersonalName,
        org_name: trimmedOrgName,
        address: address.trim() || null,
        invite_code: inviteCode.trim() || null,
        can_self_approve_posts: canSelfApprovePosts,
      }).unwrap();

      setCreated({
        email: res.email,
        userId: res.user_id,
        orgName: res.org_name,
        inviteCode: res.invite_code,
        canSelfApprovePosts: Boolean(res.can_self_approve_posts),
      });
      setFeedback({ tone: 'success', message: 'Admin account created. A temporary password was emailed to the registered address.' });
    } catch (err) {
      setFeedback({
        tone: 'danger',
        message: getCreateErrorMessage(err),
      });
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
      title="Create admin account"
      footer={
        created ? (
          <div className="flex w-full items-center justify-end gap-2.5">
            <Button variant="ghost" onClick={handleClose} className={ghostBtn}>
              Close
            </Button>
            <Button onClick={() => reset()} className={primaryBtn}>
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
                  <ShieldCheck
                    size={16}
                    className="transition-transform duration-200 group-hover:scale-110"
                  />
                  Create admin
                </>
              )}
            </Button>
          </div>
        )
      }
    >
      {!created ? (
        <div className="admin-enter space-y-3.5">
          {/* Intro */}
          <div className="group flex items-start gap-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-indigo-50/60 p-3.5 transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:shadow-blue-900/5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
              <ShieldCheck size={19} />
            </div>
            <p className="text-xs leading-5 text-slate-600">
              This admin will be able to create and manage their own users
              under the specified organization.
            </p>
          </div>

          {/* Email */}
          <TextField id="admin-email" label="Admin email" icon={Mail}>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="admin@company.com"
              disabled={isLoading}
              autoFocus
              autoComplete="off"
              className={[fieldBase, 'border-slate-200 pr-4'].join(' ')}
            />
          </TextField>

          <TextField id="admin-personal-name" label="Personal name" icon={UserRound}>
            <input
              id="admin-personal-name"
              value={personalName}
              onChange={(e) => setPersonalName(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Admin Name"
              disabled={isLoading}
              autoComplete="name"
              className={[fieldBase, 'border-slate-200 pr-4'].join(' ')}
            />
          </TextField>

          {/* Organization */}
          <TextField id="admin-org" label="Organization name" icon={Building2}>
            <input
              id="admin-org"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="ShilshaTech"
              disabled={isLoading}
              className={[fieldBase, 'border-slate-200 pr-4'].join(' ')}
            />
          </TextField>

          {/* Address + Invite code side by side */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <TextField id="admin-address" label="Address" optional icon={MapPin}>
              <input
                id="admin-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Mumbai, India"
                disabled={isLoading}
                className={[fieldBase, 'border-slate-200 pr-4'].join(' ')}
              />
            </TextField>

            <TextField id="admin-invite" label="Invite code" optional icon={Ticket}>
              <input
                id="admin-invite"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="SHIL-2026"
                disabled={isLoading}
                className={[fieldBase, 'border-slate-200 pr-4'].join(' ')}
              />
            </TextField>
          </div>

          <label htmlFor="admin-self-approval" className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-indigo-200">
            <input
              id="admin-self-approval"
              type="checkbox"
              checked={canSelfApprovePosts}
              onChange={(event) => setCanSelfApprovePosts(event.target.checked)}
              disabled={isLoading}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-800">Allow this admin to approve their own posts without superadmin approval</span>
              <span className="mt-0.5 block text-xs text-slate-500">Off by default. When off, their posts enter the superadmin review queue.</span>
            </span>
          </label>

          {feedback && (
            <div className="admin-drop">
              <Alert tone={feedback.tone}>{feedback.message}</Alert>
            </div>
          )}
        </div>
      ) : (
        <div className="admin-enter space-y-4">
          <div className="admin-drop">
            <Alert tone="success" title="Admin created successfully ✅">
              A temporary password was emailed to {created.email}.
            </Alert>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-2.5">
            <InfoRow icon={Mail} label="Email" value={created.email} />
            <InfoRow icon={Building2} label="Organization" value={created.orgName} />
            <InfoRow icon={ShieldCheck} label="Post approval" value={created.canSelfApprovePosts ? 'Self-approval allowed' : 'Superadmin approval required'} copyable={false} />
            <InfoRow
              icon={Hash}
              label="Admin ID"
              value={`#${created.userId}`}
              copyable={false}
            />
            {created.inviteCode && (
              <InfoRow icon={Ticket} label="Invite code" value={created.inviteCode} mono />
            )}
          </div>

        </div>
      )}

      <style>{`
        .admin-enter { animation: adminEnter 0.3s ease-out both; }
        .admin-drop { animation: adminDrop 0.25s ease-out both; }

        @keyframes adminEnter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes adminDrop {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-enter, .admin-drop { animation: none; }
        }
      `}</style>
    </Modal>
  );
}
