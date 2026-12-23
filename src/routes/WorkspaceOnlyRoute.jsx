import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PATHS } from './routePaths.js';

export function WorkspaceOnlyRoute({ children }) {
  const role = String(useSelector((state) => state.auth.user?.role) || '')
    .toLowerCase()
    .replace(/[\s_-]/g, '');

  return role === 'superadmin'
    ? <Navigate to={PATHS.superadminManagement} replace />
    : children;
}
