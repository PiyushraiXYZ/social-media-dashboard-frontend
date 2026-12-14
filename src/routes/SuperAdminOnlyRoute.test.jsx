import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mockAuth = vi.hoisted(() => ({ user: { role: 'superadmin' } }));
vi.mock('react-redux', () => ({ useSelector: (selector) => selector({ auth: mockAuth }) }));

import { SuperAdminOnlyRoute } from './SuperAdminOnlyRoute.jsx';

function renderGate(role) {
  mockAuth.user = role ? { role } : null;
  return render(
    <MemoryRouter initialEntries={['/superadmin']}>
      <Routes>
        <Route path="/superadmin" element={<SuperAdminOnlyRoute><h1>Superadmin accounts</h1></SuperAdminOnlyRoute>} />
        <Route path="/overview" element={<h1>Workspace overview</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('SuperAdminOnlyRoute', () => {
  beforeEach(() => { mockAuth.user = { role: 'superadmin' }; });

  it('allows an authenticated Superadmin', () => {
    renderGate('superadmin');
    expect(screen.getByRole('heading', { name: 'Superadmin accounts' })).toBeInTheDocument();
  });

  it.each(['admin', 'user', null])('redirects %s away from Superadmin screens', (role) => {
    renderGate(role);
    expect(screen.getByRole('heading', { name: 'Workspace overview' })).toBeInTheDocument();
  });
});
