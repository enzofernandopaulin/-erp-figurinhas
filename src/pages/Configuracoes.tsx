import { Settings, AlertCircle, AlertTriangle, Save, Copy, RefreshCw, Shield, Users, QrCode, CheckCircle, XCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuthRoom } from '@/contexts/AuthRoomContext';

interface Room {
  id: string;
  name: string;
  inviteCode: string;
  isActive: boolean;
  createdAt: string;
  memberCount: number;
}

export function Configuracoes() {
  const { userRole } = useAuthRoom();
  const [room, setRoom] = useState<Room | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [saving, setSaving] = useState(false);
  const [regeneratingCode, setRegeneratingCode] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');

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

  // Mock current room data
  useEffect(() => {
    const mockRoom: Room = {
      id: 'room_123',
      name: 'Figurinhas Brasil 2022',
      inviteCode: 'BRA2022ABC',
      isActive: true,
      createdAt: '2024-01-10T10:00:00Z',
      memberCount: 8,
    };
    setRoom(mockRoom);
    setRoomName(mockRoom.name);
  }, []);

  if (userRole === 'operator') {
    return operatorBlocking;
  }

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      if (room) {
        const updatedRoom = { ...room, name: roomName };
        setRoom(updatedRoom);
      }
      setSaving(false);
      setEditMode(false);
    }, 500);
  };

  const handleRegenerateCode = () => {
    setRegeneratingCode(true);
    // Simulate API call to generate new code
    setTimeout(() => {
      const newCode = Math.random().toString(36).substring(2, 12).toUpperCase();
      setGeneratedCode(newCode);
      setRegeneratingCode(false);
      setShowConfirmation(true);
    }, 800);
  };

  const confirmCodeGeneration = () => {
    if (room && generatedCode) {
      const updatedRoom = { ...room, inviteCode: generatedCode };
      setRoom(updatedRoom);
      setShowConfirmation(false);
      setGeneratedCode('');
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    // Show temporary toast (in real app would use toast component)
  };


  if (!room) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Carregando configurações da sala...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Configurações da Sala</h1>
          <p className="text-slate-500 mt-1 text-base">Gerencie as configurações administrativas da sua sala</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-lg">
          <Shield className="w-5 h-5 text-emerald-600" />
          <span className="text-sm font-medium text-slate-700">Administração</span>
        </div>
      </div>

      {/* Room Settings Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Card Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Configurações da Sala</h2>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${room.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              <span className={`text-sm font-medium ${room.isActive ? 'text-emerald-700' : 'text-slate-500'}`}>{room.isActive ? 'Ativa' : 'Inativa'}</span>
            </div>
          </div>
        </div>

        {/* Card Content */}
        <div className="p-6 space-y-6">
          {/* Room Name */}
          <div>
            <label htmlFor="roomName" className="block text-sm font-medium text-slate-700 mb-2">Nome da Sala</label>
            <input
              id="roomName"
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              disabled={!editMode}
              className="w-full px-4 py-3.5 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all disabled:bg-slate-50 disabled:text-slate-500"
              placeholder="Digite o nome da sala"
            />
            <p className="text-xs text-slate-500 mt-1">O nome será visível para todos os membros</p>
          </div>

          {/* Invite Code Section */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-3">Código de Convite</label>
            <div className="flex items-center gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3.5 flex-1 font-mono text-center text-lg font-semibold text-slate-900">
                {room.inviteCode}
              </div>
              <button
                onClick={() => copyToClipboard(room.inviteCode)}
                className="p-3.5 bg-white border border-slate-300 rounded-lg text-slate-600 hover:text-slate-900 hover:border-slate-400 transition-colors"
                aria-label="Copiar código de convite"
              >
                <Copy className="w-5 h-5" />
              </button>
              <button
                onClick={handleRegenerateCode}
                disabled={regeneratingCode}
                className="flex items-center gap-2 px-4 py-3.5 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 hover:border-slate-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {regeneratingCode ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <RefreshCw className="w-5 h-5" />
                    Novo
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2">O código é usado para novos membros entrarem na sala</p>
          </div>

          {/* Danger Zone - Only visible when in edit mode */}
          {editMode && (
            <div className="mt-8 pt-6 border-t border-slate-200">
              <h3 className="text-base font-semibold text-rose-700 flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5" />
                Zona de Perigo
              </h3>
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-rose-900">Deletar Sala Permanentemente</p>
                    <p className="text-sm text-rose-700 mt-1">Esta ação não pode ser desfeita. Todos os dados serão perdidos.</p>
                  </div>
                  <button className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-lg font-medium hover:bg-rose-700 transition-colors">
                    <XCircle className="w-4 h-4" />
                    Deletar Sala
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Card Actions */}
        <div className="px-6 py-5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-4">
          {editMode ? (
            <>
              <button
                onClick={() => {
                  setEditMode(false);
                  setRoomName(room.name);
                }}
                className="px-6 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !roomName.trim()}
                className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-lg font-medium text-base hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving && <Save className="w-5 h-5 animate-pulse" />}
                Salvar Alterações
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditMode(true)}
              className="flex items-center gap-2 px-6 py-3.5 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-base hover:bg-slate-50 transition-colors"
            >
              <Settings className="w-5 h-5" />
              Editar Configurações
            </button>
          )}
        </div>
      </div>

      {/* Additional Settings Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Room Stats */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Estatísticas da Sala</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-sm text-slate-600">Total de Membros</span>
              </div>
              <span className="font-semibold text-slate-900">{room.memberCount}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <span className="text-sm text-slate-600">Álbuns Completos</span>
              </div>
              <span className="font-semibold text-slate-900">3/8</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                  <QrCode className="w-4 h-4" />
                </div>
                <span className="text-sm text-slate-600">Convites Gerados</span>
              </div>
              <span className="font-semibold text-slate-900">15</span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Ações Rápidas</h3>
          <div className="space-y-3">
            <button className="w-full flex items-center gap-3 p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <Save className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <span className="text-sm font-medium text-slate-700">Exportar Configurações</span>
                <span className="text-xs text-slate-500">Download em formato JSON</span>
              </div>
            </button>
            <button className="w-full flex items-center gap-3 p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-colors">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <span className="text-sm font-medium text-slate-700">Ver Logs de Auditoria</span>
                <span className="text-xs text-slate-500">Eventos administrativos</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-3">Novo Código de Convite Gerado</h3>
            <p className="text-sm text-slate-600 mb-4">Seu novo código de convite está pronto:</p>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-lg p-4 mb-6 text-center">
              <div className="font-mono text-xl font-bold text-slate-900">{generatedCode}</div>
            </div>
            <p className="text-xs text-slate-500 mb-6">Guarde este código! Novos membros precisarão dele para entrar na sala.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 px-4 py-3 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmCodeGeneration}
                className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors"
              >
                Confirmar e Ativar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}