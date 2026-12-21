import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PostThumbnailPreview } from './PostThumbnailPreview.jsx';

describe('PostThumbnailPreview', () => {
  it('opens a larger media and post content preview from the thumbnail', () => {
    render(<PostThumbnailPreview post={{ title: 'Launch post', content_text: 'Read the announcement.', media_url: 'https://example.test/post-image.png' }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Preview post: Launch post' }));
    expect(screen.getByRole('dialog', { name: 'Launch post' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Post media' })).toHaveAttribute('src', 'https://example.test/post-image.png');
    expect(screen.getByText('Read the announcement.')).toBeInTheDocument();
  });

  it('keeps the document thumbnail and still opens text-only posts', () => {
    render(<PostThumbnailPreview post={{ title: 'Text post', content_text: 'Text only.' }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Preview post: Text post' }));
    expect(screen.getByRole('dialog', { name: 'Text post' })).toBeInTheDocument();
    expect(screen.getByText('Text only.')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Post media' })).not.toBeInTheDocument();
  });
});
