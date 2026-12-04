// ============================================================
// SERVIÇO DE WISHLIST / PEDIDOS DE FIGURINHAS
// ============================================================

import { supabase } from './supabaseClient';
import type {
  WishlistInsert,
  WishlistUpdate,
  CatalogItemRow,
  StickerCategory,
  InventoryRow,
  UUID,
} from '@/types/database';

export interface CreateWishlistItemInput {
  roomId: UUID;
  userId: UUID;
  catalogItemId: UUID;
  priority: 'baixa' | 'media' | 'alta';
  notes?: string;
  clientName?: string;
  clientContact?: string;
}

export interface WishlistItem {
  id: UUID;
  roomId: UUID;
  userId: UUID;
  catalogItemId: UUID;
  clientName: string;
  clientContact: string | null;
  cupYear: number;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  category: StickerCategory;
  priority: 'baixa' | 'media' | 'alta';
  status: 'pending' | 'notified' | 'fulfilled' | 'pendente' | 'encontrada';
  createdAt: string;
  updatedAt: string;
  inStock?: boolean; // Cache de disponibilidade
}

export interface WishlistAlert {
  wishlistId: UUID;
  clientName: string;
  clientPhone: string | null;
  catalogItemId: UUID;
  sku: string;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  category: StickerCategory;
  quantityAvailable: number;
  cupYear: number;
}

/**
 * Lista todos os pedidos de wishlist de uma sala para um usuário específico
 */
export async function getWishlistItems(
  roomId: UUID,
  userId: UUID,
  options?: {
    status?: 'pending' | 'all';
    limit?: number;
    offset?: number;
  }
    ): Promise<WishlistItem[]> {
  let query = supabase
    .from('wishlists')
    .select(`
      id,
      room_id,
      user_id,
      catalog_item_id,
      client_name,
      client_contact,
      priority,
      status,
      created_at,
      updated_at,
      catalog_items!inner (
        cup_year,
        team_code,
        sticker_number,
        player_name,
        category,
        sku
      )
    `)
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (options?.status && options.status !== 'all') {
    query = query.eq('status', options.status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Erro ao buscar wishlist: ${error.message}`);
  }

  // Transformar dados para interface
  const items: WishlistItem[] = (data ?? []).map(wish => ({
    id: wish.id,
    roomId: wish.room_id,
    userId: wish.user_id,
    catalogItemId: wish.catalog_item_id,
    clientName: wish.client_name,
    clientContact: wish.client_contact,
    cupYear: (wish.catalog_items as unknown as CatalogItemRow).cup_year,
    teamCode: (wish.catalog_items as unknown as CatalogItemRow).team_code,
    stickerNumber: (wish.catalog_items as unknown as CatalogItemRow).sticker_number,
    playerName: (wish.catalog_items as unknown as CatalogItemRow).player_name,
    category: (wish.catalog_items as unknown as CatalogItemRow).category,
    priority: wish.priority,
    status: wish.status,
    createdAt: wish.created_at,
    updatedAt: wish.updated_at,
    inStock: undefined, // Será preenchido via checkAndNotifyWishlist se necessário
  }));

  return items;
}

/**
 * Cria um novo pedido de wishlist
 */
export async function createWishlistItem(
  input: CreateWishlistItemInput
): Promise<WishlistItem> {
  const insertData: WishlistInsert = {
    room_id: input.roomId,
    catalog_item_id: input.catalogItemId,
    client_name: input.clientName ?? '',
    status: 'pending',
  };

  const { data, error } = await supabase
    .from('wishlists')
    .insert(insertData)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Erro ao criar pedido: ${error?.message ?? 'Desconhecido'}`);
  }

  // Carregar detalhes do catálogo
  const catalogItem = await getCatalogItemById(input.catalogItemId);
  return {
    id: data.id,
    roomId: data.room_id,
    userId: data.user_id,
    catalogItemId: data.catalog_item_id,
    clientName: data.client_name,
    clientContact: data.client_contact,
    cupYear: catalogItem?.cup_year ?? 0,
    teamCode: catalogItem?.team_code ?? '',
    stickerNumber: catalogItem?.sticker_number ?? '',
    playerName: catalogItem?.player_name ?? null,
    category: catalogItem?.category ?? 'comum',
    priority: data.priority,
    status: data.status,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    inStock: undefined,
  };
}

/**
 * Atualiza status de um pedido (pendente → encontrada)
 */
export async function updateWishlistStatus(
  wishlistId: UUID,
  status: 'pending' | 'notified' | 'fulfilled' | 'pendente' | 'encontrada',
  foundBy?: UUID
): Promise<WishlistItem> {
  const mappedStatus = status === 'pendente'
    ? 'pending'
    : status === 'encontrada'
      ? 'notified'
      : status;
  const updateData: WishlistUpdate = {
    status: mappedStatus,
  };


  const { data, error } = await supabase
    .from('wishlists')
    .update(updateData)
    .eq('id', wishlistId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Erro ao atualizar status do pedido: ${error?.message ?? 'Desconhecido'}`);
  }

  const catalogItem = await getCatalogItemById(data.catalog_item_id);
  return {
    id: data.id,
    roomId: data.room_id,
    userId: data.user_id,
    catalogItemId: data.catalog_item_id,
    clientName: data.client_name,
    clientContact: data.client_contact,
    cupYear: catalogItem?.cup_year ?? 0,
    teamCode: catalogItem?.team_code ?? '',
    stickerNumber: catalogItem?.sticker_number ?? '',
    playerName: catalogItem?.player_name ?? null,
    category: catalogItem?.category ?? 'comum',
    priority: data.priority,
    status: data.status,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    inStock: undefined,
  };
}

/**
 * Verifica estoque e retorna alertas para itens que acabaram de entrar
 * Usado após transações de entrada (compra)
 */
export async function checkAndNotifyWishlist(
  roomId: UUID,
  catalogItemIds: UUID[]
): Promise<WishlistAlert[]> {
  if (catalogItemIds.length === 0) return [];

  const { data: wishlistItems, error } = await supabase
    .from('wishlists')
    .select(`
      *,
      catalog_items!inner (
        sku,
        team_code,
        sticker_number,
        player_name,
        category,
        cup_year
      )
    `)
    .eq('room_id', roomId)
    .eq('status', 'pending')
    .in('catalog_item_id', catalogItemIds);

  if (error) {
    console.error('[wishlistService] Erro ao buscar wishlist:', error.message);
    return [];
  }

  // Buscar estoque atual para cada item
  const inventory = await getInventoryByRoomAndItems(roomId, catalogItemIds);
  const inventoryMap = new Map(inventory.map(i => [i.catalog_item_id, i]));

  const alerts: WishlistAlert[] = [];

  for (const wish of wishlistItems ?? []) {
    const inv = inventoryMap.get(wish.catalog_item_id);
    const qtyAvailable = inv?.qty_for_sale ?? 0;

    if (qtyAvailable > 0) {
      const cat = wish.catalog_items as unknown as CatalogItemRow;
      alerts.push({
        wishlistId: wish.id,
        clientName: wish.client_name,
        clientPhone: wish.client_phone,
        catalogItemId: wish.catalog_item_id,
        sku: cat.sku,
        teamCode: cat.team_code,
        stickerNumber: cat.sticker_number,
        playerName: cat.player_name,
        category: cat.category,
        cupYear: cat.cup_year,
        quantityAvailable: qtyAvailable,
      });

      // Atualizar status para 'notified' para evitar alertas duplicados
      await supabase
        .from('wishlists')
        .update({ status: 'notified' })
        .eq('id', wish.id);
    }
  }

  return alerts;
}

// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

async function getCatalogItemById(id: UUID): Promise<CatalogItemRow | null> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('[wishlistService] Erro ao buscar item do catálogo:', error.message);
    return null;
  }

  return data;
}

async function getInventoryByRoomAndItems(
  roomId: UUID,
  catalogItemIds: UUID[]
): Promise<InventoryRow[]> {
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .eq('room_id', roomId)
    .in('catalog_item_id', catalogItemIds);

  if (error) {
    console.error('[wishlistService] Erro ao buscar estoque:', error.message);
    return [];
  }

  return data ?? [];
}