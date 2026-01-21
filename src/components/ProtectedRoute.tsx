import { Outlet } from 'react-router-dom';

interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  // Plus de protection - toutes les routes sont accessibles
  return children ? <>{children}</> : <Outlet />;
}

// Guest route - plus de restriction
export function GuestRoute({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default ProtectedRoute;

