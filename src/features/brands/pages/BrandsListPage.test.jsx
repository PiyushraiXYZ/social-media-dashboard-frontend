// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setActiveBrand, setBrands } from '../brandSlice.js';

const mocks = vi.hoisted(() => ({
  data: [],
  activeBrand: null,
  dispatch: vi.fn(),
  refetch: vi.fn(),
  deleteBrand: vi.fn(),
  setDefault: vi.fn(),
  deleteResult: null,
}));

vi.mock('react-redux', () => ({
  useDispatch: () => mocks.dispatch,
  useSelector: (selector) => selector({ brands: { activeBrand: mocks.activeBrand } }),
}));

vi.mock('../api.js', () => ({
  useListBrandsQuery: () => ({ data: mocks.data, isLoading: false, isError: false, refetch: mocks.refetch }),
  useSetDefaultBrandMutation: () => [mocks.setDefault],
  useDeleteBrandMutation: () => [mocks.deleteBrand, { isLoading: false }],
}));

vi.mock('../components/CreateBrandModal.jsx', () => ({ CreateBrandModal: () => null }));

import { BrandsListPage } from './BrandsListPage.jsx';

const ownerBrand = { id: 1, name: 'Alpha', role: 'owner', is_default: true };
const memberBrand = { id: 2, name: 'Beta', role: 'member' };

function setup({ data = [ownerBrand, memberBrand], activeBrand = ownerBrand, deleteResult } = {}) {
  mocks.data = data;
  mocks.activeBrand = activeBrand;
  mocks.deleteResult = deleteResult || (() => Promise.resolve({ message: 'Brand removed', brand_id: 1 }));
  mocks.deleteBrand.mockImplementation((id) => ({ unwrap: () => mocks.deleteResult(id) }));
  return render(<BrandsListPage />);
}

describe('brand deletion', () => {
  beforeEach(() => {
    mocks.data = [];
    mocks.activeBrand = null;
    mocks.dispatch.mockClear();
    mocks.refetch.mockClear();
    mocks.deleteBrand.mockClear();
    mocks.setDefault.mockClear();
  });

  afterEach(cleanup);

  it('shows the delete action only for owners', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Delete brand Alpha' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Delete brand Beta' })).toBeNull();
    expect(screen.getByText('Only owners can delete')).toBeTruthy();
  });

  it('does not call the API when the user cancels confirmation', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete brand Alpha' }));
    expect(screen.getByRole('alertdialog', { name: 'Delete Alpha?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mocks.deleteBrand).not.toHaveBeenCalled();
    expect(screen.getByText('Alpha')).toBeTruthy();
  });

  it('deletes after confirmation, refreshes the list, and selects an available brand', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete brand Alpha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Permanently delete Alpha' }));

    await waitFor(() => expect(mocks.deleteBrand).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Brand removed')).toBeTruthy();
    expect(mocks.dispatch).toHaveBeenCalledWith(setBrands([memberBrand]));
    expect(mocks.dispatch).toHaveBeenCalledWith(setActiveBrand(memberBrand));
    expect(mocks.refetch).toHaveBeenCalled();
    expect(screen.queryByText('Alpha')).toBeNull();
  });

  it.each([
    [403, 'Only its owner can delete it.'],
    [404, 'no longer available'],
    ['FETCH_ERROR', 'Check your connection'],
    [500, 'server could not delete'],
  ])('keeps the brand visible and explains API error %s', async (status, expectedMessage) => {
    setup({ deleteResult: () => Promise.reject({ status, data: { detail: 'Backend error' } }) });
    fireEvent.click(screen.getByRole('button', { name: 'Delete brand Alpha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Permanently delete Alpha' }));

    expect(await screen.findByText((content) => content.includes(expectedMessage))).toBeTruthy();
    expect(screen.getByText('Alpha')).toBeTruthy();
    expect(mocks.dispatch).not.toHaveBeenCalledWith(setBrands([memberBrand]));
  });
});
