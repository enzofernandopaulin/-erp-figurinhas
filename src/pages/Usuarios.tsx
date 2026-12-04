import { Users, UserPlus, Shield, ShieldOff, Mail, Phone, Trash2, CheckCircle, AlertCircle, AlertTriangle, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'operator';
  status: 'ativo' | 'inativo';
  joinedAt: string;
  lastActive: string;
  avatar?: string;
}

export function Usuarios() {
  const { userRole } = useAuthRoom();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'operator'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'ativo' | 'inativo'>('all');
  const [currentPage, setCurrentPage] = useState(1);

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

  // Mock users data
  const mockUsers: User[] = [
    {
      id: 'user_1',
      name: 'Ana Silva',
      email: 'ana.silva@email.com',
      phone: '11 98888-1111',
      role: 'admin',
      status: 'ativo',
      joinedAt: '2024-01-10T10:00:00Z',
      lastActive: '2024-01-15T14:30:00Z'
    },
    {
      id: 'user_2',
      name: 'Bruno Costa',
      email: 'bruno.costa@email.com',
      phone: '11 97777-2222',
      role: 'operator',
      status: 'ativo',
      joinedAt: '2024-01-12T15:45:00Z',
      lastActive: '2024-01-14T09:15:00Z'
    },
    {
      id: 'user_3',
      name: 'Carla Mendes',
      email: 'carla.mendes@email.com',
      phone: '11 96666-3333',
      role: 'admin',
      status: 'ativo',
      joinedAt: '2024-01-08T11:20:00Z',
      lastActive: '2024-01-13T16:00:00Z'
    },
    {
      id: 'user_4',
      name: 'Diego Lopes',
      email: 'diego.lopes@email.com',
      phone: '11 95555-4444',
      role: 'operator',
      status: 'inativo',
      joinedAt: '2024-01-05T08:00:00Z',
      lastActive: '2024-01-10T12:00:00Z'
    },
    {
      id: 'user_5',
      name: 'Eduarda Santos',
      email: 'eduarda.santos@email.com',
      phone: '11 94444-5555',
      role: 'operator',
      status: 'ativo',
      joinedAt: '2024-01-15T08:30:00Z',
      lastActive: '2024-01-15T09:00:00Z'
    }
  ];

  const itemsPerPage = 10;

  const filteredUsers = useMemo(() => {
    return mockUsers.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.phone.includes(searchTerm) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = filterRole === 'all' || user.role === filterRole;
      const matchesStatus = filterStatus === 'all' || user.status === filterStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [searchTerm, filterRole, filterStatus]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (userRole === 'operator') {
    return operatorBlocking;
  }

  const getRoleBadge = (role: User['role']) => {
    if (role === 'admin') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
          <Shield className="w-3 h-3" /> Admin
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
        <ShieldOff className="w-3 h-3" /> Operador
      </span>
    );
  };

  const getStatusBadge = (status: User['status']) => {
    if (status === 'ativo') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
          <CheckCircle className="w-3 h-3" /> Ativo
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
        <AlertCircle className="w-3 h-3" /> Inativo
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gerenciar Usuários</h1>
          <p className="text-slate-500 mt-1 text-base">Controle de acesso e permissões da sua sala</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors">
          <UserPlus className="w-5 h-5" />
          Adicionar Membro
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Total de Membros</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{mockUsers.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Administradores</p>
          <p className="text-3xl font-bold text-purple-700 mt-1">
            {mockUsers.filter(u => u.role === 'admin').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Operadores</p>
          <p className="text-3xl font-bold text-slate-700 mt-1">
            {mockUsers.filter(u => u.role === 'operator').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Ativos</p>
          <p className="text-3xl font-bold text-emerald-700 mt-1">
            {mockUsers.filter(u => u.status === 'ativo').length}
          </p>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Buscar por nome, email, telefone ou função..."
              className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
            />
          </div>
          <select
            value={filterRole}
            onChange={e => { setFilterRole(e.target.value as any); setCurrentPage(1); }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[150px]"
          >
            <option value="all">Todas Funções</option>
            <option value="admin">Administrador</option>
            <option value="operator">Operador</option>
          </select>
          <select
            value={filterStatus}
            onChange={e => { setFilterStatus(e.target.value as any); setCurrentPage(1); }}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all min-w-[150px]"
          >
            <option value="all">Todos Status</option>
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Membro</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Contato</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Função</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Status</th>
                <th className="px-4 py-3.5 text-left text-sm font-semibold text-slate-700">Última Atividade</th>
                <th className="w-12 px-4 py-3.5 text-center text-sm font-semibold text-slate-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-900 mb-2">Nenhum membro encontrado</h3>
                    <p className="text-slate-500">Tente ajustar os filtros ou adicionar um novo membro.</p>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-semibold text-slate-600">
                            {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 text-sm">{user.name}</p>
                          <p className="text-xs text-slate-500">Membro desde {new Date(user.joinedAt).toLocaleDateString('pt-BR')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-4 h-4 text-slate-400" />
                        <span className="truncate max-w-[150px]">{user.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span>{user.phone}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">{getRoleBadge(user.role)}</td>
                    <td className="px-4 py-3.5">{getStatusBadge(user.status)}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-500 whitespace-nowrap">
                      {user.lastActive === user.joinedAt ? 'Hoje' : `Há ${Math.floor((new Date().getTime() - new Date(user.lastActive).getTime()) / (1000 * 60 * 60 * 24))} dias`}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          aria-label="Editar usuário"
                        >
                          <UserPlus className="w-4 h-4" />
                        </button>
                        <button
                          className="p-2 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition-colors"
                          aria-label="Alterar função"
                        >
                          <Shield className="w-4 h-4" />
                        </button>
                        <button
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          aria-label="Remover usuário"
                        >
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
              Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredUsers.length)} de {filteredUsers.length} resultados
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