import { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Album,
  Package,
  ArrowUpDown,
  DollarSign,
  Heart,
  Users,
  Settings,
  LogOut,
  Menu,
  ChevronLeft,
  Bell,
  Building2,
} from 'lucide-react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  roles?: ('admin' | 'operator')[];
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, roles: ['admin', 'operator'] },
  { path: '/albuns', label: 'Meus Álbuns', icon: <Album className="w-5 h-5" />, roles: ['admin', 'operator'] },
  { path: '/estoque', label: 'Estoque', icon: <Package className="w-5 h-5" />, roles: ['admin', 'operator'] },
  { path: '/movimentacao', label: 'Movimentação', icon: <ArrowUpDown className="w-5 h-5" />, roles: ['admin', 'operator'] },
  { path: '/financeiro', label: 'Financeiro', icon: <DollarSign className="w-5 h-5" />, roles: ['admin'] },
  { path: '/wishlist', label: 'Wishlist', icon: <Heart className="w-5 h-5" />, roles: ['admin', 'operator'] },
];

const ADMIN_ONLY_ITEMS: NavItem[] = [
  { path: '/configuracoes', label: 'Configurações', icon: <Settings className="w-5 h-5" />, roles: ['admin'] },
  { path: '/usuarios', label: 'Usuários', icon: <Users className="w-5 h-5" />, roles: ['admin'] },
];

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { activeRoom, userRole, signOut, unreadCount, user } = useAuthRoom();

  const filteredNavItems = NAV_ITEMS.filter(item =>
    !item.roles || (userRole && item.roles.includes(userRole))
  );

  const showAdminItems = userRole === 'admin';

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  // Close sidebar on mobile when navigating
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:relative z-50 h-full bg-white border-r border-slate-200 transition-all duration-300 flex flex-col ${
          collapsed ? 'w-20' : 'w-72'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Menu principal"
      >
        {/* Logo & Room Selector */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 flex-shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-slate-900 truncate">Figurinhas ERP</h1>
                {activeRoom && (
                  <p className="text-xs text-slate-500 truncate">{activeRoom.name}</p>
                )}
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors ${
              collapsed ? 'ml-auto' : 'lg:hidden'
            }`}
            aria-label={collapsed ? 'Expandir menu' : 'Colapsar menu'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronLeft className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-1" aria-label="Navegação principal">
          {filteredNavItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium transition-colors
                ${isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }
                ${collapsed ? 'justify-center' : ''}
              `}
              title={collapsed ? item.label : undefined}
              aria-current={location.pathname === item.path ? 'page' : undefined}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}

          {showAdminItems && !collapsed && (
            <>
              <div className="border-t border-slate-200 my-2 pt-2" />
              <p className="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Administração</p>
              {ADMIN_ONLY_ITEMS.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium transition-colors
                    ${isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }
                  `}
                  aria-current={location.pathname === item.path ? 'page' : undefined}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-slate-200 flex-shrink-0">
          {collapsed ? (
            <div className="flex justify-center">
              <button
                onClick={handleSignOut}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Sair"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {activeRoom && (
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-4 h-4 text-slate-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{activeRoom.name}</p>
                    <p className="text-xs text-slate-500 capitalize">{userRole}</p>
                  </div>
                </div>
              )}
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-base font-medium transition-colors"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                <span>Sair</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-3 lg:px-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Abrir menu"
                aria-expanded={sidebarOpen}
              >
                <Menu className="w-6 h-6" />
              </button>

              {activeRoom && !collapsed && (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg">
                  <Building2 className="w-4 h-4 text-slate-600" />
                  <span className="text-sm font-medium text-slate-900 truncate max-w-[200px]">{activeRoom.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    userRole === 'admin'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {userRole === 'admin' ? 'Administrador' : 'Operador'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Notifications */}
              {unreadCount > 0 && (
                <button className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors">
                  <Bell className="w-5 h-5" />
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                </button>
              )}

              {/* User Menu (simplified) */}
              <div className="hidden lg:flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                  <span className="text-sm font-medium text-slate-600">
                    {user?.email?.charAt(0).toUpperCase() ?? 'U'}
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900 truncate max-w-[150px]">
                    {user?.email ?? 'Usuário'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}