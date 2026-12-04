import { format, formatDistanceToNow } from 'date-fns';

export function parseServerDate(value) {
  if (value instanceof Date) return value;
  try {
    if (value == null || value === '') return new Date(Number.NaN);
    if (typeof value === 'string') {
      const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
      return new Date(hasTimezone ? value : `${value}Z`);
    }
    return new Date(value);
  } catch {
    return new Date(Number.NaN);
  }
}

export const fmtLocal = (d, pattern = 'dd MMM · h:mm a') => {
  const date = parseServerDate(d);
  if (Number.isNaN(date.getTime())) return '—';

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zoneLabel = new Intl.DateTimeFormat(undefined, {
    timeZoneName: 'short',
  })
    .formatToParts(date)
    .find((part) => part.type === 'timeZoneName')?.value;

  return `${format(date, pattern)} ${zoneLabel || timezone}`;
};

export const relative = (d) => formatDistanceToNow(parseServerDate(d), { addSuffix: true });

export const toISO = (d) => parseServerDate(d).toISOString();
