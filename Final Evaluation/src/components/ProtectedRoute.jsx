import { Navigate, useLocation } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const rawUser = sessionStorage.getItem('inventory_current_user');
  const token = sessionStorage.getItem('inventoryiq_token');

  if (!rawUser && !token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
