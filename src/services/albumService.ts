// ============================================================
// SERVIÇO DE ÁLBUNS DO USUÁRIO (User Albums)
// ============================================================

import { supabase } from './supabaseClient';
import type {
  UUID,
  CupYear,
  CatalogItemRow,
} from '@/types/database';

export interface UserAlbumProgress {
  catalog_item_id: UUID;
  owned: boolean;
  quantity: number;
}

export interface UserAlbumWithProgress {
  id: UUID;
  user_id: UUID;
  cup_year: CupYear;
  team_code: string;
  progress: Record<string, boolean>;
  owned_count: number;
  total_count: number;
  completion_percentage: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AlbumTeamSummary {
  team_code: string;
  team_name: string;
  cup_year: CupYear;
  total_stickers: number;
  owned_stickers: number;
  completion_percentage: number;
  is_completed: boolean;
}

export interface AlbumCollectionSummary {
  cup_year: CupYear;
  cup_name: string;
  teams: AlbumTeamSummary[];
  total_stickers: number;
  owned_stickers: number;
  completion_percentage: number;
  completed_teams: number;
}

// Mapeamento de códigos de seleções para nomes (para UI)
export const TEAM_NAMES: Record<string, string> = {
  BRA: 'Brasil',
  ARG: 'Argentina',
  ESP: 'Espanha',
  GER: 'Alemanha',
  NED: 'Holanda',
  URU: 'Uruguai',
  PAR: 'Paraguai',
  GHA: 'Gana',
  JPN: 'Japão',
  KOR: 'Coreia do Sul',
  USA: 'EUA',
  ENG: 'Inglaterra',
  FRA: 'França',
  ITA: 'Itália',
  POR: 'Portugal',
  MEX: 'México',
  CHI: 'Chile',
  CIV: 'Costa do Marfim',
  CMR: 'Camarões',
  NGA: 'Nigéria',
  ALG: 'Argélia',
  SVK: 'Eslováquia',
  SVN: 'Eslovênia',
  SRB: 'Sérvia',
  DEN: 'Dinamarca',
  GRE: 'Grécia',
  HON: 'Honduras',
  NZL: 'Nova Zelândia',
  PRK: 'Coreia do Norte',
  AUS: 'Austrália',
  FWC: 'Copa do Mundo 2026',
  COL: 'Colômbia',
  BEL: 'Bélgica',
  CRC: 'Costa Rica',
  SUI: 'Suíça',
  ECU: 'Equador',
  IRN: 'Irã',
  BIH: 'Bósnia e Herzegovina',
  CRO: 'Croácia',
  RUS: 'Rússia',
  SWE: 'Suécia',
  POL: 'Polônia',
  SEN: 'Senegal',
  PER: 'Peru',
  EGY: 'Egito',
  MAR: 'Marrocos',
  TUN: 'Tunísia',
  CRI: 'Costa Rica',
  PAN: 'Panamá',
  KSA: 'Arábia Saudita',
  QAT: 'Catar',
  CAM: 'Camarões',
  CAN: 'Canadá',
  WAL: 'País de Gales',
};

const CUP_NAMES: Record<CupYear, string> = {
  2010: 'Copa do Mundo 2010 - África do Sul',
  2014: 'Copa do Mundo 2014 - Brasil',
  2018: 'Copa do Mundo 2018 - Rússia',
  2022: 'Copa do Mundo 2022 - Catar',
  2026: 'Copa do Mundo 2026 - EUA/Canadá/México',
};

/**
 * Busca ou cria o álbum do usuário para uma seleção específica
 */
export async function getOrCreateUserAlbum(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string
): Promise<{
  id: UUID;
  user_id: UUID;
  cup_year: CupYear;
  team_code: string;
  progress: Record<string, boolean>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}> {
  const { data, error } = await supabase
    .from('user_albums')
    .upsert({
      user_id: userId,
      cup_year: cupYear,
      team_code: teamCode,
    }, {
      onConflict: 'user_id,cup_year,team_code',
      ignoreDuplicates: false,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao buscar/criar álbum: ${error.message}`);
  }

  return data;
}

/**
 * Busca o álbum do usuário para uma seleção (sem criar se não existir)
 */
export async function getUserAlbum(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string
): Promise<{
  id: UUID;
  user_id: UUID;
  cup_year: CupYear;
  team_code: string;
  progress: Record<string, boolean>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
} | null> {
  const { data, error } = await supabase
    .from('user_albums')
    .select('*')
    .eq('user_id', userId)
    .eq('cup_year', cupYear)
    .eq('team_code', teamCode)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Erro ao buscar álbum: ${error.message}`);
  }

  return data;
}

/**
 * Lista todos os álbuns do usuário (um por seleção)
 */
export async function listUserAlbums(userId: UUID): Promise<UserAlbumWithProgress[]> {
  const { data, error } = await supabase
    .from('user_albums')
    .select('*')
    .eq('user_id', userId)
    .order('cup_year', { ascending: false })
    .order('team_code', { ascending: true });

  if (error) {
    throw new Error(`Erro ao listar álbuns: ${error.message}`);
  }

  return (data ?? []).map(album => ({
    ...album,
    owned_count: Object.values(album.progress).filter(Boolean).length,
    total_count: Object.keys(album.progress).length,
    completion_percentage: album.progress && Object.keys(album.progress).length > 0
      ? Math.round((Object.values(album.progress).filter(Boolean).length / Object.keys(album.progress).length) * 100)
      : 0,
  }));
}

/**
 * Atualiza o progresso de uma figurinha no álbum do usuário
 */
export async function updateAlbumProgress(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string,
  stickerKey: string, // formato: "team_code_number_category" ex: "BRA_10_comum"
  owned: boolean
): Promise<void> {
  // Buscar álbum atual
  const album = await getOrCreateUserAlbum(userId, cupYear, teamCode);

  const newProgress = { ...album.progress, [stickerKey]: owned };
  const ownedCount = Object.values(newProgress).filter(Boolean).length;
  const totalCount = Object.keys(newProgress).length;
  const isComplete = ownedCount === totalCount && totalCount > 0;

  const { error } = await supabase
    .from('user_albums')
    .update({
      progress: newProgress,
      completed_at: isComplete ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', album.id);

  if (error) {
    throw new Error(`Erro ao atualizar progresso: ${error.message}`);
  }
}

/**
 * Atualiza múltiplas figurinhas de uma vez (bulk update)
 */
export async function bulkUpdateAlbumProgress(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string,
  updates: Record<string, boolean>
): Promise<void> {
  const album = await getOrCreateUserAlbum(userId, cupYear, teamCode);

  const newProgress = { ...album.progress, ...updates };
  const ownedCount = Object.values(newProgress).filter(Boolean).length;
  const totalCount = Object.keys(newProgress).length;
  const isComplete = ownedCount === totalCount && totalCount > 0;

  const { error } = await supabase
    .from('user_albums')
    .update({
      progress: newProgress,
      completed_at: isComplete ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', album.id);

  if (error) {
    throw new Error(`Erro ao atualizar progresso em lote: ${error.message}`);
  }
}

/**
 * Busca figurinhas do catálogo para uma seleção específica
 */
export async function getCatalogStickersForTeam(
  cupYear: CupYear,
  teamCode: string
): Promise<CatalogItemRow[]> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('*')
    .eq('cup_year', cupYear)
    .eq('team_code', teamCode)
    .order('category', { ascending: true })
    .order('sticker_number', { ascending: true });

  if (error) {
    throw new Error(`Erro ao buscar figurinhas do catálogo: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Gera resumo do álbum de uma seleção (para exibição no Meus Álbuns)
 */
export async function getAlbumTeamSummary(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string
): Promise<AlbumTeamSummary> {
  // Buscar figurinhas do catálogo para esta seleção
  const catalogStickers = await getCatalogStickersForTeam(cupYear, teamCode);

  // Buscar progresso do usuário
  const album = await getUserAlbum(userId, cupYear, teamCode);
  const progress = album?.progress ?? {};

  // Criar chaves de progresso baseadas no catálogo
  const ownedCount = catalogStickers.filter(sticker => {
    const key = `${sticker.team_code}_${sticker.sticker_number}_${sticker.category}`;
    return progress[key] === true;
  }).length;

  const totalCount = catalogStickers.length;
  const completionPercentage = totalCount > 0 ? Math.round((ownedCount / totalCount) * 100) : 0;

  return {
    team_code: teamCode,
    team_name: TEAM_NAMES[teamCode] ?? teamCode,
    cup_year: cupYear,
    total_stickers: totalCount,
    owned_stickers: ownedCount,
    completion_percentage: completionPercentage,
    is_completed: completionPercentage === 100 && totalCount > 0,
  };
}

/**
 * Gera resumo completo da coleção do usuário por Copa
 */
export async function getAlbumCollectionSummary(
  userId: UUID,
  cupYear: CupYear
): Promise<AlbumCollectionSummary> {
  // Buscar times da copa (do catálogo)
  const { data: catalogTeams, error } = await supabase
    .from('catalog_items')
    .select('team_code')
    .eq('cup_year', cupYear);

  if (error) {
    throw new Error(`Erro ao buscar times da copa: ${error.message}`);
  }

  const uniqueTeams = [...new Set((catalogTeams ?? []).map(t => t.team_code))];

  // Buscar resumo de cada time
  const teams = await Promise.all(
    uniqueTeams.map(team => getAlbumTeamSummary(userId, cupYear, team))
  );

  const totalStickers = teams.reduce((sum, t) => sum + t.total_stickers, 0);
  const ownedStickers = teams.reduce((sum, t) => sum + t.owned_stickers, 0);
  const completionPercentage = totalStickers > 0 ? Math.round((ownedStickers / totalStickers) * 100) : 0;
  const completedTeams = teams.filter(t => t.is_completed).length;

  return {
    cup_year: cupYear,
    cup_name: CUP_NAMES[cupYear],
    teams,
    total_stickers: totalStickers,
    owned_stickers: ownedStickers,
    completion_percentage: completionPercentage,
    completed_teams: completedTeams,
  };
}

/**
 * Busca resumo de todas as copas do usuário
 */
export async function getAllAlbumsSummary(userId: UUID): Promise<AlbumCollectionSummary[]> {
  const cupYears: CupYear[] = [2010, 2014, 2018, 2022, 2026];

  const summaries = await Promise.all(
    cupYears.map(cupYear => getAlbumCollectionSummary(userId, cupYear))
  );

  return summaries.filter(s => s.total_stickers > 0);
}

/**
 * Marca álbum como completo (todas figurinhas adquiridas)
 */
export async function markAlbumComplete(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string
): Promise<void> {
  const album = await getUserAlbum(userId, cupYear, teamCode);

  if (!album) {
    throw new Error('Álbum não encontrado.');
  }

  const catalogStickers = await getCatalogStickersForTeam(cupYear, teamCode);
  const newProgress: Record<string, boolean> = {};

  for (const sticker of catalogStickers) {
    const key = `${sticker.team_code}_${sticker.sticker_number}_${sticker.category}`;
    newProgress[key] = true;
  }

  const { error } = await supabase
    .from('user_albums')
    .update({
      progress: newProgress,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', album.id);

  if (error) {
    throw new Error(`Erro ao marcar álbum como completo: ${error.message}`);
  }
}

/**
 * Reseta progresso do álbum (remove todas figurinhas)
 */
export async function resetAlbumProgress(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string
): Promise<void> {
  const album = await getUserAlbum(userId, cupYear, teamCode);

  if (!album) {
    return; // Já não existe
  }

  const { error } = await supabase
    .from('user_albums')
    .update({
      progress: {},
      completed_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', album.id);

  if (error) {
    throw new Error(`Erro ao resetar álbum: ${error.message}`);
  }
}

/**
 * Deleta álbum do usuário
 */
export async function deleteUserAlbum(
  userId: UUID,
  cupYear: CupYear,
  teamCode: string
): Promise<void> {
  const { error } = await supabase
    .from('user_albums')
    .delete()
    .eq('user_id', userId)
    .eq('cup_year', cupYear)
    .eq('team_code', teamCode);

  if (error) {
    throw new Error(`Erro ao deletar álbum: ${error.message}`);
  }
}

/**
 * Gera chave única para figurinha no progresso
 * Formato: "TEAM_NUMBER_CATEGORY" (ex: "BRA_10_comum")
 */
export function generateStickerProgressKey(
  teamCode: string,
  stickerNumber: string,
  category: string
): string {
  return `${teamCode}_${stickerNumber}_${category}`.toLowerCase();
}

/**
 * Parseia chave de progresso de volta para componentes
 */
export function parseStickerProgressKey(key: string): {
  teamCode: string;
  stickerNumber: string;
  category: string;
} | null {
  const parts = key.split('_');
  if (parts.length < 3) return null;

  const teamCode = parts[0];
  const stickerNumber = parts[1];
  const category = parts.slice(2).join('_'); // Categorias podem ter underscore

  return { teamCode, stickerNumber, category };
}

export default {
  getOrCreateUserAlbum,
  getUserAlbum,
  listUserAlbums,
  updateAlbumProgress,
  bulkUpdateAlbumProgress,
  getCatalogStickersForTeam,
  getAlbumTeamSummary,
  getAlbumCollectionSummary,
  getAllAlbumsSummary,
  markAlbumComplete,
  resetAlbumProgress,
  deleteUserAlbum,
  generateStickerProgressKey,
  parseStickerProgressKey,
  TEAM_NAMES,
  CUP_NAMES,
};