"use client";

import { supabase } from './supabaseClient';

export interface StockItem {
  id: string;
  sku: string;
  teamCode: string;
  stickerNumber: string;
  playerName: string | null;
  category: string;
  cupYear: number;
  qtyForSale: number;
  qtyReserved: number;
  avgUnitCost: number;
  location: string;
  condition: string;
  room_id: string;
  sticker_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateStockData {
  sku: string;
  sticker_id: string;
  room_id: string;
  quantity: number;
  location?: string;
  condition?: string;
  unit_cost?: number;
}

export interface UpdateStockData {
  quantity?: number;
  location?: string;
  condition?: string;
  unit_cost?: number;
}

export interface StockMovement {
  id: string;
  room_id: string;
  stock_id: string;
  type: 'entrada' | 'saida' | 'troca' | 'venda' | 'presente';
  quantity: number;
  unit_cost: number;
  total_cost: number;
  location: string;
  client_name?: string;
  notes?: string;
  created_at: string;
  user_id: string;
}

export const stockService = {
  // Get all stock items for a room
  async getStockByRoom(roomId: string): Promise<StockItem[]> {
    const { data, error } = await supabase
      .from('room_stock')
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

    if (error) throw error;
    return data as unknown as StockItem[];
  },

  // Get a single stock item by ID
  async getStockById(stockId: string): Promise<StockItem> {
    const { data, error } = await supabase
      .from('room_stock')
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
      .eq('id', stockId)
      .single();

    if (error) throw error;
    return data as unknown as StockItem;
  },

  // Create new stock item
  async createStock(data: CreateStockData): Promise<StockItem> {
    const { data: stock, error } = await supabase
      .from('room_stock')
      .insert([{
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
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
      .single();

    if (error) throw error;

    // Record movement for creation
    await this.createMovement({
      room_id: data.room_id,
      stock_id: stock.id,
      type: 'entrada',
      quantity: data.quantity,
      unit_cost: data.unit_cost || 0,
      total_cost: (data.unit_cost || 0) * data.quantity,
      location: data.location || 'Pasta A1',
      user_id: (await supabase.auth.getUser()).data.user?.id || ''
    });

    return stock as unknown as StockItem;
  },

  // Update stock item
  async updateStock(stockId: string, updates: UpdateStockData): Promise<StockItem> {
    const { data, error } = await supabase
      .from('room_stock')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', stockId)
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
      .single();

    if (error) throw error;
    return data as unknown as StockItem;
  },

  // Transfer stock between locations
  async transferStock(stockId: string, newLocation: string, quantity: number): Promise<StockItem> {
    // Get current stock
    const currentStock = await this.getStockById(stockId);

    // Create movement record for transfer
    await this.createMovement({
      room_id: currentStock.room_id,
      stock_id: stockId,
      type: 'troca',
      quantity: quantity,
      unit_cost: currentStock.avgUnitCost,
      total_cost: 0, // Transfer has no cost
      location: newLocation,
      user_id: (await supabase.auth.getUser()).data.user?.id || ''
    });

    // Update stock location
    return await this.updateStock(stockId, {
      location: newLocation,
      quantity: currentStock.qtyForSale - quantity
    });
  },

  // Create stock movement
  async createMovement(data: Omit<StockMovement, 'id' | 'created_at'>): Promise<StockMovement> {
    const { data: movement, error } = await supabase
      .from('movements')
      .insert([{
        ...data,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) throw error;
    return movement as StockMovement;
  },

  // Get movements for a room
  async getMovementsByRoom(roomId: string): Promise<StockMovement[]> {
    const { data, error } = await supabase
      .from('movements')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as StockMovement[];
  },

  // Calculate weighted average cost
  calculateWeightedAverageCost(
    transactions: { quantity: number; unit_cost: number }[]
  ): number {
    if (transactions.length === 0) return 0;

    const totalCost = transactions.reduce((sum, t) => sum + t.quantity * t.unit_cost, 0);
    const totalQuantity = transactions.reduce((sum, t) => sum + t.quantity, 0);

    return totalCost / totalQuantity;
  }
};

export interface LegacyStockItem {
  id: string;
  sku: string;
  team_code: string;
  sticker_number: string;
  player_name: string | null;
  category: string;
  cup_year: number;
  qty_for_sale: number;
  qty_reserved: number;
  avg_unit_cost: number;
  location: string;
  condition: string;
}

export async function listStock(roomId: string): Promise<LegacyStockItem[]> {
  const items = await stockService.getStockByRoom(roomId);
  return items.map(item => ({
    id: item.id,
    sku: item.sku,
    team_code: item.teamCode,
    sticker_number: item.stickerNumber,
    player_name: item.playerName,
    category: item.category,
    cup_year: item.cupYear,
    qty_for_sale: item.qtyForSale,
    qty_reserved: item.qtyReserved,
    avg_unit_cost: item.avgUnitCost,
    location: item.location,
    condition: item.condition,
  }));
}