// ============================================================
// TIPOS TYPESCRIPT ESPLHANDO O ESQUEMA DO BANCO DE DADOS (PostgreSQL/Supabase)
// Gerado a partir de supabase/migrations/001_initial_schema.sql
// Mantenha sincronizado com as migrações!
// ============================================================

// Tipos base do PostgreSQL/Supabase
export type UUID = string & { readonly __brand: unique symbol };
export type Timestamptz = string & { readonly __brand: unique symbol };

// Helper para criar UUIDs type-safe
export const asUUID = (value: string): UUID => value as UUID;

// ============================================================
// ENUMS / CONSTANTES (espelham CHECK constraints do banco)
// ============================================================

export const StickerCategory = {
  COMUM: 'comum',
  BRILHANTE: 'brilhante',
  ATUALIZACAO: 'atualizacao',
  EXTRA_BASE: 'extra_base',
  EXTRA_BRONZE: 'extra_bronze',
  EXTRA_PRATA: 'extra_prata',
  EXTRA_OURO: 'extra_ouro',
} as const;

export type StickerCategory = (typeof StickerCategory)[keyof typeof StickerCategory];

export const RoomMemberRole = {
  ADMIN: 'admin',
  OPERATOR: 'operator',
} as const;

export type RoomMemberRole = (typeof RoomMemberRole)[keyof typeof RoomMemberRole];

export const TransactionType = {
  IN: 'in',
  OUT: 'out',
} as const;

export type TransactionType = (typeof TransactionType)[keyof typeof TransactionType];

export type MovementType = 'entrada' | 'saida' | 'troca' | 'venda' | 'presente';

export const EntryMode = {
  LOTE: 'lote',
  AVULSA: 'avulsa',
} as const;

export type EntryMode = (typeof EntryMode)[keyof typeof EntryMode];

export const StorageType = {
  PASTA: 'pasta',
  CAIXA: 'caixa',
} as const;

export type StorageType = (typeof StorageType)[keyof typeof StorageType];

export const WishlistStatus = {
  PENDING: 'pending',
  NOTIFIED: 'notified',
  FULFILLED: 'fulfilled',
} as const;

export type WishlistStatus = (typeof WishlistStatus)[keyof typeof WishlistStatus];

export const CupYear = {
  Y2010: 2010,
  Y2014: 2014,
  Y2018: 2018,
  Y2022: 2022,
  Y2026: 2026,
} as const;

export type CupYear = (typeof CupYear)[keyof typeof CupYear];

export const VALID_CUP_YEARS: CupYear[] = [2010, 2014, 2018, 2022, 2026];

// ============================================================
// TABELAS PRINCIPAIS (espelham CREATE TABLE)
// ============================================================

// rooms
export interface RoomRow {
  id: UUID;
  name: string;
  invite_code: string;
  selected_cups: CupYear[];
  storage_types: StorageType[];
  onboarding_completed: boolean;
  created_at: Timestamptz;
  updated_at: Timestamptz;
}

// room_members
export interface RoomMemberRow {
  id: UUID;
  room_id: UUID;
  user_id: UUID;
  role: RoomMemberRole;
  created_at: Timestamptz;
}

// catalog_items
export interface CatalogItemRow {
  id: UUID;
  cup_year: CupYear;
  sku: string;
  team_code: string;
  sticker_number: string;
  player_name: string | null;
  category: StickerCategory;
  created_at: Timestamptz;
}

// inventory
export interface InventoryRow {
  id: UUID;
  room_id: UUID;
  catalog_item_id: UUID;
  qty_for_sale: number;
  qty_personal_album: number;
  avg_unit_cost: number;
  storage_type: StorageType;
  storage_location: string | null;
  updated_at: Timestamptz;
}

// transactions
export interface TransactionRow {
  id: UUID;
  room_id: UUID;
  created_by: UUID | null;
  type: TransactionType;
  entry_mode: EntryMode;
  total_amount: number;
  notes: string | null;
  created_at: Timestamptz;
}

// transaction_items
export interface TransactionItemRow {
  id: UUID;
  transaction_id: UUID;
  catalog_item_id: UUID;
  quantity: number;
  unit_price: number;
  unit_cost_snapshot: number;
  created_at: Timestamptz;
}

// wishlists
export interface WishlistRow {
  id: UUID;
  room_id: UUID;
  client_name: string;
  client_phone: string | null;
  catalog_item_id: UUID;
  status: WishlistStatus;
  created_at: Timestamptz;
}

// ============================================================
// VIEWS (espelham CREATE VIEW)
// ============================================================

// v_inventory_summary
export interface VInventorySummaryRow {
  room_id: UUID;
  catalog_item_id: UUID;
  cup_year: CupYear;
  sku: string;
  team_code: string;
  sticker_number: string;
  player_name: string | null;
  category: StickerCategory;
  total_qty_for_sale: number;
  total_qty_personal_album: number;
  avg_unit_cost: number | null;
  storage_types: string | null;
  storage_locations: string | null;
  last_updated: Timestamptz | null;
}

// v_transaction_summary
export interface VTransactionSummaryRow {
  transaction_id: UUID;
  room_id: UUID;
  created_by: UUID | null;
  type: TransactionType;
  entry_mode: EntryMode;
  total_amount: number;
  notes: string | null;
  created_at: Timestamptz;
  created_by_email: string | null;
  items_count: number;
  total_quantity: number | null;
  calculated_total: number | null;
  total_cost_snapshot: number | null;
  gross_profit: number | null;
}

// ============================================================
// FUNÇÕES RPC - INPUTS E OUTPUTS (espelham CREATE FUNCTION)
// ============================================================

// get_top_movers
export interface GetTopMoversInput {
  p_room_id: UUID;
  p_cup_year?: CupYear | null;
  p_limit?: number;
}

export interface GetTopMoversOutput {
  ranking_type: 'entries' | 'exits';
  catalog_item_id: UUID;
  sku: string;
  team_code: string;
  sticker_number: string;
  player_name: string | null;
  category: StickerCategory;
  total_quantity: number;
}

// get_inventory_value
export interface GetInventoryValueInput {
  p_room_id: UUID;
}

export interface GetInventoryValueOutput {
  total_qty_for_sale: number;
  total_qty_personal_album: number;
  total_cost_value: number;
  total_items: number;
}

// get_financial_summary
export interface GetFinancialSummaryInput {
  p_room_id: UUID;
  p_start_date?: Timestamptz | null;
  p_end_date?: Timestamptz | null;
}

export interface GetFinancialSummaryOutput {
  total_revenue: number;
  total_cost: number;
  gross_profit: number;
  total_transactions: number;
  total_items_sold: number;
}

// ============================================================
// TIPOS PARA INSERÇÃO (sem campos gerados automaticamente)
// ============================================================

export interface RoomInsert {
  name: string;
  invite_code?: string;
  selected_cups?: CupYear[];
  storage_types?: StorageType[];
  onboarding_completed?: boolean;
}

export interface RoomMemberInsert {
  room_id: UUID;
  user_id: UUID;
  role?: RoomMemberRole;
}

export interface CatalogItemInsert {
  cup_year: CupYear;
  sku: string;
  team_code: string;
  sticker_number: string;
  player_name?: string | null;
  category: StickerCategory;
}

export interface InventoryInsert {
  room_id: UUID;
  catalog_item_id: UUID;
  qty_for_sale?: number;
  qty_personal_album?: number;
  avg_unit_cost?: number;
  storage_type: StorageType;
  storage_location?: string | null;
}

export interface TransactionInsert {
  room_id: UUID;
  created_by?: UUID | null;
  type: TransactionType;
  entry_mode: EntryMode;
  total_amount?: number;
  notes?: string | null;
}

export interface TransactionItemInsert {
  transaction_id: UUID;
  catalog_item_id: UUID;
  quantity: number;
  unit_price?: number;
  unit_cost_snapshot?: number;
}

export interface WishlistInsert {
  room_id: UUID;
  client_name: string;
  client_phone?: string | null;
  catalog_item_id: UUID;
  status?: WishlistStatus;
}

// ============================================================
// TIPOS PARA ATUALIZAÇÃO (Partial dos inserts)
// ============================================================

export type RoomUpdate = Partial<RoomInsert>;
export type RoomMemberUpdate = Partial<RoomMemberInsert>;
export type CatalogItemUpdate = Partial<CatalogItemInsert>;
export type InventoryUpdate = Partial<InventoryInsert>;
export type TransactionUpdate = Partial<TransactionInsert>;
export type TransactionItemUpdate = Partial<TransactionItemInsert>;
export type WishlistUpdate = Partial<WishlistInsert>;

// ============================================================
// TIPOS COMPOSTOS / DTOs PARA A APLICAÇÃO
// ============================================================

// Item de estoque com detalhes do catálogo (join inventory + catalog_items)
export interface InventoryItemWithCatalog extends InventoryRow {
  catalog_item: CatalogItemRow;
}

// Transação com itens e detalhes do catálogo
export interface TransactionWithItems extends TransactionRow {
  items: (TransactionItemRow & { catalog_item: CatalogItemRow })[];
  created_by_email?: string | null;
}

// Wishlist com detalhes do catálogo
export interface WishlistWithCatalog extends WishlistRow {
  catalog_item: CatalogItemRow;
}

// Resumo de uma sala para dashboard
export interface RoomDashboardSummary {
  room: RoomRow;
  member_count: number;
  inventory_summary: GetInventoryValueOutput;
  financial_summary: GetFinancialSummaryOutput;
  top_movers: GetTopMoversOutput[];
}

// Membro da sala com dados do usuário (auth.users)
export interface RoomMemberWithUser extends RoomMemberRow {
  user_email: string | null;
  user_display_name: string | null;
  user_avatar_url: string | null;
}

// ============================================================
// TIPOS ADICIONAIS (não mapeados diretamente a tabelas)
// ============================================================

export interface RoomInviteCodeRow {
  id: UUID;
  room_id: UUID;
  code: string;
  created_by: UUID;
  expires_at: Timestamptz | null;
  max_uses: number | null;
  current_uses: number;
  created_at: Timestamptz;
}

export interface OnboardingPreferences {
  preferred_cups?: CupYear[];
  preferred_teams?: string[];
  preferred_categories?: StickerCategory[];
  notifications_enabled?: boolean;
  theme?: 'light' | 'system';
  [key: string]: unknown;
}

// ============================================================
// TIPOS PARA FORMULÁRIOS E UI
// ============================================================

export interface CreateRoomFormData {
  name: string;
  selected_cups: CupYear[];
  storage_types: StorageType[];
}

export interface InviteMemberFormData {
  email: string;
  role: RoomMemberRole;
}

export interface AddInventoryFormData {
  catalog_item_id: UUID;
  qty_for_sale: number;
  qty_personal_album: number;
  avg_unit_cost: number;
  storage_type: StorageType;
  storage_location: string;
}

export interface CreateTransactionFormData {
  type: TransactionType;
  entry_mode: EntryMode;
  notes: string;
  items: CreateTransactionItemFormData[];
}

export interface CreateTransactionItemFormData {
  catalog_item_id: UUID;
  quantity: number;
  unit_price: number;
  unit_cost_snapshot: number;
}

export interface AddWishlistFormData {
  client_name: string;
  client_phone: string;
  catalog_item_id: UUID;
}

// ============================================================
// TIPOS DE RESPOSTA DA API / SUPABASE
// ============================================================

export interface SupabaseError {
  message: string;
  details: string | null;
  hint: string | null;
  code: string;
}

export interface SupabaseResponse<T> {
  data: T | null;
  error: SupabaseError | null;
}

// ============================================================
// MAPEAMENTO DE TABELAS PARA TIPOS ROW
// ============================================================

export type TableRowMap = {
  rooms: RoomRow;
  room_members: RoomMemberRow;
  catalog_items: CatalogItemRow;
  inventory: InventoryRow;
  transactions: TransactionRow;
  transaction_items: TransactionItemRow;
  wishlists: WishlistRow;
};

export type TableInsertMap = {
  rooms: RoomInsert;
  room_members: RoomMemberInsert;
  catalog_items: CatalogItemInsert;
  inventory: InventoryInsert;
  transactions: TransactionInsert;
  transaction_items: TransactionItemInsert;
  wishlists: WishlistInsert;
};

export type TableUpdateMap = {
  rooms: RoomUpdate;
  room_members: RoomMemberUpdate;
  catalog_items: CatalogItemUpdate;
  inventory: InventoryUpdate;
  transactions: TransactionUpdate;
  transaction_items: TransactionItemUpdate;
  wishlists: WishlistUpdate;
};

// ============================================================
// VALIDAÇÕES DE TIPO (para uso em runtime se necessário)
// ============================================================

export const isValidCupYear = (year: number): year is CupYear =>
  VALID_CUP_YEARS.includes(year as CupYear);

export const isValidStickerCategory = (cat: string): cat is StickerCategory =>
  Object.values(StickerCategory).includes(cat as StickerCategory);

export const isValidStorageType = (st: string): st is StorageType =>
  Object.values(StorageType).includes(st as StorageType);

export const isValidWishlistStatus = (status: string): status is WishlistStatus =>
  Object.values(WishlistStatus).includes(status as WishlistStatus);

// ============================================================
// EXPORTAÇÃO PADRÃO PARA CONVENIÊNCIA
// ============================================================

export default {
  StickerCategory,
  RoomMemberRole,
  TransactionType,
  EntryMode,
  StorageType,
  WishlistStatus,
  CupYear,
  VALID_CUP_YEARS,
  isValidCupYear,
  isValidStickerCategory,
  isValidStorageType,
  isValidWishlistStatus,
};