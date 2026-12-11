import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ forgotPassword: vi.fn(), isLoading: false }));

vi.mock('../api.js', () => ({
  useForgotPasswordMutation: () => [mocks.forgotPassword, { isLoading: mocks.isLoading }],
}));

import { ForgotPasswordPage } from './ForgotPasswordPage.jsx';

function setup() {
  return render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  );
}

describe('forgot password', () => {
  beforeEach(() => {
    mocks.forgotPassword.mockReset();
    mocks.isLoading = false;
  });

  afterEach(cleanup);

  it('validates the email and submits a generic reset request', async () => {
    mocks.forgotPassword.mockReturnValue({
      unwrap: () => Promise.resolve({
        message: 'If an account exists for this email, a password reset link has been sent.',
      }),
    });
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText('Email is required')).toBeTruthy();
    expect(mocks.forgotPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Work email'), {
      target: { value: ' person@example.com ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    await waitFor(() => expect(mocks.forgotPassword).toHaveBeenCalledWith({ email: 'person@example.com' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for this email, a password reset link has been sent.',
    );
    expect(screen.getByRole('link', { name: 'Return to sign in' })).toHaveAttribute('href', '/login');
  });

  it('shows request errors without exposing account existence', async () => {
    mocks.forgotPassword.mockReturnValue({
      unwrap: () => Promise.reject({ data: { detail: 'Unable to send reset email. Please try again.' } }),
    });
    setup();
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'person@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to send reset email. Please try again.');
    expect(screen.queryByText(/email is registered|account was not found/i)).toBeNull();
  });
});
