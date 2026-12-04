// ============================================================
// SERVIÇO DE MOVIMENTAÇÃO INTELIGENTE (Entradas/Saídas)
// ============================================================

import { supabase } from './supabaseClient';
import type {
  TransactionInsert,
  TransactionRow,
  TransactionItemInsert,
  TransactionItemRow,
  InventoryRow,
  InventoryInsert,
  CatalogItemRow,
  StickerCategory,
  TransactionType,
  GetFinancialSummaryOutput,
  InventoryItemWithCatalog,
  UUID,
} from '@/types/database';

export interface RegisterPurchaseInput {
  roomId: UUID;
  createdBy?: UUID;
  userId?: UUID;
  entryMode?: 'lote' | 'avulsa';
  totalAmount?: number; // Obrigatório para modo 'lote'
  notes?: string;
  supplierName?: string;
  items: RegisterPurchaseItemInput[];
}

export interface RegisterPurchaseItemInput {
  catalogItemId?: UUID;
  stickerId?: UUID;
  quantity: number;
  unitPrice?: number; // Obrigatório para modo 'avulsa'
  unitCost?: number; // Custo unitário conhecido (opcional, senão calcula)
  location?: string;
  condition?: string;
}

export interface RegisterSaleInput {
  roomId: UUID;
  createdBy?: UUID;
  userId?: UUID;
  entryMode?: 'lote' | 'avulsa';
  notes?: string;
  items: RegisterSaleItemInput[];
  clientName?: string;
  type?: 'sale' | 'trade' | 'gift' | 'personal_use';
}

export interface RegisterSaleItemInput {
  catalogItemId?: UUID;
  stickerId?: UUID;
  quantity: number;
  unitPrice: number; // Preço de venda
  location?: string;
}

export interface PurchaseResult {
  transaction: TransactionRow;
  items: (TransactionItemRow & { catalog_item: CatalogItemRow })[];
  wishlistAlerts: WishlistAlert[];
  inventoryUpdated: InventoryUpdateResult[];
}

export interface SaleResult {
  transaction: TransactionRow;
  items: (TransactionItemRow & { catalog_item: CatalogItemRow })[];
  profit: number;
  inventoryUpdated: InventoryUpdateResult[];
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
}

export interface InventoryUpdateResult {
  catalogItemId: UUID;
  previousQtyForSale: number;
  newQtyForSale: number;
  previousQtyPersonalAlbum: number;
  newQtyPersonalAlbum: number;
  previousAvgUnitCost: number;
  newAvgUnitCost: number;
  storageType: string;
  storageLocation: string | null;
}

// ============================================================
// REGISTRAR COMPRA / ENTRADA
// ============================================================

/**
 * Registra uma compra (entrada) de figurinhas
 * Modo Lote: divide total_amount pela quantidade total
 * Modo Avulsa: usa unitPrice de cada item
 * Atualiza custo médio ponderado no inventory
 * Dispara alertas de wishlist
 */
export async function registerPurchase(input: RegisterPurchaseInput): Promise<PurchaseResult> {
  const { roomId, totalAmount, notes } = input;
  const createdBy = input.createdBy ?? input.userId;
  const entryMode = input.entryMode ?? 'avulsa';
  const items = input.items.map(item => ({
    ...item,
    catalogItemId: (item.catalogItemId ?? item.stickerId)!,
    unitPrice: item.unitPrice ?? item.unitCost,
  }));

  // Validações
  if (items.length === 0) {
    throw new Error('Nenhum item informado para a compra.');
  }

  if (entryMode === 'lote') {
    if (totalAmount === undefined || totalAmount <= 0) {
      throw new Error('Modo Lote requer total_amount maior que zero.');
    }
  } else {
    // Modo avulsa: cada item deve ter unitPrice
    for (const item of items) {
      if (item.unitPrice === undefined || item.unitPrice < 0) {
        throw new Error(`Item ${item.catalogItemId}: unitPrice é obrigatório no modo Avulsa.`);
      }
    }
  }

  // Verificar se todos os catalog_items existem
  const catalogIds = items.map(i => i.catalogItemId);
  const catalogItems = await getCatalogItemsByIds(catalogIds);
  const catalogMap = new Map(catalogItems.map(c => [c.id, c]));

  for (const item of items) {
    if (!catalogMap.has(item.catalogItemId)) {
      throw new Error(`Figurinha não encontrada no catálogo: ${item.catalogItemId}`);
    }
  }

  // Calcular custo unitário por item
  const itemsWithCost = calculateUnitCosts(items, totalAmount, entryMode);

  // Iniciar transação no banco
  const transactionInsert: TransactionInsert = {
    room_id: roomId,
    created_by: createdBy,
    type: 'in',
    entry_mode: entryMode,
    total_amount: totalAmount ?? itemsWithCost.reduce((sum, i) => sum + i.quantity * i.unitCost, 0),
    notes: notes ?? null,
  };

  const { data: transaction, error: txError } = await supabase
    .from('transactions')
    .insert(transactionInsert)
    .select()
    .single();

  if (txError || !transaction) {
    throw new Error(`Erro ao criar transação: ${txError?.message ?? 'Desconhecido'}`);
  }

  // Inserir itens da transação
  const transactionItemsInsert: TransactionItemInsert[] = itemsWithCost.map(item => ({
    transaction_id: transaction.id,
    catalog_item_id: item.catalogItemId,
    quantity: item.quantity,
    unit_price: item.unitPrice ?? 0,
    unit_cost_snapshot: item.unitCost,
  }));

  const { data: txItems, error: itemsError } = await supabase
    .from('transaction_items')
    .insert(transactionItemsInsert)
    .select();

  if (itemsError) {
    // Rollback: deletar transação criada
    await supabase.from('transactions').delete().eq('id', transaction.id);
    throw new Error(`Erro ao criar itens da transação: ${itemsError.message}`);
  }

  // Atualizar estoque (inventory) - Custo Médio Ponderado
  const inventoryUpdates = await updateInventoryOnEntry(roomId, itemsWithCost);

  // Verificar wishlist alerts
  const wishlistAlerts = await checkAndNotifyWishlist(roomId, itemsWithCost.map(i => i.catalogItemId));

  // Preparar resposta com detalhes do catálogo
  const itemsWithCatalog = (txItems ?? []).map(ti => ({
    ...ti,
    catalog_item: catalogMap.get(ti.catalog_item_id)!,
  }));

  return {
    transaction,
    items: itemsWithCatalog,
    wishlistAlerts,
    inventoryUpdated: inventoryUpdates,
  };
}

// ============================================================
// REGISTRAR VENDA / SAÍDA
// ============================================================

/**
 * Registra uma venda (saída) de figurinhas
 * Dá baixa no qty_for_sale
 * Grava unit_cost_snapshot do momento
 * Calcula lucro líquido
 */
export async function registerSale(input: RegisterSaleInput): Promise<SaleResult> {
  const { roomId, notes } = input;
  const createdBy = input.createdBy ?? input.userId;
  const entryMode = input.entryMode ?? 'avulsa';
  const items = input.items.map(item => ({
    ...item,
    catalogItemId: (item.catalogItemId ?? item.stickerId)!,
  }));

  if (items.length === 0) {
    throw new Error('Nenhum item informado para a venda.');
  }

  // Verificar estoque disponível
  const catalogIds = items.map(i => i.catalogItemId);
  const inventory = await getInventoryByRoomAndItems(roomId, catalogIds);
  const inventoryMap = new Map(inventory.map(i => [i.catalog_item_id, i]));

  for (const item of items) {
    const inv = inventoryMap.get(item.catalogItemId);
    if (!inv || inv.qty_for_sale < item.quantity) {
      const available = inv?.qty_for_sale ?? 0;
      throw new Error(
        `Estoque insuficiente para ${item.catalogItemId}. Disponível: ${available}, Solicitado: ${item.quantity}`
      );
    }
  }

  // Buscar catálogo para snapshot de custo
  const catalogItems = await getCatalogItemsByIds(catalogIds);
  const catalogMap = new Map(catalogItems.map(c => [c.id, c]));

  // Criar transação
  const totalAmount = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  const transactionInsert: TransactionInsert = {
    room_id: roomId,
    created_by: createdBy,
    type: 'out',
    entry_mode: entryMode,
    total_amount: totalAmount,
    notes: notes ?? null,
  };

  const { data: transaction, error: txError } = await supabase
    .from('transactions')
    .insert(transactionInsert)
    .select()
    .single();

  if (txError || !transaction) {
    throw new Error(`Erro ao criar transação de venda: ${txError?.message ?? 'Desconhecido'}`);
  }

  // Inserir itens com snapshot de custo
  const transactionItemsInsert: TransactionItemInsert[] = items.map(item => {
    const inv = inventoryMap.get(item.catalogItemId)!;
    return {
      transaction_id: transaction.id,
      catalog_item_id: item.catalogItemId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      unit_cost_snapshot: inv.avg_unit_cost, // Snapshot do custo médio ATUAL
    };
  });

  const { data: txItems, error: itemsError } = await supabase
    .from('transaction_items')
    .insert(transactionItemsInsert)
    .select();

  if (itemsError) {
    await supabase.from('transactions').delete().eq('id', transaction.id);
    throw new Error(`Erro ao criar itens da venda: ${itemsError.message}`);
  }

  // Atualizar estoque (baixa)
  const inventoryUpdates = await updateInventoryOnExit(roomId, items);

  // Calcular lucro
  let totalProfit = 0;
  for (const item of items) {
    const inv = inventoryMap.get(item.catalogItemId)!;
    const profitPerUnit = item.unitPrice - inv.avg_unit_cost;
    totalProfit += profitPerUnit * item.quantity;
  }

  const itemsWithCatalog = (txItems ?? []).map(ti => ({
    ...ti,
    catalog_item: catalogMap.get(ti.catalog_item_id)!,
  }));

  return {
    transaction,
    items: itemsWithCatalog,
    profit: totalProfit,
    inventoryUpdated: inventoryUpdates,
  };
}

// ============================================================
// AUXILIARES DE CÁLCULO
// ============================================================

interface ItemWithCost {
  catalogItemId: UUID;
  quantity: number;
  unitPrice?: number;
  unitCost: number;
}

function calculateUnitCosts(
  items: RegisterPurchaseItemInput[],
  totalAmount: number | undefined,
  entryMode: 'lote' | 'avulsa'
): ItemWithCost[] {
  if (entryMode === 'lote' && totalAmount !== undefined) {
    // Modo Lote: divide total_amount pela quantidade TOTAL de figurinhas
    const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
    const unitCost = totalQuantity > 0 ? totalAmount / totalQuantity : 0;

    return items.map(item => ({
      catalogItemId: item.catalogItemId!,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      unitCost: item.unitCost ?? unitCost,
    }));
  } else {
    // Modo Avulsa: cada item tem seu preço
    return items.map(item => ({
      catalogItemId: item.catalogItemId!,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      unitCost: item.unitCost ?? item.unitPrice ?? 0,
    }));
  }
}

// ============================================================
// ATUALIZAÇÃO DE ESTOQUE (INVENTORY)
// ============================================================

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
    throw new Error(`Erro ao buscar estoque: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Atualiza inventory na ENTRADA (compra)
 * Algoritmo: Custo Médio Ponderado
 * novo_custo = (qty_antigo * custo_antigo + qty_novo * custo_novo) / (qty_antigo + qty_novo)
 */
async function updateInventoryOnEntry(
  roomId: UUID,
  items: ItemWithCost[]
): Promise<InventoryUpdateResult[]> {
  const results: InventoryUpdateResult[] = [];

  for (const item of items) {
    // Buscar registro existente (pode ter múltiplas linhas por storage_type)
    const { data: existing } = await supabase
      .from('inventory')
      .select('*')
      .eq('room_id', roomId)
      .eq('catalog_item_id', item.catalogItemId)
      .order('updated_at', { ascending: false })
      .limit(1);

    const existingRecord = existing?.[0];

    if (existingRecord) {
      // Atualizar registro existente (primeira linha encontrada)
      const oldQty = existingRecord.qty_for_sale;
      const oldCost = existingRecord.avg_unit_cost;
      let newQty = oldQty + item.quantity;
      const newCost = oldQty > 0
        ? (oldQty * oldCost + item.quantity * item.unitCost) / newQty
        : item.unitCost;

      const { data: updated, error } = await supabase
        .from('inventory')
        .update({
          qty_for_sale: newQty,
          avg_unit_cost: Number(newCost.toFixed(2)),
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingRecord.id)
        .select()
        .single();

      if (error) {
        throw new Error(`Erro ao atualizar estoque: ${error.message}`);
      }

      results.push({
        catalogItemId: item.catalogItemId!,
        previousQtyForSale: oldQty,
        newQtyForSale: newQty,
        previousQtyPersonalAlbum: existingRecord.qty_personal_album,
        newQtyPersonalAlbum: existingRecord.qty_personal_album,
        previousAvgUnitCost: oldCost,
        newAvgUnitCost: Number(newCost.toFixed(2)),
        storageType: updated.storage_type,
        storageLocation: updated.storage_location,
      });
    } else {
      // Criar novo registro de estoque
      const insertData: InventoryInsert = {
        room_id: roomId,
        catalog_item_id: item.catalogItemId,
        qty_for_sale: item.quantity,
        qty_personal_album: 0,
        avg_unit_cost: Number(item.unitCost.toFixed(2)),
        storage_type: 'pasta', // Default, pode ser configurável depois
        storage_location: null,
      };

      const { data: created, error } = await supabase
        .from('inventory')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        throw new Error(`Erro ao criar estoque: ${error.message}`);
      }

      results.push({
        catalogItemId: item.catalogItemId!,
        previousQtyForSale: 0,
        newQtyForSale: item.quantity,
        previousQtyPersonalAlbum: 0,
        newQtyPersonalAlbum: 0,
        previousAvgUnitCost: 0,
        newAvgUnitCost: Number(item.unitCost.toFixed(2)),
        storageType: created.storage_type,
        storageLocation: created.storage_location,
      });
    }
  }

  return results;
}

/**
 * Atualiza inventory na SAÍDA (venda)
 * Apenas reduz qty_for_sale, mantém avg_unit_cost
 */
async function updateInventoryOnExit(
  roomId: UUID,
  items: RegisterSaleItemInput[]
): Promise<InventoryUpdateResult[]> {
  const results: InventoryUpdateResult[] = [];

  for (const item of items) {
    const { data: existing } = await supabase
      .from('inventory')
      .select('*')
      .eq('room_id', roomId)
      .eq('catalog_item_id', item.catalogItemId)
      .order('updated_at', { ascending: false })
      .limit(1);

    const existingRecord = existing?.[0];

    if (!existingRecord) {
      throw new Error(`Estoque não encontrado para ${item.catalogItemId}`);
    }

    let newQty = existingRecord.qty_for_sale - item.quantity;
    if (newQty < 0) newQty = 0; // Safety

    const { data: updated, error } = await supabase
      .from('inventory')
      .update({
        qty_for_sale: newQty,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingRecord.id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao dar baixa no estoque: ${error.message}`);
    }

    results.push({
      catalogItemId: item.catalogItemId!,
      previousQtyForSale: existingRecord.qty_for_sale,
      newQtyForSale: newQty,
      previousQtyPersonalAlbum: existingRecord.qty_personal_album,
      newQtyPersonalAlbum: existingRecord.qty_personal_album,
      previousAvgUnitCost: existingRecord.avg_unit_cost,
      newAvgUnitCost: existingRecord.avg_unit_cost, // Não muda na saída
      storageType: updated.storage_type,
      storageLocation: updated.storage_location,
    });
  }

  return results;
}

// ============================================================
// WISHLIST ALERTS
// ============================================================

/**
 * Verifica wishlist e retorna alertas para itens que acabaram de entrar
 */
async function checkAndNotifyWishlist(
  roomId: UUID,
  catalogItemIds: UUID[]
): Promise<WishlistAlert[]> {
  if (catalogItemIds.length === 0) return [];

  // Buscar wishlist pendentes para estes itens
  const { data: wishlistItems, error } = await supabase
    .from('wishlists')
    .select(`
      *,
      catalog_items!inner (
        sku,
        team_code,
        sticker_number,
        player_name,
        category
      )
    `)
    .eq('room_id', roomId)
    .eq('status', 'pending')
    .in('catalog_item_id', catalogItemIds);

  if (error) {
    console.error('[transactionService] Erro ao buscar wishlist:', error.message);
    return []; // Não falha a transação por causa de wishlist
  }

  // Buscar estoque atual para cada item
  const inventory = await getInventoryByRoomAndItems(roomId, catalogItemIds);
  const inventoryMap = new Map(inventory.map(i => [i.catalog_item_id, i]));

  const alerts: WishlistAlert[] = [];

  for (const wish of wishlistItems ?? []) {
    const inv = inventoryMap.get(wish.catalog_item_id);
    const qtyAvailable = (inv?.qty_for_sale ?? 0);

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
        quantityAvailable: qtyAvailable,
      });

      // Atualizar status para 'notified'
      await supabase
        .from('wishlists')
        .update({ status: 'notified' })
        .eq('id', wish.id);
    }
  }

  return alerts;
}

// ============================================================
// CONSULTAS AUXILIARES
// ============================================================

/**
 * Lista transações de uma sala com paginação
 */
export async function getTransactionsByRoom(
  roomId: UUID,
  options?: {
    type?: TransactionType;
    limit?: number;
    offset?: number;
    startDate?: string;
    endDate?: string;
  }
): Promise<{ transactions: TransactionRow[]; total: number }> {
  let query = supabase
    .from('transactions')
    .select('*', { count: 'exact' })
    .eq('room_id', roomId)
    .order('created_at', { ascending: false });

  if (options?.type) {
    query = query.eq('type', options.type);
  }
  if (options?.startDate) {
    query = query.gte('created_at', options.startDate);
  }
  if (options?.endDate) {
    query = query.lte('created_at', options.endDate);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }
  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit ?? 20) - 1);
  }

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Erro ao buscar transações: ${error.message}`);
  }

  return {
    transactions: data ?? [],
    total: count ?? 0,
  };
}

/**
 * Busca transação com itens detalhados
 */
export async function getTransactionWithItems(transactionId: UUID): Promise<{
  transaction: TransactionRow | null;
  items: (TransactionItemRow & { catalog_item: CatalogItemRow })[];
}> {
  const { data: transaction, error: txError } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', transactionId)
    .single();

  if (txError || !transaction) {
    return { transaction: null, items: [] };
  }

  const { data: items, error: itemsError } = await supabase
    .from('transaction_items')
    .select(`
      *,
      catalog_items!inner (*)
    `)
    .eq('transaction_id', transactionId);

  if (itemsError) {
    throw new Error(`Erro ao buscar itens: ${itemsError.message}`);
  }

  const itemsWithCatalog = (items ?? []).map(item => ({
    ...item,
    catalog_item: item.catalog_items as unknown as CatalogItemRow,
  }));

  return {
    transaction,
    items: itemsWithCatalog,
  };
}

/**
 * Resumo financeiro rápido (usa RPC get_financial_summary)
 */
export async function getFinancialSummary(
  roomId: UUID,
  startDate?: string,
  endDate?: string
): Promise<GetFinancialSummaryOutput> {
  const { data, error } = await supabase.rpc('get_financial_summary', {
    p_room_id: roomId,
    p_start_date: startDate ?? null,
    p_end_date: endDate ?? null,
  });

  if (error) {
    throw new Error(`Erro ao buscar resumo financeiro: ${error.message}`);
  }

  // Ensure the returned data matches GetFinancialSummaryOutput
  return data?.[0] ?? {
    total_revenue: 0,
    total_cost: 0,
    gross_profit: 0,
    total_transactions: 0,
    total_items_sold: 0,
  };
}

// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

export async function getCatalogItemsByIds(ids: UUID[]): Promise<CatalogItemRow[]> {
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('catalog_items')
    .select('*')
    .in('id', ids);

  if (error) {
    throw new Error(`Erro ao buscar catálogo: ${error.message}`);
  }

  return data ?? [];
}

export async function getInventoryByRoom(roomId: UUID): Promise<InventoryItemWithCatalog[]> {
  const { data, error } = await supabase
    .from('inventory')
    .select(`
      id,
      quantity,
      condition,
      location,
      unit_cost,
      created_at,
      updated_at,
      room_id,
      sticker:stickers(id, sku, team_code, sticker_number, player_name, category, cup_year, rarity, image_url)
    `)
    .eq('room_id', roomId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Erro ao buscar estoque: ${error.message}`);
  }

  return data as unknown as InventoryItemWithCatalog[];
}

export async function getRoomStats(roomId: UUID, userId: UUID): Promise<{
  totalStickers: number;
  totalValue: number;
  pendingWishlists: number;
  memberCount: number;
}> {
  const { data, error } = await supabase.rpc('get_room_stats', {
    p_room_id: roomId,
    p_user_id: userId,
  });

  if (error) {
    throw new Error(`Erro ao buscar estatísticas da sala: ${error.message}`);
  }

  return data?.[0] ?? {
    total_stickers: 0,
    total_value: 0,
    pending_wishlists: 0,
    member_count: 0,
  };
}

export function calculateWeightedAverageCost(transactions: { quantity: number; unit_cost: number }[]): number {
  if (transactions.length === 0) return 0;

  const totalCost = transactions.reduce((sum, t) => sum + t.quantity * t.unit_cost, 0);
  const totalQuantity = transactions.reduce((sum, t) => sum + t.quantity, 0);

  return totalCost / totalQuantity;
}