// Tipagens globais do projeto ERP Micro-SaaS de Figurinhas

export type UserRole = 'admin' | 'operator';

export type CupYear = 2010 | 2014 | 2018 | 2022 | 2026;

export type StickerCategory =
  | 'Comum'
  | 'Brilhante'
  | 'Atualização'
  | 'Extras_Base'
  | 'Extras_Bronze'
  | 'Extras_Prata'
  | 'Extras_Ouro';

export type StickerRarity = 'Comum' | 'Brilhante' | 'Atualização' | 'Extras';

export type MovementType =
  | 'entrada'
  | 'saida'
  | 'troca'
  | 'venda'
  | 'presente'
  | 'transferencia';

export type TransactionType = 'receita' | 'despesa' | 'troca' | 'ajuste';

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  room_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Profile extends User {
  room?: Room | null;
}

export interface Sticker {
  id: string;
  cup_year: CupYear;
  team_code: string;
  number: number;
  category: StickerCategory;
  rarity: StickerRarity;
  image_url: string | null;
  created_at: string;
}

export interface StickerCatalogItem {
  cup_year: CupYear;
  team_code: string;
  number: number;
  category: StickerCategory;
  rarity: StickerRarity;
  name: string;
  image_url?: string;
}

export interface UserAlbum {
  id: string;
  user_id: string;
  cup_year: CupYear;
  team_code: string;
  progress: Record<string, boolean>; // key: "team_code_number_category", value: owned
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoomStock {
  id: string;
  room_id: string;
  sticker_id: string;
  quantity: number;
  condition: 'nova' | 'usada' | 'danificada';
  location: string | null;
  updated_at: string;
  sticker?: Sticker;
}

export interface Movement {
  id: string;
  room_id: string;
  sticker_id: string;
  type: MovementType;
  quantity: number;
  user_id: string;
  related_user_id: string | null;
  price_cents: number | null;
  notes: string | null;
  created_at: string;
  sticker?: Sticker;
  user?: User;
  related_user?: User;
}

export interface Transaction {
  id: string;
  room_id: string;
  movement_id: string | null;
  type: TransactionType;
  amount_cents: number;
  description: string;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  sticker_id: string;
  priority: number; // 1 = alta, 2 = média, 3 = baixa
  created_at: string;
  sticker?: Sticker;
}

export interface AuthState {
  user: User | null;
  session: unknown | null;
  loading: boolean;
  error: string | null;
}

export interface OnboardingData {
  room_name: string;
  create_new_room: boolean;
  existing_room_code?: string;
  role: UserRole;
}

// Constantes para validação
export const CUP_YEARS: CupYear[] = [2010, 2014, 2018, 2022, 2026];

export const TEAM_CODES: Record<CupYear, string[]> = {
  2010: ['BRA', 'ARG', 'ESP', 'GER', 'NED', 'URU', 'PAR', 'GHA', 'JPN', 'KOR', 'USA', 'ENG', 'FRA', 'ITA', 'POR', 'MEX', 'CHI', 'CIV', 'CMR', 'NGA', 'ALG', 'SVK', 'SVN', 'SRB', 'DEN', 'GRE', 'HON', 'NZL', 'PRK', 'AUS', 'KOR'],
  2014: ['BRA', 'ARG', 'GER', 'NED', 'COL', 'BEL', 'FRA', 'CRC', 'CHI', 'MEX', 'URU', 'GRE', 'NGA', 'SUI', 'USA', 'ALG', 'ECU', 'HON', 'IRN', 'BIH', 'CMR', 'AUS', 'ESP', 'ENG', 'ITA', 'POR', 'CRO', 'RUS', 'KOR', 'JPN', 'GHA', 'CIV'],
  2018: ['FRA', 'CRO', 'BEL', 'ENG', 'URU', 'BRA', 'SWE', 'RUS', 'COL', 'SUI', 'JPN', 'MEX', 'DEN', 'ESP', 'POR', 'ARG', 'GER', 'POL', 'SEN', 'COL', 'KOR', 'IRN', 'PER', 'NGA', 'AUS', 'CMR', 'EGY', 'MAR', 'TUN', 'CRI', 'PAN', 'KSA'],
  2022: ['ARG', 'FRA', 'CRO', 'MAR', 'NED', 'ENG', 'BRA', 'POR', 'JPN', 'SEN', 'USA', 'POL', 'AUS', 'KOR', 'ESP', 'SUI', 'GER', 'ECU', 'QAT', 'IRN', 'MEX', 'KSA', 'GHA', 'CAM', 'URU', 'BEL', 'CRC', 'CAN', 'WAL', 'DEN', 'TUN', 'SRB'],
  2026: ['FWC'], // Placeholder - seleções a serem definidas
};

export const STICKER_CATEGORIES: StickerCategory[] = [
  'Comum',
  'Brilhante',
  'Atualização',
  'Extras_Base',
  'Extras_Bronze',
  'Extras_Prata',
  'Extras_Ouro',
];

export const STICKER_RARITY_ORDER: Record<StickerRarity, number> = {
  Comum: 1,
  Brilhante: 2,
  Atualização: 3,
  Extras: 4,
};

export const MOVEMENT_TYPES: MovementType[] = [
  'entrada',
  'saida',
  'troca',
  'venda',
  'presente',
  'transferencia',
];

export const TRANSACTION_TYPES: TransactionType[] = [
  'receita',
  'despesa',
  'troca',
  'ajuste',
];