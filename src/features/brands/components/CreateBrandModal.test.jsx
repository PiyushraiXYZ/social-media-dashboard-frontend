import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('../api.js', () => ({
  useCreateBrandMutation: () => [mocks.create, { isLoading: false }],
}));

import { CreateBrandModal } from './CreateBrandModal.jsx';

describe('CreateBrandModal', () => {
  beforeEach(() => {
    mocks.create.mockReset();
  });

  it('shows a friendly message when another user already uses the brand name', async () => {
    mocks.create.mockReturnValue({
      unwrap: () => Promise.reject({
        data: {
          detail: '(psycopg2.errors.UniqueViolation) duplicate key value violates unique constraint "uq_brands_slug"',
        },
      }),
    });

    render(<CreateBrandModal open onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Brand name'), { target: { value: 'Swabi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create brand' }));

    expect(await screen.findByText('This brand name is already in use by another user. Please choose a different name.')).toBeInTheDocument();
    expect(screen.queryByText(/psycopg2|SQL: INSERT|uq_brands_slug/i)).not.toBeInTheDocument();
  });
});
