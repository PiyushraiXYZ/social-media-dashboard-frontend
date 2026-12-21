import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('../api.js', () => ({
  useCreateAdminAccountMutation: () => [mocks.create, { isLoading: false }],
}));

import { CreateAdminModal } from './CreateAdminModal.jsx';

describe('CreateAdminModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.create.mockReturnValue({ unwrap: () => Promise.resolve({ email: 'admin@example.test', user_id: 17, org_name: 'Acme' }) });
  });

  it('submits all required fields with trimmed values and never shows the password after success', async () => {
    render(<CreateAdminModal open onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Admin email'), { target: { value: '  ADMIN@example.test  ' } });
    fireEvent.change(screen.getByLabelText('Personal name'), { target: { value: '  Admin Name  ' } });
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: '  Acme  ' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Allow this admin to approve their own posts without superadmin approval/ }));
    fireEvent.click(screen.getByRole('button', { name: /create admin/i }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith({
      email: 'admin@example.test',
      personal_name: 'Admin Name',
      org_name: 'Acme',
      address: null,
      invite_code: null,
      can_self_approve_posts: true,
    }));
    expect(await screen.findByText(/Admin created successfully/)).toBeInTheDocument();
    expect(screen.queryByText('Secret123!')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('Secret123!')).not.toBeInTheDocument();
  });

  it('shows a useful field error for FastAPI validation responses', async () => {
    mocks.create.mockReturnValue({ unwrap: () => Promise.reject({ status: 422, data: { detail: [
      { loc: ['body', 'personal_name'], msg: 'Field required' },
    ] } }) });
    render(<CreateAdminModal open onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Admin email'), { target: { value: 'admin@example.test' } });
    fireEvent.change(screen.getByLabelText('Personal name'), { target: { value: 'Admin Name' } });
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: 'Acme' } });
    fireEvent.click(screen.getByRole('button', { name: /create admin/i }));

    expect(await screen.findByText('Personal name: Field required')).toBeInTheDocument();
  });

  it('sends self-approval disabled by default', async () => {
    render(<CreateAdminModal open onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Admin email'), { target: { value: 'admin@example.test' } });
    fireEvent.change(screen.getByLabelText('Personal name'), { target: { value: 'Admin Name' } });
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: 'Acme' } });
    fireEvent.click(screen.getByRole('button', { name: /create admin/i }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ can_self_approve_posts: false })));
    expect(await screen.findByText('Superadmin approval required')).toBeInTheDocument();
  });
});
