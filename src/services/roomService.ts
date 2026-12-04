// ============================================================
// SERVIÇO DE SALAS/GRUPOS (Rooms)
// ============================================================

import { supabase } from './supabaseClient';
import type {
  RoomInsert,
  RoomRow,
  RoomMemberInsert,
  RoomMemberRow,
  RoomMemberRole,
  UUID,
  OnboardingPreferences,
  CupYear,
  StorageType,
} from '@/types/database';

export interface CreateRoomInput {
  name: string;
  createdBy: UUID;
  selectedCups?: number[];
  storageTypes?: string[];
}

export interface RoomWithMember extends RoomRow {
  member: RoomMemberRow | null;
  memberCount: number;
}

export interface InviteCodeResult {
  code: string;
}

export interface JoinRoomInput {
  inviteCode: string;
  userId: UUID;
  onboardingPreferences?: OnboardingPreferences;
}

export interface UpdateRoomInput {
  name?: string;
  selectedCups?: number[];
  storageTypes?: string[];
  onboardingCompleted?: boolean;
}

export interface RoomMemberWithProfile extends RoomMemberRow {
  userProfile?: {
    id: UUID;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
  };
}

// ============================================================
// CRIAÇÃO DE SALA
// ============================================================

/**
 * Cria uma nova sala/grupo de colecionadores
 * O criador vira admin automaticamente
 */
export async function createRoom(input: CreateRoomInput): Promise<RoomRow> {
  const { name, createdBy, selectedCups, storageTypes } = input;

  if (!name || name.trim().length === 0) {
    throw new Error('Nome da sala é obrigatório.');
  }

  if (name.trim().length > 100) {
    throw new Error('Nome da sala deve ter no máximo 100 caracteres.');
  }

  // Criar sala (invite_code é gerado automaticamente pelo banco)
  const roomInsert: RoomInsert = {
    name: name.trim(),
    selected_cups: (selectedCups ?? [2014, 2018, 2022, 2026]) as CupYear[],
    storage_types: (storageTypes ?? ['pasta', 'caixa']) as StorageType[],
    onboarding_completed: false,
  };

  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .insert(roomInsert)
    .select()
    .single();

  if (roomError || !room) {
    throw new Error(`Erro ao criar sala: ${roomError?.message ?? 'Desconhecido'}`);
  }

  // Adicionar criador como admin
  const memberInsert: RoomMemberInsert = {
    room_id: room.id,
    user_id: createdBy,
    role: 'admin',
  };

  const { error: memberError } = await supabase
    .from('room_members')
    .insert(memberInsert);

  if (memberError) {
    // Rollback: deletar sala criada
    await supabase.from('rooms').delete().eq('id', room.id);
    throw new Error(`Erro ao adicionar admin: ${memberError.message}`);
  }

  return room;
}

/**
 * Busca salas onde o usuário é membro
 */
export async function getUserRooms(userId: UUID): Promise<RoomWithMember[]> {
  const { data: memberships, error } = await supabase
    .from('room_members')
    .select(`
      *,
      rooms!inner (*)
    `)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Erro ao buscar salas do usuário: ${error.message}`);
  }

  // Buscar contagem de membros para cada sala
  const roomIds = (memberships ?? []).map(m => m.room_id);
  const memberCounts = await getMemberCounts(roomIds);

  return (memberships ?? []).map(m => ({
    ...m.rooms,
    member: m,
    memberCount: memberCounts.get(m.room_id) ?? 0,
  }));
}

/**
 * Busca uma sala por ID (com verificação de membro)
 */
export async function getRoomById(roomId: UUID, userId?: UUID): Promise<RoomWithMember | null> {
  const { data: room, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Erro ao buscar sala: ${error.message}`);
  }

  let member: RoomMemberRow | null = null;
  if (userId) {
    const { data: membership } = await supabase
      .from('room_members')
      .select('*')
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .single();
    member = membership ?? null;
  }

  const memberCount = (await getMemberCounts([roomId])).get(roomId) ?? 0;

  return {
    ...room,
    member,
    memberCount,
  };
}

/**
 * Busca uma sala pelo código de convite
 */
export async function getRoomByInviteCode(inviteCode: string): Promise<RoomRow | null> {
  const { data: room, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('invite_code', inviteCode.toUpperCase())
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Erro ao buscar sala por código: ${error.message}`);
  }

  return room;
}

/**
 * Atualiza configurações da sala (apenas admin)
 */
export async function updateRoom(
  roomId: UUID,
  userId: UUID,
  input: UpdateRoomInput
): Promise<RoomRow> {
  // Verificar permissão de admin
  const isAdmin = await checkUserRole(roomId, userId, 'admin');
  if (!isAdmin) {
    throw new Error('Apenas administradores podem atualizar a sala.');
  }

  const updates: Partial<RoomInsert> = {};
  if (input.name !== undefined) {
    if (!input.name.trim()) throw new Error('Nome não pode ser vazio.');
    if (input.name.trim().length > 100) throw new Error('Nome muito longo.');
    updates.name = input.name.trim();
  }
  if (input.selectedCups !== undefined) {
    updates.selected_cups = input.selectedCups as CupYear[];
  }
  if (input.storageTypes !== undefined) {
    updates.storage_types = input.storageTypes as StorageType[];
  }
  if (input.onboardingCompleted !== undefined) {
    updates.onboarding_completed = input.onboardingCompleted;
  }

  const { data, error } = await supabase
    .from('rooms')
    .update(updates)
    .eq('id', roomId)
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao atualizar sala: ${error.message}`);
  }

  return data;
}

/**
 * Gera um novo código de convite para a sala (apenas admin)
 * Atualiza o invite_code da própria sala
 */
export async function generateNewInviteCode(roomId: UUID, userId: UUID): Promise<InviteCodeResult> {
  const isAdmin = await checkUserRole(roomId, userId, 'admin');
  if (!isAdmin) {
    throw new Error('Apenas administradores podem gerar códigos de convite.');
  }

  const { data: room } = await supabase
    .from('rooms')
    .select('id')
    .eq('id', roomId)
    .single();

  if (!room) {
    throw new Error('Sala não encontrada.');
  }

  // Gerar código único
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  let attempts = 0;
  let found = false;
  while (!found && attempts <= 10) {
    code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const { data: existing } = await supabase
      .from('rooms')
      .select('id')
      .eq('invite_code', code)
      .single();
    if (!existing) {
      found = true;
    } else {
      attempts++;
    }
  }
  if (!found) {
    throw new Error('Não foi possível gerar código único.');
  }

  const { error } = await supabase
    .from('rooms')
    .update({ invite_code: code })
    .eq('id', roomId);

  if (error) {
    throw new Error(`Erro ao gerar novo código: ${error.message}`);
  }

  return { code };
}

// ============================================================
// ENTRADA NA SALA (ONBOARDING)
// ============================================================

/**
 * Usuário entra na sala via código de convite
 * Salva preferências de onboarding (se houver coluna, senão ignora)
 */
export async function joinRoomWithCode(input: JoinRoomInput): Promise<{
  room: RoomRow;
  member: RoomMemberRow;
}> {
  const { inviteCode, userId } = input;

  // Buscar sala pelo código
  const room = await getRoomByInviteCode(inviteCode);
  if (!room) {
    throw new Error('Código de convite inválido.');
  }

  const roomId = room.id;

  // Verificar se já é membro
  const { data: existingMember } = await supabase
    .from('room_members')
    .select('*')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .single();

  if (existingMember) {
    const { data: roomData } = await supabase.from('rooms').select('*').eq('id', roomId).single();
    return { room: roomData!, member: existingMember };
  }

  // Criar membership
  const memberInsert: RoomMemberInsert = {
    room_id: roomId,
    user_id: userId,
    role: 'operator',
  };

  const { data: member, error: memberError } = await supabase
    .from('room_members')
    .insert(memberInsert)
    .select()
    .single();

  if (memberError) {
    throw new Error(`Erro ao entrar na sala: ${memberError.message}`);
  }

  return { room, member };
}

/**
 * Adiciona membro manualmente (apenas admin)
 */
export async function addMember(
  roomId: UUID,
  adminId: UUID,
  targetUserId: UUID,
  role: RoomMemberRole = 'operator'
): Promise<RoomMemberRow> {
  const isAdmin = await checkUserRole(roomId, adminId, 'admin');
  if (!isAdmin) {
    throw new Error('Apenas administradores podem adicionar membros.');
  }

  if (role === 'admin') {
    const adminCount = await countAdmins(roomId);
    if (adminCount >= 5) {
      throw new Error('Limite de 5 administradores por sala atingido.');
    }
  }

  const { data, error } = await supabase
    .from('room_members')
    .upsert({
      room_id: roomId,
      user_id: targetUserId,
      role,
    }, { onConflict: 'room_id,user_id' })
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao adicionar membro: ${error.message}`);
  }

  return data;
}

/**
 * Remove membro da sala (apenas admin, não pode remover último admin)
 */
export async function removeMember(
  roomId: UUID,
  adminId: UUID,
  targetUserId: UUID
): Promise<void> {
  const isAdmin = await checkUserRole(roomId, adminId, 'admin');
  if (!isAdmin) {
    throw new Error('Apenas administradores podem remover membros.');
  }

  // Não permitir remover a si mesmo se for o único admin
  const targetRole = await getUserRole(roomId, targetUserId);
  if (targetRole === 'admin') {
    const adminCount = await countAdmins(roomId);
    if (adminCount <= 1) {
      throw new Error('Não é possível remover o único administrador da sala.');
    }
  }

  const { error } = await supabase
    .from('room_members')
    .delete()
    .eq('room_id', roomId)
    .eq('user_id', targetUserId);

  if (error) {
    throw new Error(`Erro ao remover membro: ${error.message}`);
  }
}

/**
 * Altera role de um membro (apenas admin)
 */
export async function changeMemberRole(
  roomId: UUID,
  adminId: UUID,
  targetUserId: UUID,
  newRole: RoomMemberRole
): Promise<RoomMemberRow> {
  const isAdmin = await checkUserRole(roomId, adminId, 'admin');
  if (!isAdmin) {
    throw new Error('Apenas administradores podem alterar roles.');
  }

  // Se promovendo a admin, verificar limite
  if (newRole === 'admin') {
    const currentRole = await getUserRole(roomId, targetUserId);
    if (currentRole !== 'admin') {
      const adminCount = await countAdmins(roomId);
      if (adminCount >= 5) {
        throw new Error('Limite de 5 administradores atingido.');
      }
    }
  }

  // Se rebaixando admin, verificar se não é o último
  const currentRole = await getUserRole(roomId, targetUserId);
  if (currentRole === 'admin' && newRole !== 'admin') {
    const adminCount = await countAdmins(roomId);
    if (adminCount <= 1) {
      throw new Error('Não é possível remover o único administrador.');
    }
  }

  const { data, error } = await supabase
    .from('room_members')
    .update({ role: newRole })
    .eq('room_id', roomId)
    .eq('user_id', targetUserId)
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao alterar role: ${error.message}`);
  }

  return data;
}

/**
 * Lista membros da sala com perfis
 */
export async function listMembers(roomId: UUID, userId: UUID): Promise<RoomMemberWithProfile[]> {
  const isMember = await checkUserRole(roomId, userId, ['admin', 'operator']);
  if (!isMember) {
    throw new Error('Acesso negado.');
  }

  const { data, error } = await supabase
    .from('room_members')
    .select(`
      *,
      user_profiles:profiles!inner (id, email, full_name, avatar_url)
    `)
    .eq('room_id', roomId)
    .order('role', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Erro ao listar membros: ${error.message}`);
  }

  return (data ?? []).map(m => ({
    ...m,
    userProfile: m.user_profiles as RoomMemberWithProfile['userProfile'],
  }));
}

// ============================================================
// PREFERÊNCIAS DE ONBOARDING (salvas localmente ou em metadata do usuário)
// ============================================================

/**
 * Atualiza preferências de onboarding (salvas no auth.user_metadata)
 */
export async function updateOnboardingPreferences(
  _roomId: UUID,
  userId: UUID,
  preferences: Partial<OnboardingPreferences>
): Promise<OnboardingPreferences> {
  // Buscar metadata atual
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.id !== userId) {
    throw new Error('Usuário não autenticado.');
  }

  const currentPrefs = (user.user_metadata?.onboarding_preferences as OnboardingPreferences) ?? {};
  const newPrefs = { ...currentPrefs, ...preferences };

  const { error } = await supabase.auth.updateUser({
    data: { onboarding_preferences: newPrefs }
  });

  if (error) {
    throw new Error(`Erro ao atualizar preferências: ${error.message}`);
  }

  return newPrefs;
}

/**
 * Busca preferências de onboarding do usuário (do auth.user_metadata)
 */
export async function getOnboardingPreferences(
  _roomId: UUID,
  userId: UUID
): Promise<OnboardingPreferences> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.id !== userId) {
    return {};
  }

  return (user.user_metadata?.onboarding_preferences as OnboardingPreferences) ?? {};
}

// ============================================================
// AUXILIARES DE PERMISSÃO
// ============================================================

async function checkUserRole(
  roomId: UUID,
  userId: UUID,
  allowedRoles: RoomMemberRole | RoomMemberRole[]
): Promise<boolean> {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  const { data, error } = await supabase
    .from('room_members')
    .select('role')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .single();

  if (error || !data) return false;
  return roles.includes(data.role);
}

async function getUserRole(roomId: UUID, userId: UUID): Promise<RoomMemberRole | null> {
  const { data } = await supabase
    .from('room_members')
    .select('role')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .single();

  return data?.role ?? null;
}

async function countAdmins(roomId: UUID): Promise<number> {
  const { count, error } = await supabase
    .from('room_members')
    .select('*', { count: 'exact', head: true })
    .eq('room_id', roomId)
    .eq('role', 'admin');

  if (error) return 0;
  return count ?? 0;
}

async function getMemberCounts(roomIds: UUID[]): Promise<Map<UUID, number>> {
  if (roomIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from('room_members')
    .select('room_id')
    .in('room_id', roomIds);

  if (error) return new Map();

  const counts = new Map<UUID, number>();
  for (const m of data ?? []) {
    counts.set(m.room_id, (counts.get(m.room_id) ?? 0) + 1);
  }
  return counts;
}

// ============================================================
// ESTATÍSTICAS DA SALA
// ============================================================

export async function getRoomStats(roomId: UUID, userId: UUID): Promise<{
  memberCount: number;
  adminCount: number;
  operatorCount: number;
  totalStickers: number;
  totalValue: number;
  pendingWishlists: number;
}> {
  const isMember = await checkUserRole(roomId, userId, ['admin', 'operator']);
  if (!isMember) {
    throw new Error('Acesso negado.');
  }

  const [memberCount, adminCount, operatorCount, inventoryStats, wishlistCount] = await Promise.all([
    supabase.from('room_members').select('*', { count: 'exact', head: true }).eq('room_id', roomId),
    supabase.from('room_members').select('*', { count: 'exact', head: true }).eq('room_id', roomId).eq('role', 'admin'),
    supabase.from('room_members').select('*', { count: 'exact', head: true }).eq('room_id', roomId).eq('role', 'operator'),
    supabase.from('inventory').select('qty_for_sale, avg_unit_cost').eq('room_id', roomId),
    supabase.from('wishlists').select('*', { count: 'exact', head: true }).eq('room_id', roomId).eq('status', 'pending'),
  ]);

  const totalStickers = (inventoryStats.data ?? []).reduce((sum, i) => sum + i.qty_for_sale, 0);
  const totalValue = (inventoryStats.data ?? []).reduce((sum, i) => sum + i.qty_for_sale * i.avg_unit_cost, 0);

  return {
    memberCount: memberCount.count ?? 0,
    adminCount: adminCount.count ?? 0,
    operatorCount: operatorCount.count ?? 0,
    totalStickers,
    totalValue: Number(totalValue.toFixed(2)),
    pendingWishlists: wishlistCount.count ?? 0,
  };
}