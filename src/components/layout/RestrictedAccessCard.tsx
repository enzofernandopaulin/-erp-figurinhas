import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, LayoutDashboard, Package, ArrowUpDown, Album } from 'lucide-react';

interface RestrictedAccessCardProps {
  allowedRoles?: ('admin' | 'operator')[];
  message?: string;
  fallbackPaths?: string[];
}

export function RestrictedAccessCard({
  allowedRoles = ['admin'],
  message,
  fallbackPaths = ['/dashboard', '/estoque', '/movimentacao', '/albuns'],
}: RestrictedAccessCardProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    operator: 'Operador',
  };

  const requiredRoleLabels = allowedRoles.map(r => roleLabels[r]).join(' ou ');

  const defaultMessage = `Acesso restrito: esta área é exclusiva para ${requiredRoleLabels}.`;

  const handleGoBack = () => {
    // Try to go back to the previous page if it's an allowed path
    const from = location.state?.from as string | undefined;
    if (from && fallbackPaths.some(p => from.startsWith(p))) {
      navigate(from, { replace: true });
      return;
    }
    // Otherwise go to dashboard
    navigate('/dashboard', { replace: true });
  };

  const handleGoToAllowed = (path: string) => {
    navigate(path, { replace: true });
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-8 text-center">
          {/* Icon */}
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-amber-600" />
          </div>

          {/* Title */}
          <h2 className="text-xl font-bold text-slate-900 mb-3">Acesso Restrito</h2>

          {/* Message */}
          <p className="text-slate-600 text-base mb-6">
            {message || defaultMessage}
          </p>

          {/* Allowed areas hint */}
          <div className="bg-white border border-amber-200 rounded-xl p-4 mb-6 text-left">
            <p className="text-sm font-medium text-slate-700 mb-3">Você tem acesso a:</p>
            <div className="grid grid-cols-2 gap-2">
              {fallbackPaths.map((path) => {
                const pathLabels: Record<string, { label: string; icon: React.ReactNode }> = {
                  '/dashboard': { label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
                  '/estoque': { label: 'Estoque', icon: <Package className="w-4 h-4" /> },
                  '/movimentacao': { label: 'Movimentação', icon: <ArrowUpDown className="w-4 h-4" /> },
                  '/albuns': { label: 'Meus Álbuns', icon: <Album className="w-4 h-4" /> },
                };
                const info = pathLabels[path] || { label: path, icon: <Package className="w-4 h-4" /> };
                return (
                  <button
                    key={path}
                    onClick={() => handleGoToAllowed(path)}
                    className="flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors"
                  >
                    <span className="text-slate-500">{info.icon}</span>
                    {info.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={handleGoBack}
              className="flex items-center gap-2 px-6 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Voltar
            </button>
            <Link
              to="/dashboard"
              className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
            >
              <LayoutDashboard className="w-5 h-5" />
              Ir ao Dashboard
            </Link>
          </div>
        </div>

        {/* Help text */}
        <p className="text-center text-sm text-slate-500 mt-4">
          Precisa de acesso administrativo? Entre em contato com o administrador da sua sala.
        </p>
      </div>
    </div>
  );
}