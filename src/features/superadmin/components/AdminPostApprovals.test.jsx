import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  approve: vi.fn(),
  reject: vi.fn(),
  refetch: vi.fn(),
  query: vi.fn(),
}));

vi.mock('../api.js', () => ({
  useApproveAdminPostMutation: () => [mocks.approve, { isLoading: false }],
  useRejectAdminPostMutation: () => [mocks.reject, { isLoading: false }],
  useListPendingAdminPostsQuery: mocks.query,
}));

import { AdminPostApprovals } from './AdminPostApprovals.jsx';

const renderQueue = () => render(<MemoryRouter><AdminPostApprovals /></MemoryRouter>);

const post = {
  id: 55,
  user_id: 8,
  user_email: 'author@example.test',
  title: 'Spring launch',
  content_text: 'Introducing our new product',
  platforms: ['linkedin'],
  scheduled_at: '2026-12-22T10:00:00Z',
  media_url: null,
  can_admin_decide: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.query.mockReturnValue({ data: { pending: [post], count: 1 }, isLoading: false, isError: false, isFetching: false, refetch: mocks.refetch });
  mocks.approve.mockReturnValue({ unwrap: () => Promise.resolve({ post_id: 55, status: 'approved' }) });
  mocks.reject.mockReturnValue({ unwrap: () => Promise.resolve({ post_id: 55, status: 'cancelled' }) });
});

describe('AdminPostApprovals', () => {
  it('renders the author, post content, platform, and schedule', () => {
    renderQueue();
    expect(screen.getByText(/author@example\.test/)).toBeInTheDocument();
    expect(screen.getByText('Introducing our new product')).toBeInTheDocument();
    expect(screen.getByText('linkedin')).toBeInTheDocument();
    expect(screen.getByText(/22 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view post/i })).toHaveAttribute('href', '/posts/55/view');
    expect(screen.getByText('Introducing our new product')).toHaveClass('line-clamp-2');
  });

  it('opens the full post preview when the thumbnail is selected', () => {
    renderQueue();
    fireEvent.click(screen.getByRole('button', { name: 'Preview post: Spring launch' }));
    const dialog = screen.getByRole('dialog', { name: 'Spring launch' });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Introducing our new product');
  });

  it('approves and refreshes the queue after success', async () => {
    renderQueue();
    fireEvent.click(screen.getByRole('button', { name: /approve/i }));
    await waitFor(() => expect(mocks.approve).toHaveBeenCalledWith(55));
    await waitFor(() => expect(mocks.refetch).toHaveBeenCalled());
  });

  it('requires a rejection reason and sends it with the request', async () => {
    renderQueue();
    fireEvent.click(screen.getByRole('button', { name: /reject/i }));
    const submit = screen.getByRole('button', { name: 'Reject post' });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Reason for rejection'), { target: { value: 'Please update the claim.' } });
    fireEvent.click(submit);
    await waitFor(() => expect(mocks.reject).toHaveBeenCalledWith({ postId: 55, reason: 'Please update the claim.' }));
  });

  it('shows an empty state and keeps actions unavailable before user approval', () => {
    mocks.query.mockReturnValue({ data: { pending: [], count: 0 }, isLoading: false, isError: false, refetch: mocks.refetch });
    const { rerender } = renderQueue();
    expect(screen.getByText('No posts need review')).toBeInTheDocument();
    mocks.query.mockReturnValue({ data: { pending: [{ ...post, can_admin_decide: false }], count: 1 }, isLoading: false, isError: false, refetch: mocks.refetch });
    rerender(<MemoryRouter><AdminPostApprovals /></MemoryRouter>);
    expect(screen.getByText('Actions available after user approval')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approve/i })).not.toBeInTheDocument();
  });

  it('shows loading and API errors', () => {
    mocks.query.mockReturnValue({ isLoading: true });
    const { rerender } = renderQueue();
    expect(document.querySelector('[aria-busy="true"]') || document.querySelector('.animate-pulse')).toBeTruthy();
    mocks.query.mockReturnValue({ isLoading: false, isError: true, error: { data: { detail: 'Service unavailable' } } });
    rerender(<MemoryRouter><AdminPostApprovals /></MemoryRouter>);
    expect(screen.getByText('Service unavailable')).toBeInTheDocument();
  });
});
