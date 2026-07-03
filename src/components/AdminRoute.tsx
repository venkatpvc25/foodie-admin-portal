import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../state/auth/AuthContext';

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, session } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (session?.role !== 'ADMIN') {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
