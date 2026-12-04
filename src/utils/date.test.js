import { describe, expect, it } from 'vitest';
import { fmtLocal, parseServerDate } from './date.js';

describe('parseServerDate', () => {
  it('treats timezone-less server timestamps as UTC', () => {
    expect(parseServerDate('2026-12-05T13:00:00').toISOString()).toBe('2026-12-05T13:00:00.000Z');
  });

  it('preserves instants with explicit UTC offsets', () => {
    const expected = '2026-12-05T13:00:00.000Z';
    for (const value of [
      '2026-12-05T13:00:00Z',
      '2026-12-05T13:00:00+00:00',
      '2026-12-05T18:30:00+05:30',
    ]) {
      expect(parseServerDate(value).toISOString()).toBe(expected);
    }
  });

  it('returns Date objects unchanged and invalid dates without throwing', () => {
    const date = new Date('2026-12-05T13:00:00Z');
    expect(parseServerDate(date)).toBe(date);
    expect(Number.isNaN(parseServerDate('not-a-date').getTime())).toBe(true);
    expect(fmtLocal('not-a-date')).toBe('—');
  });

  it('formats the server instant in the active device timezone', () => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const expected = timezone === 'Asia/Kolkata'
      ? '6:30 PM'
      : timezone === 'America/New_York'
        ? '8:00 AM'
        : null;
    if (expected) expect(fmtLocal('2026-12-05T13:00:00', 'h:mm a')).toContain(expected);
  });
});
