import { Heart, Plus, Search, MessageCircle, Phone, CheckCircle, Clock, Trash2, Package, RefreshCw, Loader2, AlertTriangle } from 'lucide-react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';
import { getWishlistItems, checkAndNotifyWishlist, updateWishlistStatus, type WishlistItem } from '@/services/wishlistService';
import type { UUID } from '@/types/database';
import { toast } from 'sonner';

export function Wishlist() {
  const { activeRoom, user } = useAuthRoom();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState<'all' | 'baixa' | 'media' | 'alta'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pendente' | 'encontrada'>('all');

  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWishlist = useCallback(async () => {
    if (!activeRoom || !user) return;

    setIsLoading(true);
    setError(null);

    try {
      const items = await getWishlistItems(activeRoom.id as UUID, user.id as UUID, { status: 'all' });

      // Verificar estoque para itens pendentes
      const pendingIds = items.filter(i => i.status === 'pendente').map(i => i.catalogItemId);
      if (pendingIds.length > 0) {
        const alerts = await checkAndNotifyWishlist(activeRoom.id as UUID, pendingIds);
        const alertMap = new Map(alerts.map(a => [a.catalogItemId, a.quantityAvailable]));

        const updated = items.map(item => ({
          ...item,
          inStock: alertMap.has(item.catalogItemId) || (item.inStock ?? false)
        }));
        setWishlistItems(updated);
      } else {
        setWishlistItems(items);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar wishlist';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [activeRoom, user]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const handleStatusChange = async (id: UUID, newStatus: 'pendente' | 'encontrada') => {
    try {
      await updateWishlistStatus(id, newStatus, user?.id as UUID);
      toast.success(newStatus === 'encontrada' ? 'Pedido marcado como encontrada!' : 'Pedido reaberto.');
      loadWishlist();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao atualizar status';
      toast.error(message);
    }
  };

  const filteredItems = useMemo(() => {
    return wishlistItems.filter(item => {
      const matchesSearch =
        item.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.teamCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.playerName?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        (item.clientContact?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

      const matchesPriority = filterPriority === 'all' || item.priority === filterPriority;
      const matchesStatus = filterStatus === 'all' || item.status === filterStatus;

      return matchesSearch && matchesPriority && matchesStatus;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [wishlistItems, searchTerm, filterPriority, filterStatus]);

  const stats = {
    pending: wishlistItems.filter(i => i.status === 'pendente').length,
    inStock: wishlistItems.filter(i => i.status === 'pendente' && i.inStock).length,
    highPriority: wishlistItems.filter(i => i.priority === 'alta' && i.status === 'pendente').length,
  };

  const getPriorityBadge = (priority: WishlistItem['priority']) => {
    const colors = {
      baixa: 'bg-slate-100 text-slate-700',
      media: 'bg-blue-100 text-blue-700',
      alta: 'bg-rose-100 text-rose-700'
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${colors[priority]}`}>
        {priority}
      </span>
    );
  };

  const getStatusBadge = (status: WishlistItem['status']) => {
    if (status === 'encontrada') {
      return (
        <span className="flex items-center gap-1.5 text-emerald-600 font-medium text-sm">
          <CheckCircle className="w-4 h-4" /> Encontrada
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5 text-amber-600 font-medium text-sm">
        <Clock className="w-4 h-4" /> Pendente
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Wishlist de Clientes</h1>
            <p className="text-slate-500 mt-1 text-base">Gerencie pedidos de figurinhas e notificações de estoque</p>
          </div>
          <div className="flex items-center gap-2 px-6 py-3.5 bg-slate-100 text-slate-500 rounded-lg font-medium text-base">
            <Loader2 className="w-5 h-5 animate-spin" />
            Carregando...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Wishlist de Clientes</h1>
          <p className="text-slate-500 mt-1 text-base">Gerencie pedidos de figurinhas e notificações de estoque</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadWishlist}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            onClick={() => toast.info('Funcionalidade de adicionar pedido em desenvolvimento. Use a tela de Movimentações para registrar entradas.')}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Adicionar Pedido
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Pedidos Pendentes</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Disponíveis no Estoque</p>
          <p className="text-3xl font-bold text-emerald-700 mt-1">{stats.inStock}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Alta Prioridade</p>
          <p className="text-3xl font-bold text-rose-700 mt-1">{stats.highPriority}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por cliente ou figurinha..."
            className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value as any)}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all"
          >
            <option value="all">Todas Prioridades</option>
            <option value="baixa">Baixa</option>
            <option value="media">Média</option>
            <option value="alta">Alta</option>
          </select>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as any)}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all"
          >
            <option value="all">Todos Status</option>
            <option value="pendente">Pendentes</option>
            <option value="encontrada">Encontradas</option>
          </select>
        </div>
      </div>

      {/* Wishlist Grid */}
      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Heart className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900">Nenhum pedido encontrado</h3>
            <p className="text-slate-500">Ajuste os filtros ou adicione um novo pedido.</p>
          </div>
        ) : (
          filteredItems.map(item => (
            <div
              key={item.id}
              className={`bg-white border rounded-xl p-6 transition-all hover:shadow-md ${
                item.inStock && item.status === 'pendente' ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                {/* Client Info */}
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <Heart className={`w-6 h-6 ${item.priority === 'alta' ? 'text-rose-500 fill-rose-500' : 'text-slate-400'}`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{item.clientName}</h3>
                    <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                      {item.clientContact && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-4 h-4" /> {item.clientContact}
                        </span>
                      )}
                      <span>•</span>
                      <span>Há {Math.floor((new Date().getTime() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60 * 24))} dias</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      {getPriorityBadge(item.priority)}
                      {getStatusBadge(item.status)}
                    </div>
                  </div>
                </div>

                {/* Sticker Info */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                  <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center gap-4">
                    <div className="text-center px-3 border-r border-slate-100">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-none">Copa</p>
                      <p className="text-lg font-bold text-slate-900">{item.cupYear}</p>
                    </div>
                    <div className="pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{item.teamCode} {item.stickerNumber}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600 uppercase">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 truncate max-w-[150px]">
                        {item.playerName || 'Jogador não informado'}
                      </p>
                    </div>
                  </div>

                  {/* Stock Alert */}
                  {item.inStock && item.status === 'pendente' && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-800 rounded-lg text-sm font-bold border border-emerald-200">
                      <Package className="w-4 h-4" />
                      Disponível no Estoque!
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {item.clientContact && (
                    <a
                      href={`https://wa.me/55${item.clientContact.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </a>
                  )}
                  <button
                    onClick={() => handleStatusChange(item.id, item.status === 'pendente' ? 'encontrada' : 'pendente')}
                    className="p-3 bg-white border border-slate-300 rounded-lg text-slate-500 hover:text-emerald-600 hover:border-emerald-600 transition-colors"
                    title={item.status === 'pendente' ? 'Marcar como encontrada' : 'Marcar como pendente'}
                  >
                    <CheckCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}