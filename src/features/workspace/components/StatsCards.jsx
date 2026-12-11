
import { Card } from '../../../components/ui/Card/Card.jsx';
import {
  CalendarClock,
  CircleCheck,
  CircleAlert,
  Clock3,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PATHS } from '../../../routes/routePaths.js';

export function StatsCards({ stats, showPendingReview = false, pendingReviewCount, isAdmin = false }) {
  const navigate = useNavigate();

  const items = [
    {
      label: 'Scheduled',
      value: stats?.scheduled,
      filter: 'scheduled',
      hint: 'Upcoming posts',
      icon: CalendarClock,
      gradient: 'from-indigo-100/80 to-blue-50',
      iconColor: 'text-indigo-600',
      iconBg: 'bg-indigo-100',
      border: 'hover:border-indigo-300',
      glow: 'group-hover:shadow-indigo-100',
    },
    {
      label: 'Published',
      value: stats?.posted,
      filter: 'posted',
      hint: 'Successfully live',
      icon: CircleCheck,
      gradient: 'from-emerald-100/80 to-teal-50',
      iconColor: 'text-emerald-600',
      iconBg: 'bg-emerald-100',
      border: 'hover:border-emerald-300',
      glow: 'group-hover:shadow-emerald-100',
    },
    {
      label: 'Failed',
      value: stats?.failed,
      filter: 'failed',
      hint: 'Needs attention',
      icon: CircleAlert,
      gradient: 'from-rose-100/80 to-red-50',
      iconColor: 'text-rose-600',
      iconBg: 'bg-rose-100',
      border: 'hover:border-rose-300',
      glow: 'group-hover:shadow-rose-100',
    },
    {
      label: 'Expired Posts',
      value: stats?.expired,
      filter: 'expired',
      hint: 'Past scheduled time',
      icon: Clock3,
      gradient: 'from-orange-100/80 to-amber-50',
      iconColor: 'text-orange-600',
      iconBg: 'bg-orange-100',
      border: 'hover:border-orange-300',
      glow: 'group-hover:shadow-orange-100',
    },
    {
      label: 'Awaiting Approval',
      value:
        stats?.awaiting_hr_approval != null ||
        stats?.awaiting_admin_approval != null
          ? Number(stats?.awaiting_hr_approval || 0) +
            Number(stats?.awaiting_admin_approval || 0)
          : undefined,
      filter: 'approval',
      path: isAdmin ? PATHS.approval : undefined,
      hint: 'Pending review',
      icon: ShieldCheck,
      gradient: 'from-amber-100/80 to-yellow-50',
      iconColor: 'text-amber-600',
      iconBg: 'bg-amber-100',
      border: 'hover:border-amber-300',
      glow: 'group-hover:shadow-amber-100',
    },
  ];

  if (showPendingReview) {
    items.push({
      label: 'Pending Review',
      value: pendingReviewCount,
      hint: 'Waiting for your review',
      icon: ShieldCheck,
      gradient: 'from-sky-100/80 to-blue-50',
      iconColor: 'text-sky-600',
      iconBg: 'bg-sky-100',
      border: 'hover:border-sky-300',
      glow: 'group-hover:shadow-sky-100',
      path: PATHS.approval,
    });
  }

  return (
    <div className="flex flex-wrap items-stretch justify-start gap-x-2 gap-y-3">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card
            key={item.label}
            onClick={() => item.path
              ? navigate(item.path)
              : navigate(PATHS.posts, { state: { filter: item.filter } })
            }
            ariaLabel={`View ${item.label.toLowerCase()} posts`}
            className={`group relative w-full max-w-[215px] flex-none cursor-pointer overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:shadow-lg ${item.border} ${item.glow} [&>div]:!px-2.5 [&>div]:!py-2.5`}
          >
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-40 transition-opacity duration-300 group-hover:opacity-90`}
            />

            <div className="relative flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[13px] font-semibold text-slate-600 transition-colors group-hover:text-slate-900">
                  {item.label}
                </span>

                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconBg} ${item.iconColor} transition-all duration-300 group-hover:rotate-[-8deg] group-hover:scale-110 group-hover:rounded-xl`}
                >
                  <Icon size={16} strokeWidth={2.2} />
                </div>
              </div>

              <div className="flex items-end justify-between gap-1">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span className="text-[28px] font-bold leading-none tracking-tight text-slate-800 tabular-nums">
                    {item.value ?? '—'}
                  </span>

                  <span className="truncate text-[10px] font-medium text-slate-400">
                    {item.hint}
                  </span>
                </div>

                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-white group-hover:text-indigo-600 group-hover:shadow-sm">
                  <ArrowUpRight size={15} />
                </div>
              </div>
            </div>

            <div
              className={`absolute bottom-0 left-0 h-[2px] w-0 bg-gradient-to-r ${item.iconColor.replace('text-', 'from-')} to-transparent transition-all duration-500 group-hover:w-full`}
            />
          </Card>
        );
      })}
    </div>
  );
}
