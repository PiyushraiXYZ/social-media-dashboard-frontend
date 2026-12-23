import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ downgrade: vi.fn(), users: [{ id: 31, name: 'A User', org_name: 'Northstar' }, { id: 32, name: 'B User', org_name: 'Northstar' }], recommendation: null }));
vi.mock('../api.js', () => ({
  useListAllUsersQuery: () => ({ data: { users: mocks.users }, isLoading: false, isError: false }),
  useGetAdminDowngradeRecommendationQuery: () => ({ data: mocks.recommendation, isLoading: false, isError: false, refetch: vi.fn() }),
  useDowngradeAdminMutation: () => [mocks.downgrade, { isLoading: false }],
}));

import { AdminDowngradeFlow } from './AdminDowngradeFlow.jsx';

const eligible = [
  { id: 8, name: 'Taylor Admin', assigned_user_count: 3 },
  { id: 9, name: 'Morgan Admin', assigned_user_count: 5 },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.users = [{ id: 31, name: 'A User', org_name: 'Northstar' }, { id: 32, name: 'B User', org_name: 'Northstar' }];
  mocks.recommendation = { eligible_admins: eligible, recommended_admin: eligible[0] };
  mocks.downgrade.mockReturnValue({ unwrap: () => Promise.resolve({ success: true }) });
});

describe('AdminDowngradeFlow', () => {
  it('requires every user mapping and a successor, then submits the manual contract', async () => {
    render(<AdminDowngradeFlow admin={{ id: 7, name: 'Former Admin', org_name: 'Northstar' }} onClose={() => {}} />);
    expect(screen.getByText(/Select destinations from Northstar/)).toBeInTheDocument();
    const selectors = screen.getAllByRole('combobox');
    fireEvent.change(selectors[0], { target: { value: '8' } });
    fireEvent.change(selectors[1], { target: { value: '9' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Successor Admin for former Admin' }), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review downgrade' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm downgrade' }));
    await waitFor(() => expect(mocks.downgrade).toHaveBeenCalledWith({ adminId: 7, strategy: 'manual', assignments: { '31': 8, '32': 9 }, successor_admin_id: 9 }));
  });

  it('sends only strategy and the approved latest recommended Admin for automatic downgrade', async () => {
    render(<AdminDowngradeFlow admin={{ id: 7, name: 'Former Admin' }} onClose={() => {}} />);
    fireEvent.click(screen.getByLabelText('Recommended Admin'));
    fireEvent.click(screen.getByRole('button', { name: 'Review downgrade' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm downgrade' }));
    await waitFor(() => expect(mocks.downgrade).toHaveBeenCalledWith({ adminId: 7, strategy: 'automatic', approved_admin_id: 8 }));
  });

  it('temporarily assigns without sending fields from other strategies', async () => {
    render(<AdminDowngradeFlow admin={{ id: 7, name: 'Former Admin' }} onClose={() => {}} />);
    fireEvent.click(screen.getByLabelText('Temporary assignment'));
    fireEvent.click(screen.getByRole('button', { name: 'Review downgrade' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm downgrade' }));
    await waitFor(() => expect(mocks.downgrade).toHaveBeenCalledWith({ adminId: 7, strategy: 'temporary' }));
  });

  it('hides managed-user records from another organization and excludes them from manual assignments', async () => {
    mocks.users = [...mocks.users, { id: 33, name: 'Other Org User', org_name: 'Different Org' }];
    render(<AdminDowngradeFlow admin={{ id: 7, name: 'Former Admin', org_name: 'Northstar' }} onClose={() => {}} />);
    expect(screen.queryByText('Other Org User')).not.toBeInTheDocument();
    const selectors = screen.getAllByRole('combobox');
    fireEvent.change(selectors[0], { target: { value: '8' } });
    fireEvent.change(selectors[1], { target: { value: '9' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Successor Admin for former Admin' }), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review downgrade' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm downgrade' }));
    await waitFor(() => expect(mocks.downgrade).toHaveBeenCalledWith({ adminId: 7, strategy: 'manual', assignments: { '31': 8, '32': 9 }, successor_admin_id: 9 }));
  });
});
