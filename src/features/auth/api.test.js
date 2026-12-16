import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/apiClient.js';
import { authApi } from './api.js';
import authReducer, { setCredentials } from './authSlice.js';

function createStore() {
  return configureStore({
    reducer: { [apiClient.reducerPath]: apiClient.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(apiClient.middleware),
  });
}

describe('password recovery API requests', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the email to the public forgot-password endpoint', async () => {
    const fetchMock = vi.fn(async (request) => new Response(
      JSON.stringify({ message: 'If an account exists, a reset link has been sent.' }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    ));
    vi.stubGlobal('fetch', fetchMock);
    const store = createStore();

    await store.dispatch(authApi.endpoints.forgotPassword.initiate({ email: 'person@example.com' })).unwrap();

    const request = fetchMock.mock.calls[0][0];
    expect(new URL(request.url).pathname).toMatch(/\/auth\/forgot-password$/);
    expect(request.method).toBe('POST');
    expect(await request.clone().json()).toEqual({ email: 'person@example.com' });
  });

  it('posts the reset token and new password using the backend contract', async () => {
    const fetchMock = vi.fn(async () => new Response(
      JSON.stringify({ message: 'Password reset successfully.' }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    ));
    vi.stubGlobal('fetch', fetchMock);
    const store = createStore();

    await store.dispatch(authApi.endpoints.resetPassword.initiate({
      token: 'reset-token',
      newPassword: 'secure-password',
    })).unwrap();

    const request = fetchMock.mock.calls[0][0];
    expect(new URL(request.url).pathname).toMatch(/\/auth\/reset-password$/);
    expect(request.method).toBe('POST');
    expect(await request.clone().json()).toEqual({
      token: 'reset-token',
      new_password: 'secure-password',
    });
  });
});

describe('profile picture API', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uploads multipart image data with the existing bearer token', async () => {
    const fetchMock = vi.fn(async () => new Response(
      JSON.stringify({ success: true, data: { profile_image: 'https://images.example/profile.jpg' } }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    ));
    vi.stubGlobal('fetch', fetchMock);
    const store = configureStore({
      reducer: { auth: authReducer, [apiClient.reducerPath]: apiClient.reducer },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(apiClient.middleware),
    });
    store.dispatch(setCredentials({ access_token: 'existing-token', user_id: 7, email: 'member@example.com', role: 'USER' }));
    const formData = new FormData();
    formData.append('profile_picture', new Blob(['picture'], { type: 'image/png' }), 'avatar.png');

    await store.dispatch(authApi.endpoints.uploadProfilePicture.initiate(formData)).unwrap();

    const request = fetchMock.mock.calls[0][0];
    expect(new URL(request.url).pathname).toBe('/api/profile/upload-picture');
    expect(request.method).toBe('POST');
    expect(request.headers.get('authorization')).toBe('Bearer existing-token');
    expect(request.headers.get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
    expect(request.body).not.toBeNull();
  });
});
