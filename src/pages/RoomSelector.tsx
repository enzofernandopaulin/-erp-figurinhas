import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, LogIn, Check, Loader2, AlertCircle, Home, Users, Key } from 'lucide-react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';
import { createRoom, getRoomByInviteCode } from '@/services/roomService';
import { asUUID } from '@/types/database';

export function RoomSelector() {
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshRooms, signOut, userRooms, activeRoom, setActiveRoom } = useAuthRoom();

  const [mode, setMode] = useState<'create' | 'join' | 'list'>('list');
  const [roomName, setRoomName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedCups, setSelectedCups] = useState<number[]>([2014, 2018, 2022, 2026]);
  const [storageTypes, setStorageTypes] = useState<string[]>(['pasta', 'caixa']);

  const allCups = [2010, 2014, 2018, 2022, 2026];
  const allStorageTypes = ['pasta', 'caixa'];

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!roomName.trim()) {
      setError('Nome da sala é obrigatório.');
      return;
    }

    if (selectedCups.length === 0) {
      setError('Selecione pelo menos uma Copa.');
      return;
    }

    if (storageTypes.length === 0) {
      setError('Selecione pelo menos um tipo de armazenamento.');
      return;
    }

    if (!user) {
      setError('Usuário não autenticado.');
      return;
    }

    setLoading(true);

    try {
      const room = await createRoom({
        name: roomName.trim(),
        createdBy: asUUID(user.id),
        selectedCups,
        storageTypes,
      });

      setSuccessMessage(`Sala "${room.name}" criada com sucesso! Código de convite: ${room.invite_code}`);
      setRoomName('');
      setMode('list');
      await refreshRooms();

      // Auto-navigate to onboarding since it's a new room
      setTimeout(() => {
        navigate('/onboarding');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar sala.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!inviteCode.trim()) {
      setError('Código de convite é obrigatório.');
      return;
    }

    if (!user) {
      setError('Usuário não autenticado.');
      return;
    }

    setLoading(true);

    try {
      // First verify the invite code exists
      const room = await getRoomByInviteCode(inviteCode.toUpperCase());
      if (!room) {
        setError('Código de convite inválido.');
        setLoading(false);
        return;
      }

      // Navigate to join with code
      navigate(`/join-room?code=${encodeURIComponent(inviteCode.toUpperCase())}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao verificar código.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRoom = async (roomId: string) => {
    const { useAuthRoom } = await import('@/contexts/AuthRoomContext');
    // We'll use the context from the parent
    navigate(`/dashboard`);
  };

  const copyInviteCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (authLoading) {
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
    navigate('/auth');
    return null;
  }


  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Minhas Salas</h1>
              <p className="text-sm text-slate-500">Gerencie suas lojas de figurinhas</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        {/* Error/Success Messages */}
        {(error || successMessage) && (
          <div className="mb-6 p-4 rounded-lg flex items-start gap-3 animate-slide-in">
            {error && (
              <>
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 bg-red-50 border border-red-200 p-4 rounded-lg w-full text-sm">{error}</p>
              </>
            )}
            {successMessage && (
              <>
                <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <p className="text-green-800 bg-green-50 border border-green-200 p-4 rounded-lg w-full text-sm">{successMessage}</p>
              </>
            )}
          </div>
        )}

        {/* Room List */}
        {mode === 'list' && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-900">Suas salas</h2>
              <button
                onClick={() => setMode('create')}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-lg font-medium text-sm hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Nova Sala
              </button>
            </div>

            {userRooms.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-2">Nenhuma sala ainda</h3>
                <p className="text-slate-500 mb-6">Crie sua primeira sala ou entre com um código de convite</p>
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => setMode('create')}
                    className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                    Criar Sala
                  </button>
                  <button
                    onClick={() => setMode('join')}
                    className="flex items-center gap-2 px-6 py-3 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
                  >
                    <Key className="w-5 h-5" />
                    Entrar com Código
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {userRooms.map(room => (
                  <button
                    key={room.id}
                    onClick={() => {
                      setActiveRoom(room.id);
                      navigate('/dashboard');
                    }}
                    className={`p-6 rounded-xl border-2 transition-all text-left ${
                      activeRoom?.id === room.id
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1">{room.name}</h3>
                        <p className="text-sm text-slate-500">Código: <code className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-mono">{room.invite_code}</code></p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        room.member.role === 'admin'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {room.member.role === 'admin' ? 'Administrador' : 'Operador'}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center gap-4 text-sm text-slate-500">
                      <span className="flex items-center gap-1">
                        <Home className="w-4 h-4" />
                        {room.selected_cups.join(', ')}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                        {room.storage_types.join(', ')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Create Room Form */}
        {mode === 'create' && (
          <form onSubmit={handleCreateRoom} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 max-w-xl">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => { setMode('list'); setError(null); setSuccessMessage(null); }}
                className="text-slate-500 hover:text-slate-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <h2 className="text-xl font-semibold text-slate-900">Criar Nova Sala</h2>
              <div className="w-6" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Nome da Sala</label>
              <input
                type="text"
                value={roomName}
                onChange={e => setRoomName(e.target.value)}
                className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
                placeholder="Ex: Loja do Centro, Minha Coleção..."
                maxLength={100}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Copas do Mundo (selecione as que trabalha)</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {allCups.map(year => (
                  <label key={year} className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    selectedCups.includes(year)
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}>
                    <input
                      type="checkbox"
                      checked={selectedCups.includes(year)}
                      onChange={e => {
                        if (e.target.checked) {
                          setSelectedCups([...selectedCups, year]);
                        } else {
                          setSelectedCups(selectedCups.filter(y => y !== year));
                        }
                      }}
                      className="w-5 h-5 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
                    />
                    <span className="font-medium text-slate-900">{year}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Como organiza o estoque físico?</label>
              <div className="grid grid-cols-2 gap-3">
                {allStorageTypes.map(type => (
                  <label key={type} className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    storageTypes.includes(type)
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}>
                    <input
                      type="checkbox"
                      checked={storageTypes.includes(type)}
                      onChange={e => {
                        if (e.target.checked) {
                          setStorageTypes([...storageTypes, type]);
                        } else {
                          setStorageTypes(storageTypes.filter(t => t !== type));
                        }
                      }}
                      className="w-5 h-5 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
                    />
                    <span className="font-medium text-slate-900 capitalize">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 bg-slate-900 text-white rounded-lg font-medium text-base flex items-center justify-center gap-2 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Criando...
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5" />
                  Criar Sala
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => { setMode('list'); setError(null); }}
              className="w-full py-3.5 px-6 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
            >
              Voltar
            </button>
          </form>
        )}

        {/* Join Room Form */}
        {mode === 'join' && (
          <form onSubmit={handleJoinRoom} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 max-w-xl mx-auto">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => { setMode('list'); setError(null); }}
                className="text-slate-500 hover:text-slate-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <h2 className="text-xl font-semibold text-slate-900">Entrar na Sala</h2>
              <div className="w-6" />
            </div>

            <p className="text-slate-600 text-sm">
              Digite o código de convite de 8 caracteres recebido do administrador da sala.
            </p>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Código de Convite</label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={inviteCode.toUpperCase()}
                  onChange={e => setInviteCode(e.target.value.toUpperCase())}
                  className="w-full pl-10 pr-4 py-3.5 border border-slate-300 rounded-lg text-base font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all"
                  placeholder="ABC123XY"
                  maxLength={8}
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 bg-slate-900 text-white rounded-lg font-medium text-base flex items-center justify-center gap-2 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Entrar na Sala
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => { setMode('list'); setError(null); }}
              className="w-full py-3.5 px-6 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
            >
              Voltar
            </button>
          </form>
        )}
      </main>
    </div>
  );
}