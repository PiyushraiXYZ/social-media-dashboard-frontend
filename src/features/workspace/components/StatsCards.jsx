import { Card } from '../../../components/ui/Card/Card.jsx';

export function StatsCards({ stats }) {

  const items = [
    {
      label: 'Scheduled',
      value: stats?.scheduled,
      hint: 'Upcoming posts',
      color: 'text-indigo-600',
    },
    {
      label: 'Published',
      value: stats?.posted,
      hint: 'Successfully live',
      color: 'text-emerald-600',
    },
    {
      label: 'Failed',
      value: stats?.failed,
      hint: 'Needs attention',
      color: 'text-red-600',
    },
    {
      label: 'Expired posts',
      value: stats?.expired,
      hint: 'Past their scheduled time',
      color: 'text-orange-600',
    },
    {
      label: 'Awaiting Approval',
      value:
        stats?.awaiting_hr_approval != null && stats?.awaiting_admin_approval != null
          ? stats.awaiting_hr_approval + stats.awaiting_admin_approval
          : undefined,
      hint: 'Pending review',
      color: 'text-amber-600',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((i) => (
      <Card key={i.label}>
          <div className="text-xs text-slate-500">{i.label}</div>
          <div className={`mt-1 text-3xl font-semibold ${i.color}`}>
            {i.value ?? '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">{i.hint}</div>
        </Card>
      ))}
    </div>
  );
}
