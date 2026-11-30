import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, user, loading } = useAuth();
  const location = useLocation();
  const activeToken = token || localStorage.getItem('token');

  if (loading) {
    return (
      <div className="state-card">
        <p className="state-description">Checking session...</p>
      </div>
    );
  }

  if (!activeToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}
