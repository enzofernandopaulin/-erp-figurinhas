import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Loader2, AlertCircle, ChevronLeft, ChevronRight, Sparkles, Package, ClipboardCheck } from 'lucide-react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';
import { updateRoom, getRoomByInviteCode, joinRoomWithCode } from '@/services/roomService';
import { asUUID } from '@/types/database';

export function Onboarding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, activeRoom, userRole, setActiveRoom, refreshRooms, signOut } = useAuthRoom();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [selectedCups, setSelectedCups] = useState<number[]>([]);
  const [storageTypes, setStorageTypes] = useState<string[]>([]);

  const allCups = [2010, 2014, 2018, 2022, 2026];
  const allStorageTypes = ['pasta', 'caixa'];

  const inviteCode = searchParams.get('code');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    // If there's an invite code in URL, join the room first
    if (inviteCode && activeRoom?.invite_code !== inviteCode.toUpperCase()) {
      handleJoinWithCode(inviteCode.toUpperCase());
    } else if (activeRoom) {
      // Pre-fill with room's current settings
      setSelectedCups(activeRoom.selected_cups?.map(Number) ?? []);
      setStorageTypes(activeRoom.storage_types ?? []);
    }
  }, [inviteCode, activeRoom, user, navigate]);

  const handleJoinWithCode = async (code: string) => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const result = await joinRoomWithCode({ inviteCode: code, userId: asUUID(user.id) });
      setActiveRoom(result.room.id);
      await refreshRooms();
      // Update URL to remove code param
      navigate('/onboarding', { replace: true });
      // Pre-fill with room's current settings
      setSelectedCups(result.room.selected_cups?.map(Number) ?? []);
      setStorageTypes(result.room.storage_types ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar na sala.');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      if (selectedCups.length === 0) {
        setError('Selecione pelo menos uma Copa do Mundo.');
        return;
      }
      setStep(2);
      setError(null);
    } else if (step === 2) {
      if (storageTypes.length === 0) {
        setError('Selecione pelo menos um tipo de armazenamento.');
        return;
      }
      await handleSaveAndFinish();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
      setError(null);
    }
  };

  const handleSaveAndFinish = async () => {
    if (!activeRoom || !user) return;
    setLoading(true);
    setError(null);

    try {
      await updateRoom(activeRoom.id, asUUID(user.id), {
        selectedCups,
        storageTypes,
        onboardingCompleted: true,
      });

      setSuccessMessage('Configurações salvas com sucesso!');
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCup = (year: number) => {
    setSelectedCups(prev => prev.includes(year)
      ? prev.filter(y => y !== year)
      : [...prev, year]
    );
  };

  const toggleStorage = (type: string) => {
    setStorageTypes(prev => prev.includes(type)
      ? prev.filter(t => t !== type)
      : [...prev, type]
    );
  };

  if (!user) return null;

  const isInRoom = !!activeRoom;
  const isAdmin = userRole === 'admin';

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{isInRoom ? 'Configurar Sala' : 'Configuração Inicial'}</h1>
              <p className="text-sm text-slate-500">Passo {step} de 2</p>
            </div>
          </div>
          {isInRoom && (
            <button
              onClick={signOut}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sair
            </button>
          )}
        </div>
      </header>

      {/* Progress Bar */}
      <div className="max-w-2xl mx-auto px-6 py-4">
        <div className="flex items-center gap-2">
          {[1, 2].map(s => (
            <React.Fragment key={s}>
              <div className={`flex-1 h-2 rounded-full transition-colors ${
                s < step ? 'bg-slate-900' : s === step ? 'bg-slate-400' : 'bg-slate-200'
              }`} />
              {s < 2 && <div className="w-2" />}
            </React.Fragment>
          ))}
        </div>
        <div className="flex justify-between text-xs text-slate-500 mt-2">
          <span className={step >= 1 ? 'font-medium text-slate-900' : ''}>Copas</span>
          <span className={step >= 2 ? 'font-medium text-slate-900' : ''}>Armazenamento</span>
        </div>
      </div>

      <main className="max-w-2xl mx-auto p-6">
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

        {/* Step 1: Select Cups */}
        {step === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 animate-fade-in">
            <div className="text-center mb-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-slate-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Quais Copas do Mundo você trabalha?</h2>
              <p className="text-slate-500 mt-2 text-base">Selecione todas as edições que fazem parte do seu estoque</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {allCups.map(year => (
                <label
                  key={year}
                  className={`flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all cursor-pointer ${
                    selectedCups.includes(year)
                      ? 'border-slate-900 bg-slate-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedCups.includes(year)}
                    onChange={() => toggleCup(year)}
                    className="w-5 h-5 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
                  />
                  <span className="text-xl font-bold text-slate-900">{year}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={handleNext}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Próximo</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Storage Types */}
        {step === 2 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 animate-fade-in">
            <div className="text-center mb-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-slate-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Como você organiza o estoque físico?</h2>
              <p className="text-slate-500 mt-2 text-base">Selecione os tipos de armazenamento que utiliza</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {allStorageTypes.map(type => (
                <label
                  key={type}
                  className={`flex flex-col items-center gap-4 p-6 rounded-xl border-2 transition-all cursor-pointer ${
                    storageTypes.includes(type)
                      ? 'border-slate-900 bg-slate-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={storageTypes.includes(type)}
                    onChange={() => toggleStorage(type)}
                    className="w-5 h-5 text-slate-900 border-slate-300 rounded focus:ring-slate-500"
                  />
                  <div className="text-center">
                    {type === 'pasta' ? (
                      <svg className="w-12 h-12 text-slate-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                    ) : (
                      <svg className="w-12 h-12 text-slate-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    )}
                    <span className="text-lg font-semibold text-slate-900 capitalize">{type}</span>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-6 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
                Voltar
              </button>
              <button
                onClick={handleNext}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="w-5 h-5" />
                    Concluir
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Not in a room yet - redirect message */}
        {!isInRoom && !loading && (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-2">Aguardando entrada na sala...</h3>
            <p className="text-slate-500">Você será redirecionado automaticamente após entrar com o código de convite.</p>
            {loading && (
              <Loader2 className="w-8 h-8 animate-spin text-slate-600 mx-auto mt-4" />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

import React from 'react';