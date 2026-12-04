import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Package,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  DollarSign,
  Gift,
  Loader2,
  RefreshCw,
  Edit,
  Save,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { toast } from 'sonner';
import type { UUID, CupYear, StickerCategory, MovementType, StorageType } from '@/types/database';
import {
  registerPurchase,
  registerSale,
  getTransactionsByRoom,
  getFinancialSummary,
  type RegisterPurchaseInput,
  type RegisterSaleInput,
} from '@/services/transactionService';
import {
  listStock,
  type StockItem as ServiceStockItem,
} from '@/services/stockService';
import type { RoomRow } from '@/types/database';

// ============================================================
// TIPOS LOCAIS
// ============================================================

interface DisplayMovement {
  id: string;
  type: MovementType;
  sku: string;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  quantity: number;
  unitCost: number;
  totalCost: number;
  location: string;
  clientName?: string;
  notes?: string;
  createdAt: string;
}

interface FormData {
  type: MovementType;
  sku: string;
  quantity: number;
  unitCost: number;
  location: string;
  clientName: string;
  notes: string;
}

interface StockDisplayItem {
  id: string;
  sku: string;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  category: StickerCategory;
  cupYear: CupYear;
  qtyForSale: number;
  qtyReserved: number;
  avgUnitCost: number;
  location: StorageType | string;
  condition: string;
}

const movementTypes: {
  value: MovementType;
  label: string;
  icon: React.ReactNode;
  color: string;
  allowedForOperator: boolean;
}[] = [
  { value: 'entrada', label: 'Entrada', icon: <ArrowDown className="w-4 h-4" />, color: 'bg-emerald-100 text-emerald-700', allowedForOperator: true },
  { value: 'saida', label: 'Saída', icon: <ArrowUp className="w-4 h-4" />, color: 'bg-red-100 text-red-700', allowedForOperator: true },
  { value: 'troca', label: 'Troca', icon: <ArrowLeftRight className="w-4 h-4" />, color: 'bg-blue-100 text-blue-700', allowedForOperator: false },
  { value: 'venda', label: 'Venda', icon: <DollarSign className="w-4 h-4" />, color: 'bg-slate-100 text-slate-700', allowedForOperator: false },
  { value: 'presente', label: 'Presente', icon: <Gift className="w-4 h-4" />, color: 'bg-rose-100 text-rose-700', allowedForOperator: false },
];

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export function Movimentacao() {
  const { activeRoom, user, userRole } = useAuthRoom();

  // Estados
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<MovementType | 'all'>('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingMovement, setEditingMovement] = useState<DisplayMovement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [movements, setMovements] = useState<DisplayMovement[]>([]);
  const [stockItems, setStockItems] = useState<StockDisplayItem[]>([]);
  const [stats, setStats] = useState({
    entrada: 0,
    saida: 0,
    venda: 0,
    troca: 0,
    presente: 0,
    totalValue: 0,
  });

  // Form state
  const [formData, setFormData] = useState<FormData>({
    type: 'entrada',
    sku: '',
    quantity: 1,
    unitCost: 0,
    location: '',
    clientName: '',
    notes: '',
  });

  // Dados derivados
  const selectedStock = useMemo(
    () => stockItems.find((s) => s.sku === formData.sku),
    [formData.sku, stockItems]
  );

  const filteredMovementTypes = useMemo(
    () => (userRole === 'operator' ? movementTypes.filter((t) => t.allowedForOperator) : movementTypes),
    [userRole]
  );

  const itemsPerPage = 10;

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const matchesSearch =
        m.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.teamCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.stickerNumber.includes(searchTerm) ||
        (m.playerName?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        (m.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

      const matchesType = filterType === 'all' || m.type === filterType;
      const matchesDateFrom = !filterDateFrom || m.createdAt >= filterDateFrom;
      const matchesDateTo = !filterDateTo || m.createdAt <= filterDateTo + 'T23:59:59Z';

      return matchesSearch && matchesType && matchesDateFrom && matchesDateTo;
    });
  }, [searchTerm, filterType, filterDateFrom, filterDateTo, movements]);

  const totalPages = Math.ceil(filteredMovements.length / itemsPerPage);
  const paginatedMovements = filteredMovements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // ============================================================
  // CARREGAMENTO DE DADOS
  // ============================================================

  const loadData = useCallback(async () => {
    if (!activeRoom || !user) return;

    setIsLoading(true);
    setError(null);

    try {
      // Carregar movimentações e estoque em paralelo
      const [, stock, financialSummary] = await Promise.all([
        getTransactionsByRoom(activeRoom.id as UUID),
        listStock(activeRoom.id as UUID),
        getFinancialSummary(activeRoom.id as UUID),
      ]);

      const displayMovements: DisplayMovement[] = [];

      setMovements(displayMovements);

      // Transformar estoque em StockDisplayItem
      const displayStock: StockDisplayItem[] = stock.map((s) => ({
        id: s.id,
        sku: s.sku,
        teamCode: s.team_code,
        stickerNumber: s.sticker_number,
        playerName: s.player_name,
        category: s.category as StickerCategory,
        cupYear: s.cup_year as CupYear,
        qtyForSale: s.qty_for_sale,
        qtyReserved: s.qty_reserved,
        avgUnitCost: s.avg_unit_cost,
        location: s.location,
        condition: s.condition,
      }));

      setStockItems(displayStock);

      // Calcular estatísticas
      const typeCounts = displayMovements.reduce(
        (acc, m) => {
          acc[m.type] = (acc[m.type] || 0) + 1;
          return acc;
        },
        {} as Record<MovementType, number>
      );

      setStats({
        entrada: typeCounts.entrada || 0,
        saida: typeCounts.saida || 0,
        venda: typeCounts.venda || 0,
        troca: typeCounts.troca || 0,
        presente: typeCounts.presente || 0,
        totalValue: financialSummary.total_revenue - financialSummary.total_cost,
      });

      // Reset paginação ao carregar novos dados
      setCurrentPage(1);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [activeRoom, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ============================================================
  // HANDLERS DE MODAL
  // ============================================================

  const openModal = (movement?: DisplayMovement) => {
    if (movement) {
      setEditingMovement(movement);
      setFormData({
        type: movement.type,
        sku: movement.sku,
        quantity: movement.quantity,
        unitCost: movement.unitCost,
        location: movement.location,
        clientName: movement.clientName || '',
        notes: movement.notes || '',
      });
    } else {
      setEditingMovement(null);
      setFormData({
        type: 'entrada',
        sku: '',
        quantity: 1,
        unitCost: 0,
        location: '',
        clientName: '',
        notes: '',
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingMovement(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!activeRoom || !user) {
      toast.error('Sala ou usuário não encontrado');
      return;
    }

    // Validações
    if (!formData.sku) {
      toast.error('Selecione uma figurinha');
      return;
    }

    if (formData.quantity < 1) {
      toast.error('Quantidade deve ser maior que zero');
      return;
    }

    const stock = stockItems.find((s) => s.sku === formData.sku);
    if (stock && formData.quantity > stock.qtyForSale && ['saida', 'venda', 'troca', 'presente'].includes(formData.type)) {
      toast.error(`Quantidade indisponível. Estoque: ${stock.qtyForSale}`);
      return;
    }

    const requiresCost = ['entrada', 'venda', 'troca'].includes(formData.type);
    if (requiresCost && formData.unitCost <= 0) {
      toast.error('Custo unitário é obrigatório para este tipo de movimentação');
      return;
    }

    const requiresClient = ['venda', 'troca', 'presente'].includes(formData.type);
    if (requiresClient && !formData.clientName.trim()) {
      toast.error('Nome do cliente é obrigatório para este tipo de movimentação');
      return;
    }

    if (!formData.location) {
      toast.error('Localização é obrigatória');
      return;
    }

    setIsSubmitting(true);

    try {
      if (formData.type === 'entrada') {
        const input: RegisterPurchaseInput = {
          roomId: activeRoom.id as UUID,
          userId: user.id as UUID,
          items: [
            {
              stickerId: stock!.id as UUID,
              quantity: formData.quantity,
              unitCost: formData.unitCost,
              location: formData.location,
              condition: 'Nova',
            },
          ],
          supplierName: formData.clientName || undefined,
          notes: formData.notes || undefined,
        };
        await registerPurchase(input);
      } else if (['venda', 'troca', 'presente'].includes(formData.type)) {
        const saleType = formData.type === 'venda' ? 'sale' : formData.type === 'troca' ? 'trade' : 'gift';

        const input: RegisterSaleInput = {
          roomId: activeRoom.id as UUID,
          userId: user.id as UUID,
          items: [
            {
              stickerId: stock!.id as UUID,
              quantity: formData.quantity,
              unitPrice: formData.unitCost,
              location: formData.location,
            },
          ],
          clientName: formData.clientName,
          notes: formData.notes || undefined,
          type: saleType,
        };
        await registerSale(input);
      } else if (formData.type === 'saida') {
        // Saída simples - usar registerSale com type 'personal_use' ou criar movimento direto
        // Por enquanto, tratar como saída sem custo
        const input: RegisterSaleInput = {
          roomId: activeRoom.id as UUID,
          userId: user.id as UUID,
          items: [
            {
              stickerId: stock!.id as UUID,
              quantity: formData.quantity,
              unitPrice: 0,
              location: formData.location,
            },
          ],
          clientName: 'Uso Pessoal',
          notes: formData.notes || 'Saída para uso pessoal',
          type: 'personal_use',
        };
        await registerSale(input);
      }

      toast.success(editingMovement ? 'Movimentação atualizada com sucesso' : 'Movimentação registrada com sucesso');
      closeModal();
      await loadData(); // Recarregar dados
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao registrar movimentação';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') closeModal();
  };

  // ============================================================
  // HELPERS DE RENDERIZAÇÃO
  // ============================================================

  const getTypeBadge = (type: MovementType) => {
    const config = movementTypes.find((t) => t.value === type);
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config?.color}`}>
        {config?.icon}
        {config?.label}
      </span>
    );
  };

  const requiresClient = (type: MovementType) => ['venda', 'troca', 'presente'].includes(type);
  const requiresCost = (type: MovementType) => ['entrada', 'venda', 'troca'].includes(type);

  const formatCurrency = (value: number) => {
    return `R$ ${value.toFixed(2).replace('.', ',')}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };

  // ============================================================
  // RENDERIZAÇÃO
  // ============================================================

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Movimentação</h1>
            <p className="text-slate-500 mt-1 text-base">Registre entradas, saídas, vendas, trocas e presentes</p>
          </div>
          <div className="flex items-center gap-2 px-6 py-3.5 bg-slate-100 text-slate-500 rounded-lg font-medium text-base">
            <Loader2 className="w-5 h-5 animate-spin" />
            Carregando...
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
              <div className="h-8 bg-slate-200 rounded w-1/4" />
            </div>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4 animate-pulse">
          <div className="h-12 bg-slate-200 rounded-lg" />
          <div className="h-56 bg-slate-200 rounded-lg" />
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
            <h1 className="text-2xl font-bold text-slate-900">Movimentação</h1>
            <p className="text-slate-500 mt-1 text-base">Registre entradas, saídas, vendas, trocas e presentes</p>
          </div>
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
            Tentar Novamente
          </button>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors mx-auto"
          >
            <RefreshCw className="w-5 h-5" />
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Movimentação</h1>
          <p className="text-slate-500 mt-1 text-base">Registre entradas, saídas, vendas, trocas e presentes</p>
        </div>
        <button
          onClick={() => openModal()}
          disabled={isSubmitting}
          className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          <Plus className="w-5 h-5" />
          Nova Movimentação
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Entradas</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.entrada}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Saídas</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{stats.saida}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Vendas</p>
          <p className="text-2xl font-bold text-slate-700 mt-1">{stats.venda}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Trocas</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{stats.troca}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Presentes</p>
          <p className="text-2xl font-bold text-rose-700 mt-1">{stats.presente}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Buscar por SKU, time, cliente, jogador..."
              className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value as typeof filterType);
              setCurrentPage(1);
            }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[150px]"
          >
            <option value="all">Todos Tipos</option>
            {filteredMovementTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={filterDateFrom}
            onChange={(e) => {
              setFilterDateFrom(e.target.value);
              setCurrentPage(1);
            }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[160px]"
            placeholder="Data inicial"
          />
          <input
            type="date"
            value={filterDateTo}
            onChange={(e) => {
              setFilterDateTo(e.target.value);
              setCurrentPage(1);
            }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[160px]"
            placeholder="Data final"
          />
        </div>

        {(searchTerm || filterType !== 'all' || filterDateFrom || filterDateTo) && (
          <button
            onClick={() => {
              setSearchTerm('');
              setFilterType('all');
              setFilterDateFrom('');
              setFilterDateTo('');
              setCurrentPage(1);
            }}
            className="text-sm text-slate-600 hover:text-slate-900 underline"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Movements Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Data</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Tipo</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Figurinha</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Jogador</th>
                <th className="px-4 py-3.5 text-center text-sm font-semibold text-slate-700">Qtd</th>
                <th className="px-4 py-3.5 text-right text-sm font-semibold text-slate-700">Custo Unit.</th>
                <th className="px-4 py-3.5 text-right text-sm font-semibold text-slate-700">Total</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Localização</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Cliente</th>
                <th className="w-12 px-4 py-3.5 text-center text-sm font-semibold text-slate-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedMovements.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-16 text-center">
                    <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-900 mb-2">
                      {movements.length === 0 ? 'Nenhuma movimentação registrada' : 'Nenhuma movimentação encontrada'}
                    </h3>
                    <p className="text-slate-500">
                      {movements.length === 0
                        ? 'Registre sua primeira movimentação para começar.'
                        : 'Tente ajustar os filtros.'}
                    </p>
                    {movements.length === 0 && (
                      <button
                        onClick={() => openModal()}
                        className="mt-4 flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors mx-auto"
                      >
                        <Plus className="w-5 h-5" />
                        Registrar Primeira Movimentação
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedMovements.map((movement) => (
                  <tr key={movement.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 text-sm text-slate-600 whitespace-nowrap">{formatDate(movement.createdAt)}</td>
                    <td className="px-4 py-3.5">{getTypeBadge(movement.type)}</td>
                    <td className="px-4 py-3.5">
                      <code className="text-sm font-mono text-slate-900">{movement.sku}</code>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">
                      {movement.playerName || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3.5 text-center text-sm font-mono text-slate-900">{movement.quantity}</td>
                    <td className="px-4 py-3.5 text-right text-sm font-mono text-slate-900">{formatCurrency(movement.unitCost)}</td>
                    <td className="px-4 py-3.5 text-right text-sm font-mono font-medium text-slate-900">{formatCurrency(movement.totalCost)}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-600">{movement.location}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-600">{movement.clientName || <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        onClick={() => openModal(movement)}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        aria-label="Editar movimentação"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredMovements.length)} de {filteredMovements.length} resultados
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Página anterior"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === pageNum
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                      aria-label={`Página ${pageNum}`}
                      aria-current={currentPage === pageNum ? 'page' : undefined}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Próxima página"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={closeModal}
        title={editingMovement ? 'Editar Movimentação' : 'Nova Movimentação'}
        size="lg"
        closeOnEscape={true}
        closeOnOverlayClick={true}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Type Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-3">Tipo de Movimentação <span className="text-rose-500">*</span></label>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Tipo de movimentação">
              {filteredMovementTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: type.value }))}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    formData.type === type.value
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  role="radio"
                  aria-checked={formData.type === type.value}
                >
                  <span className={`p-2 rounded-lg ${type.color}`}>{type.icon}</span>
                  <span className="text-sm font-medium text-slate-700">{type.label}</span>
                </button>
              ))}
            </div>
            {userRole === 'operator' && (
              <p className="text-xs text-slate-500 mt-2">
                Operadores podem registrar apenas Entradas e Saídas.
              </p>
            )}
          </div>

          {/* SKU Selector */}
          <div>
            <label htmlFor="sku" className="block text-sm font-medium text-slate-700 mb-3">Figurinha <span className="text-rose-500">*</span></label>
            <div className="relative">
              <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <select
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData((prev) => ({ ...prev, sku: e.target.value }))}
                required
                className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
              >
                <option value="">Selecione uma figurinha</option>
                {stockItems.map((item) => (
                  <option key={item.id} value={item.sku}>
                    {item.sku} - {item.playerName || 'Sem jogador'} ({item.qtyForSale} disp.)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Stock Info */}
          {selectedStock && (
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Categoria</p>
                  <p className="font-medium text-slate-900">{selectedStock.category}</p>
                </div>
                <div>
                  <p className="text-slate-500">Copa</p>
                  <p className="font-medium text-slate-900">{selectedStock.cupYear}</p>
                </div>
                <div>
                  <p className="text-slate-500">Disponível</p>
                  <p className="font-medium text-slate-900">{selectedStock.qtyForSale}</p>
                </div>
                <div>
                  <p className="text-slate-500">Custo Médio</p>
                  <p className="font-medium text-slate-900">{formatCurrency(selectedStock.avgUnitCost)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Dynamic Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Quantity */}
            <div>
              <label htmlFor="quantity" className="block text-sm font-medium text-slate-700 mb-3">Quantidade <span className="text-rose-500">*</span></label>
              <input
                type="number"
                id="quantity"
                min="1"
                max={selectedStock?.qtyForSale || 999}
                value={formData.quantity}
                onChange={(e) => setFormData((prev) => ({ ...prev, quantity: Math.max(1, parseInt(e.target.value) || 1) }))}
                required
                className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
              />
              {selectedStock && (
                <p className="text-xs text-slate-500 mt-1">Máximo disponível: {selectedStock.qtyForSale}</p>
              )}
            </div>

            {/* Unit Cost */}
            {requiresCost(formData.type) && (
              <div>
                <label htmlFor="unitCost" className="block text-sm font-medium text-slate-700 mb-3">Custo Unitário (R$) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  id="unitCost"
                  step="0.01"
                  min="0"
                  value={formData.unitCost}
                  onChange={(e) => setFormData((prev) => ({ ...prev, unitCost: parseFloat(e.target.value) || 0 }))}
                  required
                  className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
                  placeholder="0,00"
                />
                {selectedStock && formData.unitCost === 0 && (
                  <p className="text-xs text-slate-500 mt-1">Sugerido: {formatCurrency(selectedStock.avgUnitCost)}</p>
                )}
              </div>
            )}

            {/* Location */}
            <div>
              <label htmlFor="location" className="block text-sm font-medium text-slate-700 mb-3">Localização <span className="text-rose-500">*</span></label>
              <select
                id="location"
                value={formData.location || selectedStock?.location || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                required
                className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all bg-white"
              >
                <option value="">Selecione</option>
                {['Pasta A1', 'Pasta A2', 'Pasta B1', 'Pasta B2', 'Pasta C1', 'Pasta D1', 'Pasta E1', 'Caixa Especial'].map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Client Name */}
            {requiresClient(formData.type) && (
              <div>
                <label htmlFor="clientName" className="block text-sm font-medium text-slate-700 mb-3">Cliente <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  id="clientName"
                  value={formData.clientName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, clientName: e.target.value }))}
                  required
                  placeholder="Nome do cliente"
                  className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
                />
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-3">Observações</label>
            <textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              rows={3}
              placeholder="Detalhes adicionais..."
              className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all resize-none"
            />
          </div>

          {/* Total Preview */}
          {(requiresCost(formData.type) || formData.type === 'presente') && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="font-medium text-emerald-900">Total Estimado</span>
                <span className="text-xl font-bold text-emerald-900">{formatCurrency(formData.quantity * formData.unitCost)}</span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={closeModal}
              className="flex items-center gap-2 px-6 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
              <Save className="w-5 h-5" />
              {editingMovement ? 'Salvar Alterações' : 'Registrar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}