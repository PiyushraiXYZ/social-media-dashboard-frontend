// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  post: { id: 42, status: 'scheduled', scheduled_at: '2026-12-05T13:00:00' },
  updatePost: vi.fn(),
  submitPost: vi.fn(),
}));

vi.mock('../../posts/api.js', () => ({
  useGetPostQuery: () => ({ data: mocks.post }),
  useSubmitPostForApprovalMutation: () => [mocks.submitPost, { isLoading: false }],
  useUpdatePostMutation: () => [mocks.updatePost, { isLoading: false }],
}));

import { ScheduleDateTimePage } from './ScheduleDateTimePage.jsx';

describe('ScheduleDateTimePage timezone handling', () => {
  afterEach(() => {
    cleanup();
    mocks.updatePost.mockReset();
    mocks.submitPost.mockReset();
    mocks.post = { id: 42, status: 'scheduled', scheduled_at: '2026-12-05T13:00:00' };
  });

  it('prefills the local input and saves the unchanged UTC instant', async () => {
    mocks.updatePost.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(
      <MemoryRouter initialEntries={['/posts/42/schedule']}>
        <Routes>
          <Route path="/posts/:postId/schedule" element={<ScheduleDateTimePage />} />
          <Route path="*" element={<div>Next page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const input = await screen.findByLabelText(/Publication date and time/i);
    const localValue = new Date('2026-12-05T13:00:00Z');
    localValue.setMinutes(localValue.getMinutes() - localValue.getTimezoneOffset());
    const expectedInput = localValue.toISOString().slice(0, 16);
    expect(input).toHaveValue(expectedInput);

    fireEvent.click(screen.getByRole('button', { name: 'Save schedule' }));

    await waitFor(() => expect(mocks.updatePost).toHaveBeenCalledWith(expect.objectContaining({
      id: '42',
      scheduled_at: '2026-12-05T13:00:00.000Z',
    })));
  });

  it('sets the minimum to the next local minute and accepts a time five minutes ahead', async () => {
    mocks.post = { id: 42, status: 'draft' };
    mocks.submitPost.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(
      <MemoryRouter initialEntries={['/posts/42/schedule']}>
        <Routes><Route path="/posts/:postId/schedule" element={<ScheduleDateTimePage />} /></Routes>
      </MemoryRouter>,
    );

    const input = await screen.findByLabelText(/Publication date and time/i);
    const minimumOffset = Math.abs(new Date(input.min).getTime() - Date.now());
    expect(minimumOffset).toBeLessThan(2 * 60 * 1000);

    const future = new Date(Date.now() + 5 * 60 * 1000);
    future.setSeconds(0, 0);
    future.setMinutes(future.getMinutes() - future.getTimezoneOffset());
    fireEvent.change(input, { target: { value: future.toISOString().slice(0, 16) } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm schedule' }));

    await waitFor(() => expect(mocks.submitPost).toHaveBeenCalledWith(expect.objectContaining({ id: '42' })));
    expect(screen.queryByText('Choose a future date and time.')).not.toBeInTheDocument();
  });

  it('rejects a past time without calling the schedule mutation', async () => {
    mocks.post = { id: 42, status: 'draft' };
    render(
      <MemoryRouter initialEntries={['/posts/42/schedule']}>
        <Routes><Route path="/posts/:postId/schedule" element={<ScheduleDateTimePage />} /></Routes>
      </MemoryRouter>,
    );

    const input = await screen.findByLabelText(/Publication date and time/i);
    fireEvent.change(input, { target: { value: '2000-01-01T12:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm schedule' }));

    expect(await screen.findByText('Choose a future date and time.')).toBeInTheDocument();
    expect(mocks.submitPost).not.toHaveBeenCalled();
  });
});
