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
});
