import { format, formatDistanceToNow } from 'date-fns';

export const fmtLocal = (d, pattern = 'dd MMM · h:mm a') => {
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return '—';

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let zoneLabel = new Intl.DateTimeFormat(undefined, {
    timeZoneName: 'short',
  })
    .formatToParts(date)
    .find((part) => part.type === 'timeZoneName')?.value;

  if (timezone === 'Asia/Kolkata') zoneLabel = 'IST';

  return `${format(date, pattern)} ${zoneLabel || timezone}`;
};

export const relative = (d) => formatDistanceToNow(new Date(d), { addSuffix: true });

export const toISO = (d) => new Date(d).toISOString();
