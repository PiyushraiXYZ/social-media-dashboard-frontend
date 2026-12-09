// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PostApprovalQueue } from './PostApprovalQueue.jsx';

const post = {
  id: 42,
  title: 'A more thoughtful launch',
  content_text: 'A launch announcement with useful details.',
  scheduled_at: '2026-12-10T14:30:00+05:30',
  platforms: ['linkedin'],
  media_url: 'https://example.com/launch.png',
  ai_generated: true,
  trigger_type: 'calendar',
  trigger_name: 'December launch campaign',
  hr_status: 'pending',
};

afterEach(cleanup);

function renderQueue(props) {
  return render(<MemoryRouter><PostApprovalQueue {...props} /></MemoryRouter>);
}

describe('post approval queue', () => {
  it('renders API content, schedule, platform, media, and AI metadata', () => {
    renderQueue({ stage: 'hr', posts: [post], count: 1, onApprove: vi.fn(), onReject: vi.fn() });

    expect(screen.getByText('A more thoughtful launch')).toBeInTheDocument();
    expect(screen.getByText('A launch announcement with useful details.')).toBeInTheDocument();
    expect(screen.getByText('AI generated')).toBeInTheDocument();
    expect(screen.getByText(/December Launch Campaign/)).toBeInTheDocument();
    expect(screen.getByText(/10 Dec/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Post media preview' })).toHaveAttribute('src', post.media_url);
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
  });

  it('withholds admin decisions until User review is complete', () => {
    renderQueue({ stage: 'admin', posts: [{ ...post, can_admin_decide: false }], onApprove: vi.fn(), onReject: vi.fn() });

    expect(screen.getByText('Waiting for User review')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View post' })).toBeInTheDocument();
  });

  it('requires a trimmed rejection reason and submits it on success', async () => {
    const onReject = vi.fn().mockResolvedValue({});
    renderQueue({ stage: 'hr', posts: [post], onApprove: vi.fn(), onReject });

    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reject post' }));
    expect(screen.getByText('Enter a reason before rejecting this post.')).toBeInTheDocument();
    expect(onReject).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('textbox', { name: 'Reason for rejection' }), { target: { value: '  Please update the date.  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reject post' }));

    await waitFor(() => expect(onReject).toHaveBeenCalledWith({ postId: 42, reason: 'Please update the date.' }));
    expect(await screen.findByText('Post rejected. The review queue has been updated.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the reason dialog open and displays backend errors', async () => {
    const onReject = vi.fn().mockRejectedValue({ data: { detail: 'Rejection is not allowed for this post.' } });
    renderQueue({ stage: 'admin', posts: [{ ...post, can_admin_decide: true }], onApprove: vi.fn(), onReject });

    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reason for rejection' }), { target: { value: 'Needs revision' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reject post' }));

    expect(await screen.findByText('Rejection is not allowed for this post.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Reason for rejection' })).toHaveValue('Needs revision');
  });

  it('shows success and refreshes the queue after approval', async () => {
    const onApprove = vi.fn().mockResolvedValue({});
    const refetch = vi.fn().mockResolvedValue({});
    renderQueue({ stage: 'admin', posts: [{ ...post, can_admin_decide: true }], onApprove, onReject: vi.fn(), refetch });

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(onApprove).toHaveBeenCalledWith(42));
    expect(await screen.findByText('Post approved. The review queue has been updated.')).toBeInTheDocument();
    expect(refetch).toHaveBeenCalled();
  });
});
