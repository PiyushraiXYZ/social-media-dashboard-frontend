// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ post: null }));

vi.mock('../api.js', () => ({
  useGetPostQuery: () => ({ data: mocks.post }),
}));

import { PostViewPage } from './PostViewPage.jsx';

afterEach(() => {
  cleanup();
  mocks.post = null;
});

describe('PostViewPage', () => {
  it('shows the full post content and image without action controls', () => {
    mocks.post = {
      id: 42,
      title: 'Launch announcement',
      content_text: 'The full generated caption.',
      media_url: 'https://example.com/generated.png',
      platforms: ['linkedin'],
      status: 'awaiting_admin_approval',
      scheduled_at: '2026-12-10T09:00:00Z',
    };

    render(
      <MemoryRouter initialEntries={['/posts/42/view']}>
        <Routes>
          <Route path="/posts/:postId/view" element={<PostViewPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('The full generated caption.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Post media' })).toHaveAttribute(
      'src',
      'https://example.com/generated.png',
    );
    expect(screen.getByText('VIEW ONLY')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
