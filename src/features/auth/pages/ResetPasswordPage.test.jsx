import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ resetPassword: vi.fn(), isLoading: false }));

vi.mock('../api.js', () => ({
  useResetPasswordMutation: () => [mocks.resetPassword, { isLoading: mocks.isLoading }],
}));

import { ResetPasswordPage } from './ResetPasswordPage.jsx';

function SearchText() {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
}

function setup(path = '/reset-password?token=reset-secret') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/reset-password"
          element={
            <>
              <ResetPasswordPage />
              <SearchText />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('reset password', () => {
  beforeEach(() => {
    mocks.resetPassword.mockReset();
    mocks.isLoading = false;
  });

  afterEach(cleanup);

  it('removes the token from the URL and validates password length and confirmation', async () => {
    setup();
    await waitFor(() => expect(screen.getByTestId('location-search')).toBeEmptyDOMElement());

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'short' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
    expect(await screen.findByText('Password must be at least 8 characters')).toBeTruthy();
    expect(mocks.resetPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'password1' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'password2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
    expect(mocks.resetPassword).not.toHaveBeenCalled();
  });

  it('submits the URL token with the new password and confirms success', async () => {
    mocks.resetPassword.mockReturnValue({
      unwrap: () => Promise.resolve({ message: 'Password reset successfully. You can now sign in.' }),
    });
    setup();
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'secure-pass-1' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'secure-pass-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    await waitFor(() => expect(mocks.resetPassword).toHaveBeenCalledWith({
      token: 'reset-secret',
      newPassword: 'secure-pass-1',
    }));
    expect(await screen.findByText('Password reset successfully. You can now sign in.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Return to sign in' })).toHaveAttribute('href', '/login');
  });

  it('shows an invalid or expired token error and offers another reset link', async () => {
    mocks.resetPassword.mockReturnValue({
      unwrap: () => Promise.reject({
        data: { detail: 'This reset link is invalid or has expired. Request a new reset link.' },
      }),
    });
    setup();
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'secure-pass-1' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'secure-pass-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This reset link is invalid or has expired.');
    expect(screen.getByRole('link', { name: 'Request another reset link' })).toHaveAttribute('href', '/forgot-password');
    expect(screen.queryByLabelText('New password')).toBeNull();
  });

  it('offers a new reset link when the token is missing', () => {
    setup('/reset-password');
    expect(screen.getByRole('alert')).toHaveTextContent('This reset link is missing');
    expect(screen.getByRole('link', { name: 'Request another reset link' })).toHaveAttribute('href', '/forgot-password');
    expect(mocks.resetPassword).not.toHaveBeenCalled();
  });
});
