import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-clarivo-bg text-clarivo-text">
        <Loader2 className="h-8 w-8 animate-spin text-clarivo-cyan" />
        <p className="mt-3 text-xs tracking-widest uppercase text-clarivo-muted">
          Loading CLARIVO...
        </p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default PublicOnlyRoute;
