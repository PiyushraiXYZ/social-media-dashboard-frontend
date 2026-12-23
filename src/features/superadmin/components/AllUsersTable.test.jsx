import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  updateStatus: vi.fn(),
  updateRole: vi.fn(),
  deleteUser: vi.fn(),
  loadReassignment: vi.fn(),
  reassignUser: vi.fn(),
  currentUser: { id: 900, email: 'root@example.test', role: 'superadmin' },
}));

vi.mock('react-redux', () => ({ useSelector: (selector) => selector({ auth: { user: mocks.currentUser } }) }));
vi.mock('../api.js', async () => {
  const React = await import('react');
  return ({
  useListAllUsersQuery: mocks.list,
  useGetManagedUserQuery: mocks.detail,
  useGetUserAssignmentHistoryQuery: () => ({ data: { history: [] }, isLoading: false, isError: false }),
  useLazyGetUserReassignmentOptionsQuery: () => {
    const [, rerender] = React.useReducer((value) => value + 1, 0);
    const trigger = (...args) => { mocks.loadReassignment(...args); rerender(); };
    return [trigger, { data: mocks.reassignmentData, isLoading: false, isError: false }];
  },
  useReassignManagedUserMutation: () => [mocks.reassignUser, { isLoading: false }],
  useUpdateManagedUserStatusMutation: () => [mocks.updateStatus, { isLoading: false }],
  useUpdateManagedUserRoleMutation: () => [mocks.updateRole, { isLoading: false }],
  useDeleteManagedUserMutation: () => [mocks.deleteUser, { isLoading: false }],
  });
});

import { AllUsersTable } from './AllUsersTable.jsx';

const accounts = [
  { id: 1, name: 'Ada Writer', email: 'ada@example.test', role: 'USER', is_active: true, created_at: '2026-01-02T00:00:00Z', admin: { id: 7, name: 'Morgan Manager', email: 'morgan@example.test' }, total_posts: 12, brands: [{ id: 3, name: 'Northstar Studio' }, { id: 4, name: 'Exact Brand Two' }] },
  { id: 2, name: 'Grace Org', personal_name: 'Grace Admin', email: 'grace@example.test', org_name: 'Grace Org', role: 'ADMIN', is_active: false },
  { id: 900, name: 'Root', email: 'root@example.test', role: 'SUPERADMIN', is_active: true },
];

function renderTable(overrides = {}) {
  mocks.list.mockReturnValue({ data: { users: accounts, total: 24, page: 1, limit: 10 }, isLoading: false, isFetching: false, isError: false, refetch: vi.fn(), ...overrides.list });
  mocks.detail.mockImplementation((id) => ({ data: id ? { ...accounts.find((user) => user.id === id), address: '1 Main St', password_hash: 'must never render', persona: 'Creator' } : undefined, isLoading: false, isError: false, refetch: vi.fn() }));
  return render(<AllUsersTable />);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.currentUser = { id: 900, email: 'root@example.test', role: 'superadmin' };
  mocks.updateStatus.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  mocks.updateRole.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  mocks.deleteUser.mockReturnValue({ unwrap: () => Promise.resolve({ message: 'deleted' }) });
  mocks.loadReassignment.mockReturnValue(undefined);
  mocks.reassignmentData = { user: { id: 1, email: 'ada@example.test', org_name: 'Northstar' }, current_admin: { id: 7, email: 'morgan@example.test', personal_name: 'Morgan' }, eligible_admins: [{ id: 7, email: 'morgan@example.test', personal_name: 'Morgan', org_name: 'Northstar', is_active: true }, { id: 8, email: 'taylor@example.test', personal_name: 'Taylor', org_name: 'Northstar', is_active: true }] };
  mocks.reassignUser.mockReturnValue({ unwrap: () => Promise.resolve({ success: true }) });
});

describe('Superadmin account management', () => {
  it('loads destinations and confirms an individual User reassignment', async () => {
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View details for ada@example.test' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reassign User' }));
    expect(mocks.loadReassignment).toHaveBeenCalledWith(1);
    expect(screen.getByText(/Morgan \(morgan@example\.test\)/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Destination Admin' }), { target: { value: '8' } });
    expect(screen.queryByRole('option', { name: /Morgan Manager|morgan@example\.test/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review reassignment' }));
    expect(screen.getByText(/Are you sure you want to change this assignment/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yes, reassign User' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, reassign User' }));
    await waitFor(() => expect(mocks.reassignUser).toHaveBeenCalledWith({ userId: 1, newAdminId: 8 }));
    expect(await screen.findByText('Ada Writer was reassigned to Taylor.')).toBeInTheDocument();
  });
  it('shows manageable accounts, searches, filters, and paginates through server query parameters', () => {
    renderTable();
    expect(screen.getByText('ada@example.test')).toBeInTheDocument();
    expect(screen.getByText('grace@example.test')).toBeInTheDocument();
    expect(screen.queryByText('root@example.test')).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1–10 of 24 accounts')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: 'Search accounts by name or email' }), { target: { value: 'ada' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter accounts by role' }), { target: { value: 'ADMIN' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter accounts by status' }), { target: { value: 'INACTIVE' } });
    expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, limit: 10, role: 'ADMIN', status: 'INACTIVE', search: 'ada' }), expect.anything());

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }), expect.anything());
  });

  it('renders loading, empty, and error states', () => {
    const { rerender } = renderTable({ list: { data: undefined, isLoading: true } });
    expect(screen.getByLabelText('Loading content')).toBeInTheDocument();
    mocks.list.mockReturnValue({ data: { users: [], total: 0, page: 1, limit: 10 }, isLoading: false, isFetching: false, isError: false, refetch: vi.fn() });
    rerender(<AllUsersTable />);
    expect(screen.getByText('No User or Admin accounts match these filters.')).toBeInTheDocument();
    mocks.list.mockReturnValue({ data: undefined, isLoading: false, isFetching: false, isError: true, error: { status: 403, data: { detail: 'Forbidden' } }, refetch: vi.fn() });
    rerender(<AllUsersTable />);
    expect(screen.getByText('Forbidden')).toBeInTheDocument();
  });

  it('shows admin identity, post count, and every associated brand', () => {
    renderTable();
    expect(screen.getByText('Morgan Manager')).toBeInTheDocument();
    expect(screen.getByText('morgan@example.test')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Northstar Studio')).toBeInTheDocument();
    expect(screen.getByText('Exact Brand Two')).toBeInTheDocument();
  });

  it('shows explicit fallbacks for unassigned users and empty brand arrays', () => {
    mocks.list.mockReturnValue({ data: { users: [{ ...accounts[0], id: 8, admin: null, brands: [], total_posts: 0 }], total: 1, page: 1, limit: 10 }, isLoading: false, isError: false, refetch: vi.fn() });
    render(<AllUsersTable />);
    expect(screen.getByText('Unassigned')).toBeInTheDocument();
    expect(screen.getByText('No brands')).toBeInTheDocument();
  });

  it('shows safe account details and excludes authentication secrets', async () => {
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View ada@example.test' }));
    const dialog = await screen.findByRole('dialog', { name: 'Account details' });
    expect(dialog).toHaveClass('max-h-[calc(100dvh-1.5rem)]');
    expect(dialog.querySelector('.overflow-y-auto')).toBeInTheDocument();
    expect(within(dialog).getByText('Creator')).toBeInTheDocument();
    expect(within(dialog).getByText('Morgan Manager')).toBeInTheDocument();
    expect(within(dialog).getByText('Northstar Studio')).toBeInTheDocument();
    expect(within(dialog).getByText('Exact Brand Two')).toBeInTheDocument();
    expect(within(dialog).queryByText('must never render')).not.toBeInTheDocument();
  });

  it('shows an Admin personal name in the account details modal', async () => {
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View grace@example.test' }));
    const dialog = await screen.findByRole('dialog', { name: 'Account details' });
    expect(within(dialog).getAllByText('Grace Admin')).toHaveLength(2);
  });

  it('requires confirmation before deactivating and reports confirmed success', async () => {
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View ada@example.test' }));
    await screen.findByRole('dialog', { name: 'Account details' });
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mocks.updateStatus).toHaveBeenCalledWith({ id: 1, isActive: false }));
    expect(await screen.findByText('Account deactivated successfully.')).toBeInTheDocument();
  });

  it('upgrades Users and downgrades Admins with uppercase role payloads', async () => {
    const { rerender } = renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View ada@example.test' }));
    await screen.findByRole('dialog', { name: 'Account details' });
    fireEvent.click(screen.getByRole('button', { name: 'Upgrade to Admin' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mocks.updateRole).toHaveBeenCalledWith({ id: 1, role: 'ADMIN' }));

    rerender(<AllUsersTable />);
    fireEvent.click(screen.getByRole('button', { name: 'View grace@example.test' }));
    await screen.findByRole('dialog', { name: 'Account details' });
    fireEvent.click(screen.getByRole('button', { name: 'Downgrade to User' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mocks.updateRole).toHaveBeenLastCalledWith({ id: 2, role: 'USER' }));
  });

  it('soft-deletes only after confirmation and prevents self deletion or downgrade', async () => {
    mocks.currentUser = { id: 2, email: 'grace@example.test', role: 'admin' };
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View grace@example.test' }));
    const details = await screen.findByRole('dialog', { name: 'Account details' });
    expect(within(details).getByText('You cannot delete or downgrade your own account.')).toBeInTheDocument();
    expect(within(details).getByRole('button', { name: 'Downgrade to User' })).toBeDisabled();
    expect(within(details).getByRole('button', { name: 'Delete account' })).toBeDisabled();

    fireEvent.click(within(details).getByRole('button', { name: 'Close' }));
    mocks.currentUser = { id: 900, email: 'root@example.test', role: 'superadmin' };
    fireEvent.click(screen.getByRole('button', { name: 'View ada@example.test' }));
    await screen.findByRole('dialog', { name: 'Account details' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    expect(screen.getByText(/soft-deletes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mocks.deleteUser).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Account deleted from normal management views.')).toBeInTheDocument();
    expect(screen.queryByText('ada@example.test')).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('socialdesk.superadmin.deletedAccountIds'))).toContain('1');
  });

  it.each([
    [{ status: 401 }, 'Your session expired. Sign in again to continue.'],
    [{ status: 403, data: { detail: 'Forbidden by policy' } }, 'Forbidden by policy'],
  ])('shows mutation error feedback for %s', async (error, message) => {
    mocks.updateStatus.mockReturnValue({ unwrap: () => Promise.reject(error) });
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'View ada@example.test' }));
    await screen.findByRole('dialog', { name: 'Account details' });
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});
