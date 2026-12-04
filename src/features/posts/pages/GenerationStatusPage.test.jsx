// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import postsReducer, { setGeneration } from '../postsSlice.js';
import { apiClient } from '../../../lib/apiClient.js';

const mocks = vi.hoisted(() => ({ statusResponse: null, post: null, fetchStatus: vi.fn(), updatePost: vi.fn(), generatePost: vi.fn(), publishPost: vi.fn() }));

vi.mock('../api.js', () => ({
  useLazyGetGenerateStatusQuery: () => [mocks.fetchStatus],
  useGetPostQuery: () => ({ data: mocks.post || { id: 86, content_text: 'saved caption', platforms: ['linkedin'], status: 'draft' } }),
  useSubmitPostForApprovalMutation: () => [vi.fn(), { isLoading: false }],
  useUpdatePostMutation: () => [mocks.updatePost, { isLoading: false }],
  useGeneratePostMutation: () => [mocks.generatePost, { isLoading: false }],
}));

vi.mock('../../publication/api.js', () => ({
  usePublishPostMutation: () => [mocks.publishPost, { isLoading: false }],
}));

import { GenerationStatusPage } from './GenerationStatusPage.jsx';
import { PostEditorPage } from './PostEditorPage.jsx';
import { PublishConfirmPage } from '../../publication/pages/PublishConfirmPage.jsx';
import { ActivityDetailPage } from '../../publication/pages/ActivityDetailPage.jsx';

function setup(initialEntry = '/posts/generation/task-1') {
  const store = configureStore({
    reducer: { posts: postsReducer, [apiClient.reducerPath]: apiClient.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(apiClient.middleware),
  });
  store.dispatch(setGeneration({
    status: 'queued',
    taskId: 'task-1',
    request: { title: 'Generated post', publishMode: 'now' },
    result: null,
    stages: [],
  }));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/posts/generation/:taskId" element={<GenerationStatusPage />} />
          <Route path="/posts/:postId/edit" element={<PostEditorPage />} />
          <Route path="/publish/:postId/confirm" element={<PublishConfirmPage />} />
          <Route path="/publish/:postId/activity" element={<ActivityDetailPage />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  return store;
}

const formattedCaption = () => [
  '\u{1F680} A complete AI-generated caption with original formatting.',
  '',
  '## Key points',
  '\u2022 Preserve every generated bullet.',
  '\u2022 Keep emojis such as \u2728 intact.',
  '',
  'Join the conversation at https://example.com.',
  '',
  '#AI #SocialMedia #LaunchDay',
  '',
  'Supporting details keep this generated caption within its required length. '.repeat(20),
].join('\n');

describe('generated caption handoff', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.statusResponse = null;
    mocks.post = null;
    mocks.fetchStatus.mockReset();
    mocks.fetchStatus.mockImplementation(() => ({ unwrap: () => Promise.resolve(mocks.statusResponse) }));
    mocks.updatePost.mockReset();
    mocks.updatePost.mockImplementation((values) => ({ unwrap: () => {
      mocks.post = { ...(mocks.post || {}), ...values, media_url: values.image_url || values.media_url || mocks.post?.media_url };
      return Promise.resolve({});
    } }));
    mocks.generatePost.mockReset();
    mocks.generatePost.mockImplementation(() => ({ unwrap: () => Promise.resolve({ task_id: 'task-retry' }) }));
    mocks.publishPost.mockReset();
    mocks.publishPost.mockImplementation(() => ({ unwrap: () => Promise.resolve({}) }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('preserves a formatted successful caption through editor, save, and post details', async () => {
    const caption = formattedCaption();
    mocks.post = { id: 86, title: 'Generated post', content_text: caption, media_url: 'https://example.com/image.png', platforms: ['linkedin'], status: 'draft' };
    mocks.statusResponse = {
      status: 'SUCCESS',
      result: { post_id: 86, caption, posts: [{ id: 86, caption: 'stale short caption' }] },
    };

    setup();
    await waitFor(() => expect(document.querySelector('.whitespace-pre-wrap')?.textContent).toBe(caption));
    fireEvent.click(screen.getByRole('button', { name: 'Edit generated post' }));
    const editor = await screen.findByRole('textbox');
    expect(editor).toHaveValue(caption);

    const editedCaption = `${caption}\n\n\u{1F9E0} One more formatted paragraph.`;
    fireEvent.change(editor, { target: { value: editedCaption } });
    expect(editor).toHaveValue(editedCaption);
    fireEvent.click(screen.getByRole('button', { name: 'Save caption' }));
    await waitFor(() => expect(mocks.updatePost).toHaveBeenCalledWith({ id: '86', content_text: editedCaption, image_url: 'https://example.com/image.png' }));

    mocks.post = { id: 86, title: 'Generated post', content_text: editedCaption, platforms: ['linkedin'], status: 'draft' };
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    await waitFor(() => expect(document.querySelector('p.whitespace-pre-wrap')?.textContent).toBe(editedCaption));
  });

  it('blocks AI caption saves below the 1,001-code-point minimum', async () => {
    const caption = formattedCaption();
    mocks.statusResponse = { status: 'SUCCESS', result: { post_id: 86, caption } };
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit generated post' }));

    const editor = await screen.findByRole('textbox');
    fireEvent.change(editor, { target: { value: '\u{1F680}'.repeat(1000) } });
    expect(screen.getByText('1000 / 2000 characters (required range: 1001-2000)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save caption' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Publish now' })).toBeDisabled();
    expect(mocks.updatePost).not.toHaveBeenCalled();
  });

  it('allows an AI-created post to be saved with an intentionally empty caption', async () => {
    const caption = formattedCaption();
    mocks.statusResponse = { status: 'SUCCESS', result: { post_id: 86, caption } };
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit generated post' }));

    const editor = await screen.findByRole('textbox');
    fireEvent.change(editor, { target: { value: '' } });
    expect(screen.getByText('0 / 2000 characters (optional; otherwise 1001-2000)')).toBeInTheDocument();
    expect(screen.queryByText(/AI-generated captions must contain at least 1001 characters/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save caption' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Publish now' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Save caption' }));
    await waitFor(() => expect(mocks.updatePost).toHaveBeenCalledWith({ id: '86', content_text: '' }));
  });

  it('shows an actionable error and retry option when generation returns over 2,000 code points', async () => {
    const caption = '\u{1F680}'.repeat(2001);
    mocks.statusResponse = { status: 'SUCCESS', result: { post_id: 86, caption } };
    setup();

    expect(await screen.findByText(/above the 2000-character limit/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry generation' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publish now' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit generated post' }));
    const editor = await screen.findByRole('textbox');
    expect(editor).toHaveValue(caption);
    expect(screen.getByText('2001 / 2000 characters (required range: 1001-2000)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save caption' })).toBeDisabled();
  });

  it('shows an actionable error and retry option when generation returns fewer than 1,001 code points', async () => {
    mocks.statusResponse = { status: 'SUCCESS', result: { post_id: 86, caption: 'Short generated caption.' } };
    setup();

    expect(await screen.findByText(/must contain 1001-2000 characters/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry generation' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publish now' })).not.toBeInTheDocument();
  });

  it('keeps the generated caption hidden while the task is still running', async () => {
    mocks.statusResponse = { status: 'PENDING', result: { caption: 'not ready yet' } };
    setup();
    await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalledWith('task-1'));
    expect(screen.queryByText('not ready yet')).not.toBeInTheDocument();
    expect(screen.queryByText('AI response')).not.toBeInTheDocument();
  });

  it('does not show a caption when generation fails', async () => {
    mocks.statusResponse = { status: 'FAILURE', result: { caption: 'failed result' }, error: 'Generation failed' };
    setup();
    expect(await screen.findAllByText('Generation failed')).toHaveLength(2);
    expect(screen.queryByText('failed result')).not.toBeInTheDocument();
    expect(screen.queryByText('AI response')).not.toBeInTheDocument();
  });

  it('shows the complete formatted caption in post activity details', async () => {
    const caption = formattedCaption();
    mocks.post = { id: 86, title: 'Release', content_text: caption, platforms: ['linkedin'], status: 'published' };
    setup('/publish/86/activity');
    await waitFor(() => expect(document.querySelector('p.whitespace-pre-wrap')?.textContent).toBe(caption));
  });

  it('uses the generation endpoint and enters the task status flow when regenerating a post', async () => {
    const caption = formattedCaption();
    mocks.statusResponse = { status: 'PENDING' };
    mocks.post = {
      id: 86,
      generation_title: 'Regenerate topic',
      content_text: caption,
      media_url: 'https://example.com/image.png',
      platforms: [],
      status: 'draft',
    };

    setup('/posts/86/edit');
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate post' }));

    await screen.findByText('Generation activity');
    expect(mocks.generatePost).toHaveBeenCalledWith({
      post_id: 86,
      generate_image: true,
    });
    await waitFor(() => expect(mocks.fetchStatus).toHaveBeenCalledWith('task-retry'));
  });

  it('polls regeneration to success, returns to the editor with both values, and saves them before publishing', async () => {
    const caption = formattedCaption();
    const regeneratedCaption = `${formattedCaption()}Regenerated details.`;
    mocks.statusResponse = {
      status: 'SUCCESS',
      result: { post_id: 86, caption: regeneratedCaption, image_url: 'https://example.com/new-image.png' },
    };
    mocks.post = {
      id: 86,
      generation_title: 'Original launch topic',
      content_text: caption,
      media_url: 'https://example.com/old-image.png',
      platforms: ['linkedin'],
      status: 'draft',
    };
    setup('/posts/86/edit');
    const editorBeforeRegeneration = await screen.findByRole('textbox');
    await waitFor(() => expect(localStorage.getItem('post-generation-title:86')).toBe('Original launch topic'));
    fireEvent.change(editorBeforeRegeneration, { target: { value: 'User edited caption before regeneration' } });
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate post' }));

    await screen.findByText('Generation activity');
    expect(mocks.generatePost).toHaveBeenCalledWith({
      post_id: 86,
      generate_image: true,
    });
    expect(await screen.findByText('Regeneration complete')).toBeInTheDocument();
    const editor = await screen.findByRole('textbox');
    expect(editor).toHaveValue(regeneratedCaption);
    fireEvent.click(screen.getByRole('button', { name: 'Save caption' }));
    await waitFor(() => expect(mocks.updatePost).toHaveBeenCalledWith({
      id: '86',
      content_text: regeneratedCaption,
      image_url: 'https://example.com/new-image.png',
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    await waitFor(() => expect(document.querySelector('p.whitespace-pre-wrap')?.textContent).toBe(regeneratedCaption));
    expect(screen.getByRole('img', { name: 'Publication media' })).toHaveAttribute('src', 'https://example.com/new-image.png');
    fireEvent.click(screen.getByRole('button', { name: 'Publish to 1 destination' }));
    await waitFor(() => expect(mocks.publishPost).toHaveBeenCalledWith('86'));
    expect(mocks.generatePost).toHaveBeenCalledTimes(1);
    expect(mocks.updatePost).toHaveBeenCalledTimes(2);
    expect(mocks.updatePost).toHaveBeenLastCalledWith({
      id: '86',
      content_text: regeneratedCaption,
      image_url: 'https://example.com/new-image.png',
    });
  });

  it('asks once for a missing original title and shows the backend error clearly', async () => {
    mocks.post = {
      id: 86,
      content_text: formattedCaption(),
      media_url: 'https://example.com/image.png',
      platforms: ['linkedin'],
      status: 'draft',
    };
    mocks.generatePost.mockImplementation(() => ({ unwrap: () => Promise.reject({
      data: { detail: 'The supplied original title is invalid.' },
    }) }));

    setup('/posts/86/edit');
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate post' }));
    const titleInput = await screen.findByRole('textbox', { name: 'Original title or topic' });
    fireEvent.change(titleInput, { target: { value: 'Original saved topic' } });
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }));

    expect(await screen.findAllByText('The supplied original title is invalid.')).toHaveLength(2);
    expect(mocks.generatePost).toHaveBeenCalledWith({
      post_id: 86,
      generate_image: true,
      title: 'Original saved topic',
    });
  });

  it('rejects regeneration for expired or non-draft posts without sending a request', async () => {
    mocks.post = {
      id: 86,
      generation_title: 'Original topic',
      content_text: formattedCaption(),
      platforms: ['linkedin'],
      status: 'expired',
    };

    setup('/posts/86/edit');
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate post' }));

    expect(await screen.findByText(/Only draft posts can be regenerated/)).toBeInTheDocument();
    expect(mocks.generatePost).not.toHaveBeenCalled();
  });

  it('asks for the original topic instead of using a caption when the title is unavailable', async () => {
    const caption = formattedCaption();
    mocks.statusResponse = { status: 'PENDING' };
    mocks.post = {
      id: 86,
      content_text: caption,
      media_url: 'https://example.com/image.png',
      platforms: ['linkedin'],
      status: 'draft',
    };

    setup('/posts/86/edit');
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate post' }));

    expect(await screen.findByText(/Enter the topic used for its first generation/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Original title or topic' })).toBeInTheDocument();
    expect(mocks.generatePost).not.toHaveBeenCalled();
  });

  it('keeps the editor visible and shows the backend error when generation cannot start', async () => {
    mocks.post = {
      id: 86,
      title: 'Regenerate topic',
      content_text: formattedCaption(),
      platforms: ['linkedin'],
      status: 'draft',
    };
    mocks.generatePost.mockImplementation(() => ({
      unwrap: () => Promise.reject({
        data: { detail: 'The post cannot be regenerated.' },
      }),
    }));

    setup('/posts/86/edit');
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate post' }));

    expect(await screen.findByText('The post cannot be regenerated.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Give your idea its final shape.' })).toBeInTheDocument();
  });
});
