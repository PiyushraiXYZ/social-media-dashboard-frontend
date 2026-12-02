import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PATHS } from './routePaths.js';

export function AdminOnlyRoute({ children }) {
  const role = useSelector((state) => state.auth.user?.role);
  return role === 'admin' ? children : <Navigate to={PATHS.overview} replace />;
}
