import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';
import { RestrictedAccessCard } from '@/components/layout/RestrictedAccessCard';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, activeRoom } = useAuthRoom();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-slate-600 mx-auto mb-4" />
          <p className="text-slate-600 text-base">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  // Allow access to room-selector and onboarding without active room
  const publicPaths = ['/room-selector', '/onboarding', '/join-room'];
  if (!activeRoom && !publicPaths.includes(location.pathname)) {
    return <Navigate to="/room-selector" replace />;
  }

  return <>{children}</>;
}

export function RoleGuard({
  children,
  allowedRoles = ['admin'],
  fallbackPath = '/dashboard',
}: {
  children: React.ReactNode;
  allowedRoles?: ('admin' | 'operator')[];
  fallbackPath?: string;
}) {
  const { userRole, loading } = useAuthRoom();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-slate-600 mx-auto mb-4" />
          <p className="text-slate-600 text-base">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  if (!userRole || !allowedRoles.includes(userRole)) {
    return (
      <RestrictedAccessCard
        allowedRoles={allowedRoles}
        fallbackPaths={fallbackPath === '/dashboard'
          ? ['/dashboard', '/estoque', '/movimentacao', '/albuns']
          : [fallbackPath]}
        message="Acesso restrito: esta área é exclusiva para administradores."
      />
    );
  }

  return <>{children}</>;
}

export function RequireActiveRoom({ children }: { children: ReactNode }) {
  const { activeRoom, loading } = useAuthRoom();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-slate-600 mx-auto mb-4" />
          <p className="text-slate-600 text-base">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!activeRoom) {
    return <Navigate to="/room-selector" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}