// ============================================================
// SERVIÇO DE SEED: Sincroniza catálogos JSON com catalog_items
// ============================================================

import { supabase } from './supabaseClient';
import type {
  CatalogItemInsert,
  CatalogItemRow,
  StickerCategory,
  CupYear,
} from '@/types/database';

// Importar catálogos JSON
import cup2010 from '@/data/catalogs/cup_2010.json';
import cup2014 from '@/data/catalogs/cup_2014.json';
import cup2018 from '@/data/catalogs/cup_2018.json';
import cup2022 from '@/data/catalogs/cup_2022.json';
import cup2026 from '@/data/catalogs/cup_2026.json';

type CupCatalog = typeof cup2010;

const ALL_CUPS: CupCatalog[] = [cup2010, cup2014, cup2018, cup2022, cup2026];

// Gera SKU único: BRA_01_comum, BRA_01_brilhante, etc.
const generateSKU = (
  teamCode: string,
  stickerNumber: string,
  category: StickerCategory
): string => {
  return `${teamCode}_${stickerNumber.padStart(2, '0')}_${category}`;
};

// Converte catálogo JSON para formato de insert do banco
const convertCatalogToInserts = (cup: CupCatalog): CatalogItemInsert[] => {
  const inserts: CatalogItemInsert[] = [];

  // Figurinhas comuns das seleções
  for (const team of cup.teams) {
    for (const sticker of team.stickers) {
      inserts.push({
        cup_year: cup.cup_year as CupYear,
        sku: generateSKU(team.team_code, sticker.sticker_number, sticker.category as StickerCategory),
        team_code: team.team_code,
        sticker_number: sticker.sticker_number,
        player_name: sticker.player_name || null,
        category: sticker.category as StickerCategory,
      });
    }
  }

  // Extras/Legends
  if (cup.extras_legends) {
    for (const legend of cup.extras_legends) {
      // Base
      for (const item of legend.base) {
        inserts.push({
          cup_year: cup.cup_year as CupYear,
          sku: generateSKU(legend.team_code, String(item.number), 'extra_base'),
          team_code: legend.team_code,
          sticker_number: String(item.number),
          player_name: item.player_name,
          category: 'extra_base',
        });
      }
      // Bronze
      for (const item of legend.bronze) {
        inserts.push({
          cup_year: cup.cup_year as CupYear,
          sku: generateSKU(legend.team_code, String(item.number), 'extra_bronze'),
          team_code: legend.team_code,
          sticker_number: String(item.number),
          player_name: item.player_name,
          category: 'extra_bronze',
        });
      }
      // Prata
      for (const item of legend.prata) {
        inserts.push({
          cup_year: cup.cup_year as CupYear,
          sku: generateSKU(legend.team_code, String(item.number), 'extra_prata'),
          team_code: legend.team_code,
          sticker_number: String(item.number),
          player_name: item.player_name,
          category: 'extra_prata',
        });
      }
      // Ouro
      for (const item of legend.ouro) {
        inserts.push({
          cup_year: cup.cup_year as CupYear,
          sku: generateSKU(legend.team_code, String(item.number), 'extra_ouro'),
          team_code: legend.team_code,
          sticker_number: String(item.number),
          player_name: item.player_name,
          category: 'extra_ouro',
        });
      }
    }
  }

  return inserts;
};

// ============================================================
// FUNÇÕES PÚBLICAS
// ============================================================

/**
 * Verifica se o catálogo já foi populado
 */
export async function isCatalogSeeded(): Promise<boolean> {
  const { count, error } = await supabase
    .from('catalog_items')
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.error('[seedService] Erro ao verificar catálogo:', error.message);
    throw new Error(`Falha ao verificar catálogo: ${error.message}`);
  }

  return (count ?? 0) > 0;
}

/**
 * Conta total de itens no catálogo
 */
export async function getCatalogCount(): Promise<number> {
  const { count, error } = await supabase
    .from('catalog_items')
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.error('[seedService] Erro ao contar catálogo:', error.message);
    throw new Error(`Falha ao contar catálogo: ${error.message}`);
  }

  return count ?? 0;
}

/**
 * Seed completo do catálogo (idempotente - usa upsert por SKU)
 * Retorna estatísticas do seed
 */
export async function seedCatalog(): Promise<{
  success: boolean;
  totalInserted: number;
  totalUpdated: number;
  errors: string[];
  byCupYear: Record<CupYear, { inserted: number; updated: number }>;
}> {
  const errors: string[] = [];
  let totalInserted = 0;
  let totalUpdated = 0;
  const byCupYear: Record<CupYear, { inserted: number; updated: number }> = {
    2010: { inserted: 0, updated: 0 },
    2014: { inserted: 0, updated: 0 },
    2018: { inserted: 0, updated: 0 },
    2022: { inserted: 0, updated: 0 },
    2026: { inserted: 0, updated: 0 },
  };

  for (const cup of ALL_CUPS) {
    const inserts = convertCatalogToInserts(cup);
    const cupYear = cup.cup_year as CupYear;

    // Processar em lotes de 100 para evitar payload muito grande
    const batchSize = 100;
    for (let i = 0; i < inserts.length; i += batchSize) {
      const batch = inserts.slice(i, i + batchSize);

      const { data, error } = await supabase
        .from('catalog_items')
        .upsert(batch, {
          onConflict: 'sku',
          ignoreDuplicates: false,
        })
        .select('sku');

      if (error) {
        const msg = `Erro no seed da Copa ${cupYear} (lote ${Math.floor(i / batchSize) + 1}): ${error.message}`;
        console.error('[seedService]', msg);
        errors.push(msg);
        continue;
      }

      // Contar inseridos vs atualizados (aproximado - supabase não retorna distinção direta)
      // Assumimos que se retornou dados, foram processados
      const processed = data?.length ?? 0;
      totalInserted += processed; // Simplificação: conta como inserido
    }

    byCupYear[cupYear] = { inserted: inserts.length, updated: 0 };
  }

  return {
    success: errors.length === 0,
    totalInserted,
    totalUpdated,
    errors,
    byCupYear,
  };
}

/**
 * Seed de uma Copa específica
 */
export async function seedCupYear(cupYear: CupYear): Promise<{
  success: boolean;
  count: number;
  errors: string[];
}> {
  const cup = ALL_CUPS.find(c => c.cup_year === cupYear);
  if (!cup) {
    return { success: false, count: 0, errors: [`Copa ${cupYear} não encontrada nos catálogos locais`] };
  }

  const inserts = convertCatalogToInserts(cup);
  const errors: string[] = [];

  const batchSize = 100;
  let totalProcessed = 0;

  for (let i = 0; i < inserts.length; i += batchSize) {
    const batch = inserts.slice(i, i + batchSize);

    const { data, error } = await supabase
      .from('catalog_items')
      .upsert(batch, { onConflict: 'sku' })
      .select('sku');

    if (error) {
      errors.push(`Lote ${Math.floor(i / batchSize) + 1}: ${error.message}`);
      continue;
    }

    totalProcessed += data?.length ?? 0;
  }

  return {
    success: errors.length === 0,
    count: totalProcessed,
    errors,
  };
}

/**
 * Busca figurinhas do catálogo com filtros
 */
export async function getCatalogItems(filters?: {
  cupYear?: CupYear;
  teamCode?: string;
  category?: StickerCategory;
  search?: string;
}): Promise<CatalogItemRow[]> {
  let query = supabase
    .from('catalog_items')
    .select('*')
    .order('cup_year', { ascending: true })
    .order('team_code', { ascending: true })
    .order('sticker_number', { ascending: true });

  if (filters?.cupYear) {
    query = query.eq('cup_year', filters.cupYear);
  }
  if (filters?.teamCode) {
    query = query.eq('team_code', filters.teamCode);
  }
  if (filters?.category) {
    query = query.eq('category', filters.category);
  }
  if (filters?.search) {
    query = query.or(`player_name.ilike.%${filters.search}%,sku.ilike.%${filters.search}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[seedService] Erro ao buscar catálogo:', error.message);
    throw new Error(`Falha ao buscar catálogo: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Busca uma figurinha específica por SKU
 */
export async function getCatalogItemBySKU(sku: string): Promise<CatalogItemRow | null> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('*')
    .eq('sku', sku)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Não encontrado
    console.error('[seedService] Erro ao buscar por SKU:', error.message);
    throw new Error(`Falha ao buscar figurinha: ${error.message}`);
  }

  return data;
}

/**
 * Busca figurinhas por IDs (útil para transações)
 */
export async function getCatalogItemsByIds(ids: string[]): Promise<CatalogItemRow[]> {
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('catalog_items')
    .select('*')
    .in('id', ids);

  if (error) {
    console.error('[seedService] Erro ao buscar por IDs:', error.message);
    throw new Error(`Falha ao buscar figurinhas: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Lista seleções disponíveis para uma Copa
 */
export async function getTeamsByCupYear(cupYear: CupYear): Promise<string[]> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('team_code')
    .eq('cup_year', cupYear);

  if (error) {
    console.error('[seedService] Erro ao listar seleções:', error.message);
    throw new Error(`Falha ao listar seleções: ${error.message}`);
  }

  const uniqueTeams = [...new Set(data?.map(d => d.team_code) ?? [])];
  return uniqueTeams.sort();
}

/**
 * Estatísticas do catálogo
 */
export async function getCatalogStats(): Promise<{
  total: number;
  byCupYear: Record<CupYear, number>;
  byCategory: Record<StickerCategory, number>;
  byTeam: Record<string, number>;
}> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('cup_year, category, team_code');

  if (error) {
    console.error('[seedService] Erro ao buscar estatísticas:', error.message);
    throw new Error(`Falha ao buscar estatísticas: ${error.message}`);
  }

  const stats = {
    total: data?.length ?? 0,
    byCupYear: {} as Record<CupYear, number>,
    byCategory: {} as Record<StickerCategory, number>,
    byTeam: {} as Record<string, number>,
  };

  for (const item of data ?? []) {
    const cupYear = item.cup_year as CupYear;
    const category = item.category as StickerCategory;
    stats.byCupYear[cupYear] = (stats.byCupYear[cupYear] ?? 0) + 1;
    stats.byCategory[category] = (stats.byCategory[category] ?? 0) + 1;
    stats.byTeam[item.team_code] = (stats.byTeam[item.team_code] ?? 0) + 1;
  }

  return stats;
}