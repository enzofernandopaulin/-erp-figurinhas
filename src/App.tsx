import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthRoomProvider } from '@/contexts/AuthRoomContext';
import { ProtectedRoute, RoleGuard, RequireActiveRoom } from '@/components/layout/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { Auth } from '@/pages/Auth';
import { RoomSelector } from '@/pages/RoomSelector';
import { Onboarding } from '@/pages/Onboarding';
import { Dashboard } from '@/pages/Dashboard';
import { MeusAlbuns } from '@/pages/MeusAlbuns';
import { Estoque } from '@/pages/Estoque';
import { Movimentacao } from '@/pages/Movimentacao';
import { Financeiro } from '@/pages/Financeiro';
import { Wishlist } from '@/pages/Wishlist';
import { Configuracoes } from '@/pages/Configuracoes';
import { Usuarios } from '@/pages/Usuarios';

function App() {
  return (
    <BrowserRouter>
      <AuthRoomProvider>
        <ProtectedRoute>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/room-selector" element={<RoomSelector />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/join-room" element={<Onboarding />} />
            <Route
              element={
                <RequireActiveRoom>
                  <AppLayout />
                </RequireActiveRoom>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/albuns" element={<MeusAlbuns />} />
              <Route path="/estoque" element={<Estoque />} />
              <Route path="/movimentacao" element={<Movimentacao />} />
              <Route
                path="/financeiro"
                element={
                  <RoleGuard allowedRoles={['admin']} fallbackPath="/dashboard">
                    <Financeiro />
                  </RoleGuard>
                }
              />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route
                path="/configuracoes"
                element={
                  <RoleGuard allowedRoles={['admin']} fallbackPath="/dashboard">
                    <Configuracoes />
                  </RoleGuard>
                }
              />
              <Route
                path="/usuarios"
                element={
                  <RoleGuard allowedRoles={['admin']} fallbackPath="/dashboard">
                    <Usuarios />
                  </RoleGuard>
                }
              />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </ProtectedRoute>
      </AuthRoomProvider>
    </BrowserRouter>
  );
}

export default App;