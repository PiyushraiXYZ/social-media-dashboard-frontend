import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ createPassword: vi.fn(), login: vi.fn(), verifyOtp: vi.fn(), resendOtp: vi.fn() }));
vi.mock('../api.js', () => ({
  useCreateOnboardingPasswordMutation: () => [mocks.createPassword, { isLoading: false }],
  useLoginMutation: () => [mocks.login, { isLoading: false }],
  useVerifyOnboardingOtpMutation: () => [mocks.verifyOtp, { isLoading: false }],
  useResendOnboardingOtpMutation: () => [mocks.resendOtp, { isLoading: false }],
}));

import authReducer from '../authSlice.js';
import { CreateOnboardingPasswordPage } from './OnboardingPages.jsx';

describe('first time password setup', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mocks.createPassword.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({ message: 'Password created' }) });
    mocks.login.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({ access_token: 'fresh-token', user_id: 7, email: 'person@example.com', role: 'user' }) });
  });

  it('signs the user in and opens the workspace after password creation', async () => {
    const store = configureStore({ reducer: { auth: authReducer } });
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[{ pathname: '/onboarding/create-password', state: { setupToken: 'setup-token', email: 'person@example.com', role: 'USER' } }]}>
          <Routes>
            <Route path="/onboarding/create-password" element={<CreateOnboardingPasswordPage />} />
            <Route path="/overview" element={<h1>Workspace</h1>} />
            <Route path="/login" element={<h1>Sign in</h1>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'a-secure-password' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'a-secure-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create password' }));

    expect(await screen.findByRole('heading', { name: 'Workspace' })).toBeInTheDocument();
    expect(mocks.login).toHaveBeenCalledWith({ email: 'person@example.com', password: 'a-secure-password', role: 'user' });
    expect(store.getState().auth.token).toBe('fresh-token');
  });
});
