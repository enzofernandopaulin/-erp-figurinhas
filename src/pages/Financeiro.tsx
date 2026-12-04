import { DollarSign, TrendingUp, TrendingDown, Wallet, ArrowUpRight, Search, Download, Info, AlertTriangle } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';

interface Transaction {
  id: string;
  date: string;
  description: string;
  type: 'receita' | 'despesa';
  category: string;
  amount: number;
  status: 'concluido' | 'pendente';
  movementId?: string;
}

export function Financeiro() {
  const { userRole } = useAuthRoom();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'receita' | 'despesa'>('all');
  const [filterDateRange, setFilterDateRange] = useState('30d');

  const operatorBlocking = (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-amber-900">Acesso restrito</p>
          <p className="text-sm text-amber-700 mt-1">esta área é exclusiva para administradores.</p>
        </div>
      </div>
    </div>
  );

  // Mock data for transactions
  const transactions: Transaction[] = [
    { id: '1', date: '2024-01-15T10:30:00Z', description: 'Venda de Figurinha - BRA-2022-001 (x2)', type: 'receita', category: 'Venda', amount: 15.00, status: 'concluido', movementId: 'mv-1' },
    { id: '2', date: '2024-01-14T14:20:00Z', description: 'Compra de Lote - Brasil 2022', type: 'despesa', category: 'Compra', amount: 37.50, status: 'concluido', movementId: 'mv-2' },
    { id: '3', date: '2024-01-13T09:15:00Z', description: 'Venda de Figurinha - ARG-2022-001', type: 'receita', category: 'Venda', amount: 120.00, status: 'concluido', movementId: 'mv-3' },
    { id: '4', date: '2024-01-10T11:00:00Z', description: 'Material de Escritório (Envelopes)', type: 'despesa', category: 'Operacional', amount: 25.00, status: 'concluido' },
    { id: '5', date: '2024-01-08T16:45:00Z', description: 'Venda de Lote - Atualizações 2014', type: 'receita', category: 'Venda', amount: 45.00, status: 'concluido', movementId: 'mv-4' },
    { id: '6', date: '2024-01-05T09:30:00Z', description: 'Assinatura Software Gestão', type: 'despesa', category: 'Software', amount: 29.90, status: 'concluido' },
  ];

  const stats = {
    totalRevenue: transactions.filter(t => t.type === 'receita').reduce((sum, t) => sum + t.amount, 0),
    totalExpenses: transactions.filter(t => t.type === 'despesa').reduce((sum, t) => sum + t.amount, 0),
    inventoryValue: 1250.75, // Mocked value
    pendingReceivables: 45.00,
  };

  const netProfit = stats.totalRevenue - stats.totalExpenses;

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          t.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || t.type === filterType;
      return matchesSearch && matchesType;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [searchTerm, filterType]);

  if (userRole === 'operator') {
    return operatorBlocking;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Financeiro</h1>
          <p className="text-slate-500 mt-1 text-base">Visão detalhada de receitas, despesas e valor de estoque</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors">
            <Download className="w-5 h-5" />
            Exportar Relatório
          </button>
          <button className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors">
            <DollarSign className="w-5 h-5" />
            Nova Transação
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-slate-500">Receita Total</p>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">R$ {stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-emerald-600 font-medium mt-2 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" /> +12% este mês
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-slate-500">Despesa Total</p>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">R$ {stats.totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-red-600 font-medium mt-2 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" /> +5% este mês
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-slate-500">Lucro Líquido</p>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-slate-900' : 'text-red-600'}`}>
            R$ {netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-2">Margem: {((netProfit / stats.totalRevenue) * 100 || 0).toFixed(1)}%</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-slate-500">Valor de Estoque (Custo)</p>
            <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
              <Info className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">R$ {stats.inventoryValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-slate-500 mt-2">Custo médio ponderado</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transactions Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Transações Recentes</h2>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Buscar transação..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as any)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all"
                >
                  <option value="all">Todas</option>
                  <option value="receita">Receitas</option>
                  <option value="despesa">Despesas</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 text-left">
                  <tr>
                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Data</th>
                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Descrição</th>
                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Categoria</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Valor</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {new Date(t.date).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-900">
                        {t.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium bg-slate-100 text-slate-600 rounded">
                          {t.category}
                        </span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-semibold ${
                        t.type === 'receita' ? 'text-emerald-600' : 'text-red-600'
                      }`}>
                        {t.type === 'receita' ? '+' : '-'} R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          t.status === 'concluido' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {t.status === 'concluido' ? 'Concluído' : 'Pendente'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                        Nenhuma transação encontrada.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Side Panel: Inventory Insights */}
        <div className="space-y-6">
          {/* Weighted Average Cost Explanation */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-slate-400" />
              Custo Médio Ponderado
            </h3>
            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              O valor do seu estoque é calculado com base no custo médio de aquisição de cada figurinha.
            </p>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-500">Total de SKUs</span>
                <span className="font-semibold text-slate-900">42</span>
              </div>
              <div className="flex items-center justify-between text-sm p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-500">Preço Médio / Unidade</span>
                <span className="font-semibold text-slate-900">R$ 3,45</span>
              </div>
            </div>
            <button className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              Ver Detalhes por Item
            </button>
          </div>

          {/* Quick Stats / Distribution */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Distribuição por Categoria</h3>
            <div className="space-y-4">
              {[
                { label: 'Comuns', value: 65, color: 'bg-slate-400' },
                { label: 'Brilhantes', value: 20, color: 'bg-amber-400' },
                { label: 'Extras Ouro', value: 5, color: 'bg-yellow-500' },
                { label: 'Outros', value: 10, color: 'bg-blue-400' },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-slate-600">{item.label}</span>
                    <span className="font-medium text-slate-900">{item.value}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${item.color}`} style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}