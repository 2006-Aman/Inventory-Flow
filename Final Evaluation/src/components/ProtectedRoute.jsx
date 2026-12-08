import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const { user, token, loading } = useAuth();

  if (loading && !user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#070b14',
          color: '#94a3b8',
          fontSize: 14
        }}
      >
        Verifying session...
      </div>
    );
  }

  if (!user && !token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
