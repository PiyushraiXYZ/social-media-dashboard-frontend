// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CalendarMonth } from './CalendarMonth.jsx';

afterEach(cleanup);

function renderList(posts) {
  return render(
    <CalendarMonth
      posts={posts}
      selectedDate={new Date('2026-12-01T00:00:00')}
      onSelectDate={() => {}}
      month={new Date('2026-12-01T00:00:00')}
      onMonthChange={() => {}}
      view="list"
      onViewChange={() => {}}
      dateFilter="all"
      onDateFilterChange={() => {}}
      onToday={() => {}}
    />
  );
}

describe('CalendarMonth list view', () => {
  it('shows every destination for a scheduled post', () => {
    renderList([{
      id: 1,
      title: 'Launch announcement',
      scheduled_at: '2026-12-01T12:00:00Z',
      platforms: [['facebook', 'instagram']],
    }]);

    expect(screen.getByText('Launch announcement')).toBeInTheDocument();
    expect(screen.getByText('Facebook')).toBeInTheDocument();
    expect(screen.getByText('Instagram')).toBeInTheDocument();
  });

  it('falls back to the singular platform field and explains when no destination is returned', () => {
    renderList([
      { id: 1, title: 'Single destination', scheduled_at: '2026-12-01T12:00:00Z', platform: 'linkedin' },
      { id: 2, title: 'Unknown destination', scheduled_at: '2026-12-02T12:00:00Z' },
    ]);

    expect(screen.getByText('Linkedin')).toBeInTheDocument();
    expect(screen.getByText('No platform information')).toBeInTheDocument();
  });
});
