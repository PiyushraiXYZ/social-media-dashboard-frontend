// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  activeBrand: { id: 7, name: 'Northstar' },
  data: null,
  refetch: vi.fn(),
  disconnectAccount: vi.fn(),
  disconnectResult: vi.fn(),
  connectFacebook: vi.fn(),
  connectLinkedIn: vi.fn(),
}));

vi.mock('react-redux', () => ({
  useSelector: (selector) => selector({ brands: { activeBrand: mocks.activeBrand } }),
}));

vi.mock('../api.js', () => ({
  useGetBrandSocialAccountsQuery: () => ({ data: mocks.data, isLoading: false, isError: false, refetch: mocks.refetch }),
  useDisconnectPlatformAccountMutation: () => [mocks.disconnectAccount, { isLoading: false }],
  useLazyConnectFacebookQuery: () => [mocks.connectFacebook],
  useLazyConnectLinkedInQuery: () => [mocks.connectLinkedIn],
}));

import { SocialAccountsPage } from './SocialAccountsPage.jsx';

const defaultAccounts = () => ({
  accounts: {
    facebook: [{ id: 101, connected: true, name: 'Northstar Page' }],
    instagram: [{ id: 202, connected: true, name: 'northstar.design' }],
    linkedin: [{ id: 303, connected: true, name: 'Northstar Company' }],
  },
});

function setup(data = defaultAccounts()) {
  mocks.data = data;
  mocks.disconnectResult.mockReset();
  mocks.disconnectResult.mockResolvedValue({ message: 'Account disconnected', account_id: 101, platform: 'facebook' });
  mocks.disconnectAccount.mockReset();
  mocks.disconnectAccount.mockImplementation((id) => ({ unwrap: () => mocks.disconnectResult(id) }));
  return render(<MemoryRouter><SocialAccountsPage /></MemoryRouter>);
}

function getPlatformCard(label) {
  return screen.getByText(label).closest('section');
}

beforeEach(() => {
  mocks.activeBrand = { id: 7, name: 'Northstar' };
  mocks.refetch.mockReset();
  mocks.connectFacebook.mockReset();
  mocks.connectLinkedIn.mockReset();
});

afterEach(cleanup);

describe('social account disconnect', () => {
  it.each([
    ['Facebook Page', 'Northstar Page', 101],
    ['Instagram Business', 'northstar.design', 202],
    ['LinkedIn profile', 'Northstar Company', 303],
  ])('disconnects only the selected %s account by ID', async (platformLabel, accountName, accountId) => {
    setup();
    const card = getPlatformCard(platformLabel);

    fireEvent.click(within(card).getByRole('button', { name: `Disconnect ${accountName}` }));
    expect(screen.getByRole('dialog', { name: `Disconnect ${accountName}?` })).toBeInTheDocument();
    expect(screen.getByText(/posts assigned to this account may fail/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect account' }));

    await screen.findByText(`${platformLabel} account disconnected from SocialDesk.`);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocks.disconnectAccount).toHaveBeenCalledTimes(1);
    expect(mocks.disconnectAccount).toHaveBeenCalledWith(accountId);
    expect(mocks.refetch).toHaveBeenCalled();
  });

  it('does not disconnect when confirmation is cancelled', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect Northstar Page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mocks.disconnectAccount).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Northstar Page')).toBeInTheDocument();
  });

  it('keeps a platform connected when another account for it remains', async () => {
    const data = defaultAccounts();
    data.accounts.facebook.push({ id: 104, connected: true, name: 'Northstar Careers' });
    const view = setup(data);
    const card = getPlatformCard('Facebook Page');
    expect(within(card).getByText('2 connected accounts')).toBeInTheDocument();

    fireEvent.click(within(card).getByRole('button', { name: 'Disconnect Northstar Careers' }));
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect account' }));

    await screen.findByText('Facebook Page account disconnected from SocialDesk.');
    expect(mocks.disconnectAccount).toHaveBeenCalledWith(104);
    data.accounts.facebook = data.accounts.facebook.filter((account) => account.id !== 104);
    view.rerender(<MemoryRouter><SocialAccountsPage /></MemoryRouter>);
    expect(within(card).getByText('Ready')).toBeInTheDocument();
    expect(within(card).getByText('1 connected account')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Disconnect Northstar Page' })).toBeInTheDocument();
  });

  it('keeps the connect action available when a platform has no connected accounts', () => {
    const data = defaultAccounts();
    data.accounts.facebook = [];
    setup(data);
    const card = getPlatformCard('Facebook Page');

    expect(within(card).getByText('Disconnected')).toBeInTheDocument();
    expect(within(card).getByText('No account connected')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Connect Facebook' })).toBeInTheDocument();
  });

  it('shows backend errors and leaves the account and confirmation available', async () => {
    setup();
    mocks.disconnectResult.mockRejectedValue({ data: { detail: 'This account could not be disconnected.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect Northstar Page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect account' }));

    expect(await screen.findByText('This account could not be disconnected.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Northstar Page')).toBeInTheDocument();
    expect(mocks.refetch).not.toHaveBeenCalled();
  });
});
