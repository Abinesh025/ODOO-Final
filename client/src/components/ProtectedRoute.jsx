import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-odoo-bg">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-odoo-primary"></div>
      </div>
    );

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const redirects = {
      customer: '/customer/dashboard',
      organiser: '/organiser/dashboard',
      admin: '/admin/dashboard',
    };
    return <Navigate to={redirects[user.role] || '/'} replace />;
  }

  return children;
};

export default ProtectedRoute;
