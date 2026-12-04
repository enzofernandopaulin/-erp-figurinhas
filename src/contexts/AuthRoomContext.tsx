import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { UUID } from '@/types/database';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import type { RoomRow, RoomMemberRow, RoomMemberRole } from '@/types/database';
import { supabase } from '@/lib/supabase';

export interface WishlistNotification {
  id: UUID;
  clientName: string;
  clientPhone: string | null;
  sku: string;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  category: string;
  quantityAvailable: number;
  createdAt: string;
}

interface AuthRoomContextType {
  // Auth
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;

  // Room
  activeRoom: RoomRow | null;
  userRole: RoomMemberRole | null;
  roomMember: RoomMemberRow | null;
  userRooms: (RoomRow & { member: RoomMemberRow })[];
  setActiveRoom: (roomId: UUID) => Promise<void>;
  refreshRooms: () => Promise<void>;

  // Wishlist notifications
  notifications: WishlistNotification[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  markAsRead: (notificationId: UUID) => Promise<void>;
}

const AuthRoomContext = createContext<AuthRoomContextType | null>(null);

export function AuthRoomProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeRoom, setActiveRoomState] = useState<RoomRow | null>(null);
  const [userRole, setUserRole] = useState<RoomMemberRole | null>(null);
  const [roomMember, setRoomMember] = useState<RoomMemberRow | null>(null);
  const [userRooms, setUserRooms] = useState<(RoomRow & { member: RoomMemberRow })[]>([]);

  const [notifications, setNotifications] = useState<WishlistNotification[]>([]);

  // Initialize auth
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      if (sess?.user) {
        fetchUserRooms(sess.user.id);
      } else {
        setUserRooms([]);
        setActiveRoomState(null);
        setUserRole(null);
        setRoomMember(null);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        fetchUserRooms(currentSession.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRooms = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('room_members')
        .select(`
          *,
          rooms!inner (*)
        `)
        .eq('user_id', userId);

      if (error) throw error;

      const roomsWithMembers = (data ?? []).map(m => ({
        ...m.rooms,
        member: m,
      }));

      setUserRooms(roomsWithMembers);

      // Set active room to first room if none selected
      if (roomsWithMembers.length > 0 && !activeRoom) {
        const firstRoom = roomsWithMembers[0];
        setActiveRoomState(firstRoom);
        setUserRole(firstRoom.member.role);
        setRoomMember(firstRoom.member);
        await fetchNotifications(firstRoom.id);
      }
    } catch (err) {
      console.error('Erro ao buscar salas do usuário:', err);
    }
  };

  const fetchNotifications = async (roomId: string) => {
    try {
      const { data, error } = await supabase
        .from('wishlists')
        .select(`
          *,
          catalog_items!inner (sku, team_code, sticker_number, player_name, category)
        `)
        .eq('room_id', roomId)
        .eq('status', 'notified')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      const mapped = (data ?? []).map(w => ({
        id: w.id,
        clientName: w.client_name,
        clientPhone: w.client_phone,
        sku: w.catalog_items.sku,
        teamCode: w.catalog_items.team_code,
        stickerNumber: w.catalog_items.sticker_number,
        playerName: w.catalog_items.player_name,
        category: w.catalog_items.category,
        quantityAvailable: 0, // Would need to fetch from inventory
        createdAt: w.created_at,
      }));

      setNotifications(mapped);
    } catch (err) {
      console.error('Erro ao buscar notificações:', err);
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setActiveRoomState(null);
    setUserRole(null);
    setRoomMember(null);
    setUserRooms([]);
    setNotifications([]);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const setActiveRoom = async (roomId: string) => {
    const room = userRooms.find(r => r.id === roomId);
    if (room) {
      setActiveRoomState(room);
      setUserRole(room.member.role);
      setRoomMember(room.member);
      await fetchNotifications(roomId);
    }
  };

  const refreshRooms = async () => {
    if (user) {
      await fetchUserRooms(user.id);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from('wishlists')
        .update({ status: 'fulfilled' })
        .eq('id', notificationId);

      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    } catch (err) {
      console.error('Erro ao marcar notificação como lida:', err);
    }
  };

  const value: AuthRoomContextType = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    activeRoom,
    userRole,
    roomMember,
    userRooms,
    setActiveRoom,
    refreshRooms,
    notifications,
    unreadCount: notifications.length,
    fetchNotifications: () => activeRoom ? fetchNotifications(activeRoom.id) : Promise.resolve(),
    markAsRead,
  };

  return (
    <AuthRoomContext.Provider value={value}>
      {children}
    </AuthRoomContext.Provider>
  );
}

export function useAuthRoom() {
  const context = useContext(AuthRoomContext);
  if (!context) {
    throw new Error('useAuthRoom deve ser usado dentro de um AuthRoomProvider');
  }
  return context;
}