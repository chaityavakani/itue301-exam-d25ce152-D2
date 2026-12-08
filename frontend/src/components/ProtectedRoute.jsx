import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    const homePath = role === 'admin'
      ? '/admin'
      : role === 'agent'
        ? '/agent'
        : '/my-parcels';
    return <Navigate to={homePath} replace />;
  }

  return children;
}

