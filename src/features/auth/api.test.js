import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/apiClient.js';
import { authApi } from './api.js';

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
