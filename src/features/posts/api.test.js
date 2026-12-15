import { describe, expect, it } from 'vitest';
import { buildGeneratePostPayload } from './api.js';

describe('generate post request payload', () => {
  it('sends only the existing post ID and image flag for regeneration', () => {
    expect(buildGeneratePostPayload({ post_id: 63, generate_image: true })).toEqual({
      post_id: 63,
      generate_image: true,
    });
  });

  it('includes an original title only when an older draft needs it supplied', () => {
    expect(buildGeneratePostPayload({ post_id: 63, generate_image: false, title: 'Original topic' })).toEqual({
      title: 'Original topic',
      post_id: 63,
      generate_image: false,
    });
  });

  it('sends a non-empty creative direction and preserves generation fields', () => {
    expect(buildGeneratePostPayload({
      title: 'AI for teams',
      creative_direction: '  Clear and practical  ',
      platforms: ['linkedin'],
      generate_image: true,
      scheduled_at: '2026-12-08T10:00:00.000Z',
    })).toEqual({
      title: 'AI for teams',
      creative_direction: 'Clear and practical',
      platforms: ['linkedin'],
      generate_image: true,
      scheduled_at: '2026-12-08T10:00:00.000Z',
    });
  });

  it('omits an empty creative direction', () => {
    expect(buildGeneratePostPayload({
      creative_direction: '  ',
      platforms: ['linkedin'],
      generate_image: false,
    })).toEqual({ platforms: ['linkedin'], generate_image: false });
  });

  it('includes the selected brand so generated posts retain their brand attribution', () => {
    expect(buildGeneratePostPayload({
      title: 'Brand campaign',
      brand_id: 14,
      generate_image: false,
    })).toEqual({
      title: 'Brand campaign',
      brand_id: 14,
      generate_image: false,
    });
  });

  it('trims and includes regeneration feedback without mixing it with creative direction', () => {
    expect(buildGeneratePostPayload({
      post_id: 63,
      generate_image: false,
      creative_direction: 'Keep the original tone',
      regeneration_feedback: '  Make the opening shorter.  ',
    })).toEqual({
      creative_direction: 'Keep the original tone',
      regeneration_feedback: 'Make the opening shorter.',
      post_id: 63,
      generate_image: false,
    });
  });

  it('omits blank regeneration feedback for initial generation and first regeneration', () => {
    expect(buildGeneratePostPayload({
      post_id: 63,
      generate_image: true,
      regeneration_feedback: '  ',
    })).toEqual({ post_id: 63, generate_image: true });
    expect(buildGeneratePostPayload({
      title: 'First draft',
      generate_image: true,
    })).toEqual({ title: 'First draft', generate_image: true });
  });
});
