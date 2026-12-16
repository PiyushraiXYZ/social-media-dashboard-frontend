import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ upload: vi.fn(), isLoading: false }));
vi.mock('../api.js', () => ({
  useUploadProfilePictureMutation: () => [mocks.upload, { isLoading: mocks.isLoading }],
}));

import authReducer from '../authSlice.js';
import { ProfilePage } from './ProfilePage.jsx';

function renderProfile({ role = 'USER', profile_image = null } = {}) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        token: 'token',
        user: { id: 9, name: 'Piyush Rai', email: 'piyush@example.com', role, profile_image },
        status: 'authenticated',
        error: null,
      },
    },
  });
  const view = render(<Provider store={store}><MemoryRouter><ProfilePage /></MemoryRouter></Provider>);
  return { ...view, store };
}

describe('profile picture experience', () => {
  beforeEach(() => {
    mocks.upload.mockReset();
    mocks.isLoading = false;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:profile-preview') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  });
  it.each(['USER', 'ADMIN', 'SUPER_ADMIN'])('shows the current image and fallback for %s accounts', (role) => {
    const { rerender } = renderProfile({ role, profile_image: 'https://images.example/current.jpg' });
    expect(screen.getByRole('img', { name: 'Piyush Rai profile picture' })).toHaveAttribute('src', 'https://images.example/current.jpg');
    rerender(<Provider store={configureStore({ reducer: { auth: authReducer }, preloadedState: { auth: { token: 'token', user: { id: 9, name: 'Piyush Rai', email: 'piyush@example.com', role, profile_image: null }, status: 'authenticated', error: null } } })}><MemoryRouter><ProfilePage /></MemoryRouter></Provider>);
    expect(screen.getByRole('img', { name: 'Piyush Rai profile initials' })).toHaveTextContent('PR');
  });

  it('previews a selected picture and cancels without sending a request', () => {
    renderProfile();
    const input = screen.getByLabelText('Choose a profile picture');
    fireEvent.change(input, { target: { files: [new File(['image'], 'avatar.png', { type: 'image/png' })] } });
    expect(screen.getByRole('img', { name: 'Piyush Rai profile picture' })).toHaveAttribute('src', 'blob:profile-preview');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('img', { name: 'Piyush Rai profile initials' })).toHaveTextContent('PR');
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('rejects unsupported and oversized files before calling the API', () => {
    renderProfile();
    const input = screen.getByLabelText('Choose a profile picture');
    fireEvent.change(input, { target: { files: [new File(['text'], 'notes.txt', { type: 'text/plain' })] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a JPG, JPEG, PNG, or WebP image.');
    fireEvent.change(input, { target: { files: [new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })] } });
    expect(screen.getByRole('alert')).toHaveTextContent('The image must be 5 MB or smaller.');
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('disables upload controls while an upload is in progress', () => {
    mocks.isLoading = true;
    renderProfile();
    fireEvent.change(screen.getByLabelText('Choose a profile picture'), {
      target: { files: [new File(['image'], 'avatar.png', { type: 'image/png' })] },
    });
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('uploads the selected image and immediately updates the shared user state', async () => {
    mocks.upload.mockReturnValue({ unwrap: () => Promise.resolve({ success: true, data: { profile_image: 'https://images.example/new.jpg' } }) });
    const { store } = renderProfile();
    fireEvent.change(screen.getByLabelText('Choose a profile picture'), {
      target: { files: [new File(['image'], 'avatar.webp', { type: 'image/webp' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Profile picture updated successfully.');
    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.upload.mock.calls[0][0].get('profile_picture').name).toBe('avatar.webp');
    expect(store.getState().auth.user.profile_image).toBe('https://images.example/new.jpg');
  });

  it.each([
    [400, 'The image could not be accepted. Choose a valid JPG, PNG, or WebP image.'],
    [401, 'Your session has expired. Sign in again, then retry.'],
    [413, 'The image is too large. Choose an image up to 5 MB.'],
    [500, 'We could not save your profile picture. Please try again.'],
    [502, 'The image service is temporarily unavailable. Please try again.'],
  ])('keeps the saved picture and shows an actionable message for HTTP %s', async (status, message) => {
    mocks.upload.mockReturnValue({ unwrap: () => Promise.reject({ status }) });
    const { store } = renderProfile({ profile_image: 'https://images.example/current.jpg' });
    fireEvent.change(screen.getByLabelText('Choose a profile picture'), {
      target: { files: [new File(['image'], 'avatar.jpg', { type: 'image/jpeg' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('img', { name: 'Piyush Rai profile picture' })).toHaveAttribute('src', 'blob:profile-preview');
    expect(store.getState().auth.user.profile_image).toBe('https://images.example/current.jpg');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Upload' })).toBeEnabled());
  });
});
