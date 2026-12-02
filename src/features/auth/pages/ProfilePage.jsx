import { useSelector } from 'react-redux';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { initials } from '../../../utils/format.js';
import { selectUser } from '../authSlice.js';

export function ProfilePage() {
  const user = useSelector(selectUser);

  const details = [
    ['Full name', user?.name],
    ['Email address', user?.email],
    ['Account role', user?.role],
    ['User ID', user?.id],
  ].filter(([, value]) => value !== null && value !== undefined && value !== '');

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Your profile"
        subtitle="View the account details associated with your SocialDesk login."
      />
      <div className="mt-6 max-w-3xl">
        <Card title="User details" subtitle="These details come from your signed-in account.">
          <div className="mb-6 flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700" aria-hidden="true">
              {initials(user?.name || user?.email || 'U')}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-900">{user?.name || 'User'}</h2>
              <p className="truncate text-sm text-slate-500">{user?.email || 'No email available'}</p>
            </div>
          </div>
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {details.map(([label, value]) => (
              <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-2 sm:gap-4">
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="break-words text-sm font-medium capitalize text-slate-800">{String(value)}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </>
  );
}
