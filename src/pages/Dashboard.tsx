import { useAuthRoom } from '@/contexts/AuthRoomContext';
import { LayoutDashboard, Package, ArrowUpDown, DollarSign, Heart, Users, AlertTriangle, TrendingUp, TrendingDown, PackageCheck, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { getFinancialSummary } from '@/services/transactionService';
import { getAllAlbumsSummary } from '@/services/albumService';
import { getRoomStats } from '@/services/roomService';
import { toast } from 'sonner';
import type { RoomMemberRole } from '@/types/database';

interface DashboardStats {
  totalStickers: number;
  inventoryValue: number;
  transactions30d: number;
  pendingWishlists: number;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  completedAlbums: number;
  totalAlbums: number;
}

export function Dashboard() {
  const { activeRoom, userRole, user } = useAuthRoom();

  const [stats, setStats] = useState<DashboardStats>({
    totalStickers: 0,
    inventoryValue: 0,
    transactions30d: 0,
    pendingWishlists: 0,
    totalRevenue: 0,
    totalCost: 0,
    grossProfit: 0,
    completedAlbums: 0,
    totalAlbums: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!activeRoom || !user) return;

    setIsLoading(true);
    setError(null);

    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const startDate = thirtyDaysAgo.toISOString();

      // Carregar dados em paralelo
      const [financialSummary, roomStats, albumsSummary] = await Promise.all([
        getFinancialSummary(activeRoom.id as any, startDate),
        getRoomStats(activeRoom.id as any, user.id as any),
        getAllAlbumsSummary(user.id as any),
      ]);

      // Calcular total de álbuns e completos
      let totalAlbums = 0;
      let completedAlbums = 0;
      for (const cupSummary of albumsSummary) {
        totalAlbums += cupSummary.teams.length;
        completedAlbums += cupSummary.completed_teams;
      }

      setStats({
        totalStickers: roomStats.totalStickers,
        inventoryValue: roomStats.totalValue,
        transactions30d: financialSummary.total_transactions,
        pendingWishlists: roomStats.pendingWishlists,
        totalRevenue: financialSummary.total_revenue,
        totalCost: financialSummary.total_cost,
        grossProfit: financialSummary.gross_profit,
        completedAlbums,
        totalAlbums,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar dashboard';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [activeRoom, user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('pt-BR').format(value);
  };

  const handleRefresh = () => {
    loadDashboardData();
  };

  // Skeleton loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500 mt-1 text-base">
              {activeRoom?.name} — Visão geral da sua coleção
            </p>
          </div>
          <div className="flex items-center gap-2 px-6 py-3.5 bg-slate-100 text-slate-500 rounded-lg font-medium text-base">
            <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
            Carregando...
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
              <div className="h-8 bg-slate-200 rounded w-1/2" />
            </div>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-1/4 mb-4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 bg-slate-100 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500 mt-1 text-base">
              {activeRoom?.name} — Visão geral da sua coleção
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Tentar Novamente
          </button>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors mx-auto"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }

  const statsCards = [
    {
      label: 'Total de Figurinhas',
      value: formatNumber(stats.totalStickers),
      icon: <Package className="w-6 h-6" />,
      color: 'bg-slate-100 text-slate-900',
      href: '/estoque',
    },
    {
      label: 'Valor do Estoque',
      value: formatCurrency(stats.inventoryValue),
      icon: <DollarSign className="w-6 h-6" />,
      color: 'bg-emerald-100 text-emerald-900',
      href: '/financeiro',
    },
    {
      label: 'Movimentações (30d)',
      value: formatNumber(stats.transactions30d),
      icon: <ArrowUpDown className="w-6 h-6" />,
      color: 'bg-blue-100 text-blue-900',
      href: '/movimentacao',
    },
    {
      label: 'Wishlist Pendente',
      value: formatNumber(stats.pendingWishlists),
      icon: <Heart className="w-6 h-6" />,
      color: 'bg-rose-100 text-rose-900',
      href: '/wishlist',
    },
  ];

  const financialCards = [
    {
      label: 'Receita Total (30d)',
      value: formatCurrency(stats.totalRevenue),
      icon: <TrendingUp className="w-5 h-5" />,
      color: 'bg-emerald-100 text-emerald-700',
      trend: 'up',
    },
    {
      label: 'Custo Total (30d)',
      value: formatCurrency(stats.totalCost),
      icon: <TrendingDown className="w-5 h-5" />,
      color: 'bg-red-100 text-red-700',
      trend: 'down',
    },
    {
      label: 'Lucro Bruto (30d)',
      value: formatCurrency(stats.grossProfit),
      icon: <DollarSign className="w-5 h-5" />,
      color: stats.grossProfit >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700',
      trend: stats.grossProfit >= 0 ? 'up' : 'down',
    },
  ];

  const albumCards = [
    {
      label: 'Álbuns Totais',
      value: formatNumber(stats.totalAlbums),
      icon: <LayoutDashboard className="w-5 h-5" />,
      color: 'bg-slate-100 text-slate-900',
      href: '/albuns',
    },
    {
      label: 'Álbuns Completos',
      value: formatNumber(stats.completedAlbums),
      icon: <PackageCheck className="w-5 h-5" />,
      color: 'bg-emerald-100 text-emerald-700',
      href: '/albuns',
    },
    {
      label: 'Em Andamento',
      value: formatNumber(stats.totalAlbums - stats.completedAlbums),
      icon: <Clock className="w-5 h-5" />,
      color: 'bg-amber-100 text-amber-700',
      href: '/albuns',
    },
  ];

  const quickActions = [
    { path: '/estoque', label: 'Gerenciar Estoque', icon: <Package className="w-5 h-5" />, roles: ['admin', 'operator'] as const },
    { path: '/movimentacao', label: 'Nova Movimentação', icon: <ArrowUpDown className="w-5 h-5" />, roles: ['admin', 'operator'] as const },
    { path: '/albuns', label: 'Meus Álbuns', icon: <LayoutDashboard className="w-5 h-5" />, roles: ['admin', 'operator'] as const },
    { path: '/wishlist', label: 'Wishlist', icon: <Heart className="w-5 h-5" />, roles: ['admin', 'operator'] as const },
    { path: '/financeiro', label: 'Financeiro', icon: <DollarSign className="w-5 h-5" />, roles: ['admin'] as const },
    { path: '/usuarios', label: 'Gerenciar Usuários', icon: <Users className="w-5 h-5" />, roles: ['admin'] as const },
  ];

  const filteredActions = quickActions.filter(a => !a.roles || (userRole && (a.roles as readonly RoomMemberRole[]).includes(userRole)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1 text-base">
            {activeRoom?.name} — Visão geral da sua coleção
          </p>
        </div>
        <div className="flex items-center gap-2">
          {stats.pendingWishlists > 0 && (
            <Link
              to="/wishlist"
              className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-sm font-medium hover:bg-rose-100 transition-colors"
            >
              <Heart className="w-4 h-4" />
              {stats.pendingWishlists} notificação{stats.pendingWishlists > 1 ? 's' : ''}
            </Link>
          )}
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Atualizar
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, i) => (
          <Link
            key={i}
            to={stat.href}
            className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.color}`}>
                {stat.icon}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {financialCards.map((card, i) => (
          <div
            key={i}
            className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${card.color}`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Album Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {albumCards.map((card, i) => (
          <Link
            key={i}
            to={card.href}
            className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${card.color}`}>
                {card.icon}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredActions.map((action, i) => (
            <Link
              key={i}
              to={action.path}
              className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-base font-medium text-slate-700 transition-colors"
            >
              <span className="p-2 rounded-lg bg-white text-slate-600">{action.icon}</span>
              {action.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Role Info for Operators */}
      {userRole === 'operator' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-900">Acesso de Operador</p>
              <p className="text-sm text-amber-700 mt-1">
                Você tem acesso a Estoque e Movimentação. Áreas administrativas (Financeiro, Configurações, Usuários)
                são restritas a administradores da sala.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}