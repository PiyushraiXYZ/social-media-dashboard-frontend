import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), users: vi.fn(), userDetail: vi.fn() }));
vi.mock('../api.js', () => ({
  useListOrganizationsQuery: mocks.list,
  useGetOrganizationDetailQuery: mocks.detail,
  useListAllUsersQuery: mocks.users,
  useGetManagedUserQuery: mocks.userDetail,
}));

import { OrganizationsTable } from './OrganizationsTable.jsx';

const organization = {
  admin_id: 42,
  org_name: 'Shilsha',
  email: 'admin@example.test',
  user_count: 0,
  social_accounts: { facebook: 2 },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.list.mockReturnValue({
    data: { organizations: [organization], total: 1, social_totals: { facebook: 2 } },
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  });
  mocks.detail.mockImplementation((adminId) => ({
    data: adminId === 42 ? {
      data: {
        organization: {
          organization_name: 'Shilsha Digital',
          admin_email: 'admin@example.test',
          address: 'Pune',
          total_users: 11,
          total_posts: 6,
        },
      },
    } : undefined,
    isLoading: false,
    isError: false,
  }));
  mocks.users.mockReturnValue({ data: { users: [] }, isLoading: false, isError: false });
  mocks.userDetail.mockReturnValue({ isLoading: false, isError: false });
});

describe('OrganizationsTable details', () => {
  beforeEach(() => localStorage.clear());

  it('shows pending verification until the admin verifies the OTP, then shows active', () => {
    mocks.list.mockReturnValue({
      data: { organizations: [{ ...organization, is_active: true, must_change_password: true, onboarding_otp_verified: false }], total: 1 },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });
    const { rerender } = render(<OrganizationsTable />);
    expect(screen.getAllByText('Pending verification').length).toBeGreaterThan(0);

    mocks.list.mockReturnValue({
      data: { organizations: [{ ...organization, is_active: true, must_change_password: true, onboarding_otp_verified: true }], total: 1 },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });
    rerender(<OrganizationsTable />);
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
  });

  it('hides organizations whose admin was deleted in this browser', () => {
    localStorage.setItem('socialdesk.superadmin.deletedAdminIds', JSON.stringify(['42']));
    render(<OrganizationsTable />);
    expect(screen.queryByText('Shilsha')).not.toBeInTheDocument();
  });

  it('requests details using admin_id and renders values from the API response', async () => {
    render(<OrganizationsTable />);
    fireEvent.click(screen.getAllByRole('button', { name: /view shilsha/i })[0]);

    await waitFor(() => expect(mocks.detail).toHaveBeenCalledWith(42, expect.anything()));
    const dialog = await screen.findByRole('dialog', { name: /organization detail/i });
    expect(within(dialog).getByText('Shilsha Digital')).toBeInTheDocument();
    expect(within(dialog).getByText('admin@example.test')).toBeInTheDocument();
    expect(within(dialog).getByText('Pune')).toBeInTheDocument();
    expect(within(dialog).getByText('11')).toBeInTheDocument();
    expect(within(dialog).getByText('6')).toBeInTheDocument();
  });

  it('keeps organization list data visible if detail fields are absent', async () => {
    mocks.detail.mockReturnValue({ data: {}, isLoading: false, isError: false });
    render(<OrganizationsTable />);
    fireEvent.click(screen.getAllByRole('button', { name: /view shilsha/i })[0]);

    const dialog = await screen.findByRole('dialog', { name: /organization detail/i });
    expect(within(dialog).getByText('Shilsha')).toBeInTheDocument();
    expect(within(dialog).getByText('admin@example.test')).toBeInTheDocument();
  });
});
