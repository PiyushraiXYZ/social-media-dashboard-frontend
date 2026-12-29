import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ list: vi.fn(), organizations: vi.fn() }));
vi.mock('../api.js', () => ({ useListSocialAccountsQuery: (...args) => mocks.list(...args), useListOrganizationsQuery: (...args) => mocks.organizations(...args) }));
import { SuperAdminSocialAccountsPage } from './SuperAdminSocialAccountsPage.jsx';

const account = { id: 41, platform: 'linkedin', account_name: 'Acme LinkedIn', platform_account_id: 'urn:li:person:abc123', status: 'connected', user: { id: 2, name: 'Piyush Rai', email: 'piyush@example.com', org_name: 'Shilsha Technologies' }, admin: { id: 2, name: 'Piyush Rai' }, brand: { id: 7, name: 'Acme' }, organization: { id: 3, name: 'Piyush Rai' }, connected_at: '2026-12-21T10:00:00Z', updated_at: null };
function renderPage(entry = '/superadmin/social-accounts') {
  return render(<MemoryRouter initialEntries={[entry]}><SuperAdminSocialAccountsPage /></MemoryRouter>);
}

describe('SuperAdminSocialAccountsPage', () => {
  beforeEach(() => {
    mocks.list.mockReturnValue({ data: { social_accounts: [account], total: 21, page: 1, limit: 10 }, isLoading: false, isFetching: false, isError: false });
    mocks.organizations.mockReturnValue({ data: { organizations: [{ admin_id: 2, org_name: 'Shilsha Technologies', personal_name: 'Piyush Rai' }] } });
  });

  it('renders account, ownership, status and date details with missing value fallbacks', () => {
    renderPage();
    expect(screen.getByText('Acme LinkedIn')).toBeInTheDocument();
    expect(screen.queryByText('urn:li:person:abc123')).not.toBeInTheDocument();
    expect(screen.getByText('piyush@example.com')).toBeInTheDocument();
    expect(screen.getAllByText('Shilsha Technologies')).toHaveLength(1);
    expect(screen.getAllByText('Piyush Rai')).toHaveLength(1);
    expect(screen.queryByText('(ID: 2)')).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1–10 of 21 accounts')).toBeInTheDocument();
    expect(mocks.list).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 10, status: 'connected' }), expect.anything());
  });

  it('keeps page and filters in request state and resets page when a filter changes', () => {
    renderPage('/superadmin/social-accounts?page=2&platform=linkedin');
    expect(mocks.list).toHaveBeenCalledWith(expect.objectContaining({ page: 2, platform: 'linkedin', status: 'connected' }), expect.anything());
    fireEvent.change(screen.getByRole('textbox', { name: 'Search connected accounts' }), { target: { value: 'Acme' } });
    expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, search: 'Acme', platform: 'linkedin' }), expect.anything());
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }), expect.anything());
  });

  it('matches the organization name when the organization record ID is the admin ID', () => {
    mocks.list.mockReturnValue({ data: { social_accounts: [{ ...account, admin: { id: 48, name: 'Khushi Srivastava' }, user: { id: 21, name: 'Account User' } }], total: 1 }, isLoading: false, isFetching: false, isError: false });
    mocks.organizations.mockReturnValue({ data: { organizations: [{ id: 48, org_name: 'Shilsha Technologies', personal_name: 'Khushi Srivastava' }] } });

    renderPage();

    expect(screen.getAllByText('Shilsha Technologies')).toHaveLength(1);
    expect(screen.getByText('Khushi Srivastava')).toBeInTheDocument();
  });

  it('keeps the personal owner name for a regular user', () => {
    mocks.list.mockReturnValue({ data: { social_accounts: [{ ...account, user: { id: 99, name: 'Taylor User', email: 'taylor@example.com', role: 'user' } }], total: 1 }, isLoading: false, isFetching: false, isError: false });

    renderPage();

    expect(screen.getByText('Taylor User')).toBeInTheDocument();
    expect(screen.getByText('taylor@example.com')).toBeInTheDocument();
  });

  it('shows only the email when the account owner name is missing', () => {
    mocks.list.mockReturnValue({ data: { social_accounts: [{ ...account, user: { email: 'owner@example.com' } }], total: 1 }, isLoading: false, isFetching: false, isError: false });

    renderPage();

    expect(screen.getByText('owner@example.com')).toBeInTheDocument();
    expect(screen.queryByText('Name unavailable')).not.toBeInTheDocument();
  });

  it('renders loading, error and empty states', () => {
    mocks.list.mockReturnValueOnce({ isLoading: true });
    const view = renderPage();
    expect(screen.getByLabelText('Loading connected accounts')).toBeInTheDocument();
    mocks.list.mockReturnValueOnce({ isLoading: false, isError: true, error: { data: { detail: 'Forbidden' } } });
    view.rerender(<MemoryRouter initialEntries={['/superadmin/social-accounts']}><SuperAdminSocialAccountsPage /></MemoryRouter>);
    expect(screen.getByText('Forbidden')).toBeInTheDocument();
    mocks.list.mockReturnValueOnce({ data: { social_accounts: [], total: 0, page: 1, limit: 10 }, isLoading: false, isError: false });
    view.rerender(<MemoryRouter initialEntries={['/superadmin/social-accounts']}><SuperAdminSocialAccountsPage /></MemoryRouter>);
    expect(screen.getByText('No connected social accounts found. Try adjusting your filters.')).toBeInTheDocument();
  });
});
