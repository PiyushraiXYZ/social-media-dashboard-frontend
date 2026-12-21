import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock('../api.js', () => ({ useListAllPostsQuery: (...args) => mocks.list(...args) }));

import { AllPostsTable } from './AllPostsTable.jsx';

function renderPosts(posts) {
  mocks.list.mockReturnValue({ data: { posts, total: posts.length }, isLoading: false, isFetching: false, isError: false });
  return render(<MemoryRouter><AllPostsTable /></MemoryRouter>);
}

describe('AllPostsTable rejection status', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows Rejected when a cancelled post has admin rejection details', () => {
    renderPosts([{ id: 1, title: 'Needs changes', status: 'cancelled', admin_rejection_reason: 'Please revise the copy' }]);
    expect(within(screen.getByRole('table')).getByText('Rejected')).toBeInTheDocument();
  });

  it('keeps a genuinely cancelled post labelled Cancelled', () => {
    renderPosts([{ id: 2, title: 'Withdrawn post', status: 'cancelled' }]);
    expect(within(screen.getByRole('table')).getByText('Cancelled')).toBeInTheDocument();
  });
});
