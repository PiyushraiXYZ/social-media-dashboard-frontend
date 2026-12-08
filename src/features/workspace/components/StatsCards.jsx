import { Card } from '../../../components/ui/Card/Card.jsx';
import { CalendarClock, CircleCheck, CircleAlert, Clock3, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PATHS } from '../../../routes/routePaths.js';

export function StatsCards({ stats }) {
  const navigate = useNavigate();

  const items = [
    {
      label: 'Scheduled',
      value: stats?.scheduled,
      filter: 'scheduled',
      hint: 'Upcoming posts',
      color: 'text-indigo-600',
      icon: CalendarClock,
      iconStyle: 'bg-indigo-50 text-indigo-600',
      accent: 'border-t-indigo-500',
    },
    {
      label: 'Published',
      value: stats?.posted,
      filter: 'posted',
      hint: 'Successfully live',
      color: 'text-emerald-600',
      icon: CircleCheck,
      iconStyle: 'bg-emerald-50 text-emerald-600',
      accent: 'border-t-emerald-500',
    },
    {
      label: 'Failed',
      value: stats?.failed,
      filter: 'failed',
      hint: 'Needs attention',
      color: 'text-red-600',
      icon: CircleAlert,
      iconStyle: 'bg-red-50 text-red-600',
      accent: 'border-t-red-500',
    },
    {
      label: 'Expired posts',
      value: stats?.expired,
      filter: 'expired',
      hint: 'Past their scheduled time',
      color: 'text-orange-600',
      icon: Clock3,
      iconStyle: 'bg-orange-50 text-orange-600',
      accent: 'border-t-orange-500',
    },
    {
      label: 'Awaiting Approval',
      value:
        stats?.awaiting_hr_approval != null || stats?.awaiting_admin_approval != null
          ? Number(stats?.awaiting_hr_approval || 0) + Number(stats?.awaiting_admin_approval || 0)
          : undefined,
      filter: 'approval',
      hint: 'Pending review',
      color: 'text-amber-600',
      icon: ShieldCheck,
      iconStyle: 'bg-amber-50 text-amber-600',
      accent: 'border-t-amber-500',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {items.map((i) => (
      <Card
        key={i.label}
        onClick={() => navigate(PATHS.posts, { state: { filter: i.filter } })}
        ariaLabel={`View ${i.label.toLowerCase()} posts`}
        className={`border-t-2 ${i.accent}`}
      >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-slate-600">{i.label}</div>
              <div className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${i.color}`}>
                {i.value ?? '—'}
              </div>
            </div>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${i.iconStyle}`}>
              <i.icon size={19} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>{i.hint}</span>
            <span className="font-semibold text-indigo-600">View posts →</span>
          </div>
        </Card>
      ))}
    </div>
  );
}
