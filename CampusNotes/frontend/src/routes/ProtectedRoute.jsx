import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { HOME, useAuth } from '../context/AuthContext';
import { Skeleton } from '../components/ui/Skeleton';

export function FullPageLoader() {
  return <div className="min-h-screen flex items-center justify-center p-gutter-xl"><Skeleton className="h-10 w-48 rounded" /></div>;
}

/** Frontend guard. The backend enforces the same rules independently. */
export default function ProtectedRoute({ role }) {
  const { user, booting } = useAuth();
  const loc = useLocation();
  if (booting) return <FullPageLoader />;
  if (!user) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} state={{ from: loc.pathname }} replace />;
  if (user.role !== role) return <Navigate to={HOME[user.role]} replace />;
  return <Outlet />;
}
