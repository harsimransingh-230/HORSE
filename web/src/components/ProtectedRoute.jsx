import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles }) {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (roles?.length && !roles.includes(user?.role || 'OWNER')) {
    const home = user?.role === 'ADMIN' ? '/admin' : user?.role === 'VET' ? '/vet' : '/';
    return <Navigate to={home} replace />;
  }
  return <Outlet />;
}
