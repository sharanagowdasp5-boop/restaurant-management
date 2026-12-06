import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function PublicRoute({ children, guestOnly = false }) {
  const { user, loading } = useAuth();
  if (guestOnly && loading) return <div className="loading-screen"><span className="spinner" /><span>Checking your session…</span></div>;
  if (guestOnly && user) return <Navigate to={user.role === 'customer' ? '/dashboard' : '/workspace'} replace />;
  return children;
}
