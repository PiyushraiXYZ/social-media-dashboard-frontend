import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ trigger: vi.fn() }));
vi.mock('../features/auth/api.js', () => ({
  useLazyGetMeQuery: () => [mocks.trigger],
}));

import authReducer from '../features/auth/authSlice.js';
import { useBootstrapAuth } from './useBootstrapAuth.js';

function BootstrapProbe() {
  useBootstrapAuth();
  return null;
}

describe('authenticated profile hydration', () => {
  beforeEach(() => {
    mocks.trigger.mockReset();
    mocks.trigger.mockReturnValue({
      unwrap: () => Promise.resolve({
        id: 9,
        email: 'piyush@example.com',
        role: 'USER',
        profile_image: 'https://images.example/persisted.jpg',
      }),
    });
  });

  it('restores the server-backed profile picture from /auth/me', async () => {
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          token: 'existing-token',
          user: { id: 9, email: 'piyush@example.com', role: 'USER' },
          status: 'authenticated',
          error: null,
        },
      },
    });
    render(<Provider store={store}><BootstrapProbe /></Provider>);

    await waitFor(() => expect(store.getState().auth.user.profile_image).toBe('https://images.example/persisted.jpg'));
    expect(mocks.trigger).toHaveBeenCalledTimes(1);
  });
});
