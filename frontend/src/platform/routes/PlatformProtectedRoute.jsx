import { Navigate, Outlet } from 'react-router-dom';
import { isPlatformAuthenticated } from '../../shared/utils/platformStorage';

export function PlatformProtectedRoute() {
  if (!isPlatformAuthenticated()) {
    return <Navigate to="/platform/login" replace />;
  }
  return <Outlet />;
}
