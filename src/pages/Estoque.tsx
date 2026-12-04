import { Package, Plus, Search, ChevronLeft, ChevronRight, Download, Upload, Edit, Trash2, ArrowUpDown } from 'lucide-react';
import { useState, useMemo } from 'react';

interface StockItem {
  id: string;
  sku: string;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  category: string;
  cupYear: number;
  qtyForSale: number;
  qtyReserved: number;
  avgUnitCost: number;
  location: string;
  condition: string;
}

export function Estoque() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterCupYear, setFilterCupYear] = useState<number | 'all'>('all');
  const [filterAvailability, setFilterAvailability] = useState<'all' | 'available' | 'low' | 'out'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: keyof StockItem; direction: 'asc' | 'desc' }>({ key: 'sku', direction: 'asc' });
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showBulkActions] = useState(false);

  const itemsPerPage = 15;

  // Mock data
  const mockData: StockItem[] = [
    { id: '1', sku: 'BRA-2022-001', teamCode: 'BRA', stickerNumber: '001', playerName: 'Neymar Jr.', category: 'Comum', cupYear: 2022, qtyForSale: 15, qtyReserved: 2, avgUnitCost: 2.50, location: 'Pasta A1', condition: 'Nova' },
    { id: '2', sku: 'BRA-2022-010', teamCode: 'BRA', stickerNumber: '010', playerName: 'Vinícius Jr.', category: 'Brilhante', cupYear: 2022, qtyForSale: 3, qtyReserved: 1, avgUnitCost: 8.00, location: 'Pasta A1', condition: 'Nova' },
    { id: '3', sku: 'ARG-2022-001', teamCode: 'ARG', stickerNumber: '001', playerName: 'Lionel Messi', category: 'Extras Ouro', cupYear: 2022, qtyForSale: 1, qtyReserved: 0, avgUnitCost: 45.00, location: 'Caixa Especial', condition: 'Nova' },
    { id: '4', sku: 'FRA-2018-007', teamCode: 'FRA', stickerNumber: '007', playerName: 'Kylian Mbappé', category: 'Comum', cupYear: 2018, qtyForSale: 0, qtyReserved: 0, avgUnitCost: 3.00, location: 'Pasta B2', condition: 'Nova' },
    { id: '5', sku: 'GER-2014-011', teamCode: 'GER', stickerNumber: '011', playerName: 'Mesut Özil', category: 'Atualização', cupYear: 2014, qtyForSale: 8, qtyReserved: 3, avgUnitCost: 5.00, location: 'Pasta C1', condition: 'Boa' },
    { id: '6', sku: 'ESP-2010-001', teamCode: 'ESP', stickerNumber: '001', playerName: 'Xavi', category: 'Comum', cupYear: 2010, qtyForSale: 22, qtyReserved: 0, avgUnitCost: 1.50, location: 'Pasta D1', condition: 'Regular' },
    { id: '7', sku: 'BRA-2022-050', teamCode: 'BRA', stickerNumber: '050', playerName: 'Casemiro', category: 'Brilhante', cupYear: 2022, qtyForSale: 2, qtyReserved: 0, avgUnitCost: 12.00, location: 'Pasta A2', condition: 'Nova' },
    { id: '8', sku: 'ARG-2022-015', teamCode: 'ARG', stickerNumber: '015', playerName: 'Ángel Di María', category: 'Extras Prata', cupYear: 2022, qtyForSale: 4, qtyReserved: 1, avgUnitCost: 18.00, location: 'Caixa Especial', condition: 'Nova' },
    { id: '9', sku: 'FRA-2018-001', teamCode: 'FRA', stickerNumber: '001', playerName: 'Hugo Lloris', category: 'Comum', cupYear: 2018, qtyForSale: 12, qtyReserved: 2, avgUnitCost: 2.00, location: 'Pasta B1', condition: 'Boa' },
    { id: '10', sku: 'BRA-2014-010', teamCode: 'BRA', stickerNumber: '010', playerName: 'Neymar Jr.', category: 'Comum', cupYear: 2014, qtyForSale: 5, qtyReserved: 0, avgUnitCost: 4.00, location: 'Pasta E1', condition: 'Regular' },
  ];

  const categories = ['Comum', 'Brilhante', 'Atualização', 'Extras Base', 'Extras Bronze', 'Extras Prata', 'Extras Ouro'];
  const cupYears = [2010, 2014, 2018, 2022, 2026];

  const filteredData = useMemo(() => {
    return mockData.filter(item => {
      const matchesSearch = item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.teamCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.stickerNumber.includes(searchTerm) ||
        (item.playerName?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

      const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
      const matchesCupYear = filterCupYear === 'all' || item.cupYear === filterCupYear;

      let matchesAvailability = true;
      if (filterAvailability === 'available') matchesAvailability = item.qtyForSale > 5;
      else if (filterAvailability === 'low') matchesAvailability = item.qtyForSale > 0 && item.qtyForSale <= 5;
      else if (filterAvailability === 'out') matchesAvailability = item.qtyForSale === 0;

      return matchesSearch && matchesCategory && matchesCupYear && matchesAvailability;
    }).sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [searchTerm, filterCategory, filterCupYear, filterAvailability, sortConfig]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleSort = (key: keyof StockItem) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedItems.size === paginatedData.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(paginatedData.map(d => d.id)));
    }
  };

  const getAvailabilityBadge = (qty: number) => {
    if (qty === 0) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Esgotado</span>;
    if (qty <= 5) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Baixo</span>;
    return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Disponível</span>;
  };

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      'Comum': 'bg-slate-100 text-slate-800',
      'Brilhante': 'bg-amber-100 text-amber-800',
      'Atualização': 'bg-blue-100 text-blue-800',
      'Extras Base': 'bg-purple-100 text-purple-800',
      'Extras Bronze': 'bg-amber-200 text-amber-900',
      'Extras Prata': 'bg-slate-200 text-slate-900',
      'Extras Ouro': 'bg-yellow-100 text-yellow-900',
    };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[category] || 'bg-slate-100 text-slate-800'}`}>{category}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Estoque</h1>
          <p className="text-slate-500 mt-1 text-base">Gerencie suas figurinhas disponíveis para venda</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors">
            <Download className="w-5 h-5" />
            Exportar CSV
          </button>
          <button className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors">
            <Plus className="w-5 h-5" />
            Nova Figura
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Total de SKUs</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{mockData.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Unidades à Venda</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{mockData.reduce((sum, i) => sum + i.qtyForSale, 0)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Reservadas</p>
          <p className="text-3xl font-bold text-amber-700 mt-1">{mockData.reduce((sum, i) => sum + i.qtyReserved, 0)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Valor Total (Custo)</p>
          <p className="text-3xl font-bold text-emerald-700 mt-1">
            R$ {mockData.reduce((sum, i) => sum + i.qtyForSale * i.avgUnitCost, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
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
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Buscar por SKU, time, número, jogador..."
              className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
            />
          </div>
          <select
            value={filterCategory}
            onChange={e => { setFilterCategory(e.target.value); setCurrentPage(1); }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[180px]"
          >
            <option value="all">Todas Categorias</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={filterCupYear}
            onChange={e => { setFilterCupYear(e.target.value === 'all' ? 'all' : Number(e.target.value)); setCurrentPage(1); }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[150px]"
          >
            <option value="all">Todas Copas</option>
            {cupYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={filterAvailability}
            onChange={e => { setFilterAvailability(e.target.value as typeof filterAvailability); setCurrentPage(1); }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[160px]"
          >
            <option value="all">Disponibilidade</option>
            <option value="available">Disponível (&gt;5)</option>
            <option value="low">Estoque Baixo (1-5)</option>
            <option value="out">Esgotado (0)</option>
          </select>
        </div>

        {(searchTerm || filterCategory !== 'all' || filterCupYear !== 'all' || filterAvailability !== 'all') && (
          <button
            onClick={() => { setSearchTerm(''); setFilterCategory('all'); setFilterCupYear('all'); setFilterAvailability('all'); setCurrentPage(1); }}
            className="text-sm text-slate-600 hover:text-slate-900 underline"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Bulk Actions Bar */}
      {showBulkActions && selectedItems.size > 0 && (
        <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-medium">{selectedItems.size} item{selectedItems.size > 1 ? 's' : ''} selecionado{selectedItems.size > 1 ? 's' : ''}</span>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors">
              <Edit className="w-4 h-4" />
              Editar
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors">
              <Upload className="w-4 h-4" />
              Entrada
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors">
              <Download className="w-4 h-4" />
              Saída
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 rounded-lg text-sm font-medium transition-colors">
              <Trash2 className="w-4 h-4" />
              Excluir
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="w-12 px-4 py-3.5 text-center">
                  <input
                    type="checkbox"
                    checked={selectedItems.size === paginatedData.length && paginatedData.length > 0}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
                    aria-label="Selecionar todos"
                  />
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('sku')}>
                  SKU <span className={sortConfig.key === 'sku' ? (sortConfig.direction === 'asc' ? ' ↑' : ' ↓') : ''}></span>
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('teamCode')}>
                  Time
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('stickerNumber')}>
                  Número
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('playerName')}>
                  Jogador
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('category')}>
                  Categoria
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('cupYear')}>
                  Copa
                </th>
                <th className="px-4 py-3.5 text-right text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('qtyForSale')}>
                  Disponível
                </th>
                <th className="px-4 py-3.5 text-right text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('qtyReserved')}>
                  Reservadas
                </th>
                <th className="px-4 py-3.5 text-right text-sm font-semibold text-slate-700 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('avgUnitCost')}>
                  Custo Unit.
                </th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">
                  Localização
                </th>
                <th className="w-12 px-4 py-3.5 text-center text-sm font-semibold text-slate-700">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-16 text-center">
                    <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-900 mb-2">Nenhuma figurinha encontrada</h3>
                    <p className="text-slate-500">Tente ajustar os filtros ou cadastre uma nova figura.</p>
                  </td>
                </tr>
              ) : (
                paginatedData.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={selectedItems.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        className="w-4 h-4 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
                        aria-label={`Selecionar ${item.sku}`}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <code className="text-sm font-mono text-slate-900">{item.sku}</code>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700 font-mono">{item.teamCode}</span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-900 font-mono text-sm">{item.stickerNumber}</td>
                    <td className="px-4 py-3.5 text-slate-700 text-sm">{item.playerName || '<span className="text-slate-400">—</span>'}</td>
                    <td className="px-4 py-3.5">{getCategoryBadge(item.category)}</td>
                    <td className="px-4 py-3.5 text-center text-sm font-medium text-slate-700">{item.cupYear}</td>
                    <td className="px-4 py-3.5 text-right">
                      {getAvailabilityBadge(item.qtyForSale)}
                      <span className="ml-2 text-sm font-mono text-slate-900">{item.qtyForSale}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm text-slate-600">
                      {item.qtyReserved > 0 ? (
                        <span className="text-amber-700 font-medium">{item.qtyReserved}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm font-mono text-slate-900">
                      R$ {item.avgUnitCost.toFixed(2).replace('.', ',')}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-600">{item.location}</td>
                    <td className="px-4 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors" aria-label="Editar">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors" aria-label="Movimentar">
                          <ArrowUpDown className="w-4 h-4" />
                        </button>
                        <button className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors" aria-label="Excluir">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
              Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredData.length)} de {filteredData.length} resultados
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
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
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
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
    </div>
  );
}