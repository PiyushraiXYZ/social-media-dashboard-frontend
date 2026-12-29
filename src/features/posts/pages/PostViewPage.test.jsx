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
    expect(screen.getByText('View only')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows a secure LinkedIn link only for a successfully published target', () => {
    mocks.post = {
      data: {
        post: {
          id: 43,
          status: 'published',
          platforms: ['linkedin', 'facebook'],
          targets: [
            { platform: 'linkedin', status: 'posted', published_url: 'https://www.linkedin.com/posts/example' },
            { platform: 'facebook', status: 'posted', published_url: 'https://facebook.com/example' },
            { platform: 'linkedin', status: 'failed', published_url: 'https://www.linkedin.com/posts/failed' },
            { platform: 'linkedin', status: 'posted', published_url: null },
          ],
        },
      },
    };

    render(
      <MemoryRouter initialEntries={['/posts/43/view']}>
        <Routes>
          <Route path="/posts/:postId/view" element={<PostViewPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'View on LinkedIn (opens in a new tab)' });
    expect(link).toHaveAttribute('href', 'https://www.linkedin.com/posts/example');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: 'View on Facebook (opens in a new tab)' })).toHaveAttribute(
      'href',
      'https://facebook.com/example',
    );
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('keeps platform chips unchanged when targets are missing or have no URL', () => {
    mocks.post = { id: 44, platforms: ['facebook'], targets: undefined };

    render(
      <MemoryRouter initialEntries={['/posts/44/view']}>
        <Routes>
          <Route path="/posts/:postId/view" element={<PostViewPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Facebook')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
