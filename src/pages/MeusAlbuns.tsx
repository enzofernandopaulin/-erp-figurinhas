import { Album, Plus, CheckCircle, Clock, Search, RefreshCw, Loader2 } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';
import {
  getOrCreateUserAlbum,
  listUserAlbums,
  getAlbumTeamSummary,
  getAllAlbumsSummary,
  type AlbumTeamSummary,
  type AlbumCollectionSummary,
  type UserAlbumWithProgress,
  TEAM_NAMES,
} from '@/services/albumService';
import type { UUID, CupYear } from '@/types/database';
import { toast } from 'sonner';

interface AlbumDisplayItem extends AlbumTeamSummary {
  status: 'complete' | 'incomplete';
  updatedAt: string;
  completedAt: string | null;
}

export function MeusAlbuns() {
  const { user } = useAuthRoom();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'complete' | 'incomplete'>('all');
  const [albums, setAlbums] = useState<AlbumDisplayItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAlbums = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);

    try {
      // Get all user albums with progress
      const userAlbums = await listUserAlbums(user.id as UUID);

      if (userAlbums.length === 0) {
        setAlbums([]);
        return;
      }

      // Get detailed summary for each album
      const albumSummaries = await Promise.all(
        userAlbums.map(async (album) => {
          const summary = await getAlbumTeamSummary(
            user.id as UUID,
            album.cup_year,
            album.team_code
          );
          return {
            ...summary,
            status: summary.is_completed ? 'complete' as const : 'incomplete' as const,
            updatedAt: album.updated_at,
            completedAt: album.completed_at,
          };
        })
      );

      setAlbums(albumSummaries);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar álbuns';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAlbums();
  }, [loadAlbums]);

  const filteredAlbums = albums.filter((album) => {
    const matchesSearch =
      album.team_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      album.team_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(album.cup_year).includes(searchTerm);
    const matchesStatus = filterStatus === 'all' || album.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: albums.length,
    complete: albums.filter((a) => a.status === 'complete').length,
    incomplete: albums.filter((a) => a.status === 'incomplete').length,
    totalStickers: albums.reduce((sum, a) => sum + a.owned_stickers, 0),
  };

  const handleCreateAlbum = async () => {
    if (!user) return;

    // For now, show a toast - in the future this could open a modal to select cup/team
    toast.info('Funcionalidade "Novo Álbum" em desenvolvimento. Use o Onboarding para criar novos álbuns.');
  };

  const handleRefresh = () => {
    loadAlbums();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Meus Álbuns</h1>
            <p className="text-slate-500 mt-1 text-base">Acompanhe o progresso das suas coleções</p>
          </div>
          <div className="flex items-center gap-2 px-6 py-3.5 bg-slate-100 text-slate-500 rounded-lg font-medium text-base">
            <Loader2 className="w-5 h-5 animate-spin" />
            Carregando...
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
              <div className="h-8 bg-slate-200 rounded w-1/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Meus Álbuns</h1>
            <p className="text-slate-500 mt-1 text-base">Acompanhe o progresso das suas coleções</p>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
            Tentar Novamente
          </button>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={handleRefresh}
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
          <h1 className="text-2xl font-bold text-slate-900">Meus Álbuns</h1>
          <p className="text-slate-500 mt-1 text-base">Acompanhe o progresso das suas coleções</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            onClick={handleCreateAlbum}
            className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Álbum
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Total de Álbuns</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Completos</p>
          <p className="text-3xl font-bold text-emerald-700 mt-1">{stats.complete}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-medium text-slate-500">Em Andamento</p>
          <p className="text-3xl font-bold text-amber-700 mt-1">{stats.incomplete}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por time, ano ou código..."
            className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-700">Filtrar:</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
            className="px-4 py-3.5 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
          >
            <option value="all">Todos</option>
            <option value="complete">Completos</option>
            <option value="incomplete">Em Andamento</option>
          </select>
        </div>
      </div>

      {/* Albums Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredAlbums.length === 0 ? (
          <div className="text-center py-16">
            <Album className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">
              {albums.length === 0 ? 'Nenhum álbum criado' : 'Nenhum álbum encontrado'}
            </h3>
            <p className="text-slate-500">
              {albums.length === 0
                ? 'Crie seu primeiro álbum para começar a acompanhar sua coleção.'
                : 'Tente ajustar os filtros ou crie um novo álbum.'}
            </p>
            {albums.length === 0 && (
              <button
                onClick={handleCreateAlbum}
                className="mt-4 flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors mx-auto"
              >
                <Plus className="w-5 h-5" />
                Criar Primeiro Álbum
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredAlbums.map((album) => (
              <div key={`${album.cup_year}-${album.team_code}`} className="p-6 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <Album className="w-8 h-8 text-slate-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-slate-900">{album.team_name}</h3>
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                          {album.cup_year}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 font-mono">
                          {album.team_code}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        {album.status === 'complete'
                          ? `Completo em ${new Date(album.completedAt!).toLocaleDateString('pt-BR')}`
                          : `Atualizado em ${new Date(album.updatedAt).toLocaleDateString('pt-BR')}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:ml-auto">
                    <div className="w-48 sm:w-64">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-slate-500">Progresso</span>
                        <span className="font-medium text-slate-900">{album.completion_percentage}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            album.status === 'complete' ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                          style={{ width: `${album.completion_percentage}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 text-right">
                        {album.owned_stickers} de {album.total_stickers} figurinhas
                      </p>
                    </div>

                    <span className={`px-3 py-1.5 rounded-full text-sm font-medium flex items-center gap-1.5 ${
                      album.status === 'complete'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {album.status === 'complete' ? (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Completo
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4" />
                          Em Andamento
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}