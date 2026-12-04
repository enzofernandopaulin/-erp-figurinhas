// Catálogos JSON de figurinhas das Copas 2010-2026
// Estrutura base para seed do banco de dados

import type { StickerCatalogItem, CupYear, StickerCategory } from '@/types';

export const generateStickerCode = (teamCode: string, number: number, category: StickerCategory): string => {
  const prefix = category.startsWith('Extras_') ? category.replace('Extras_', '').charAt(0) : '';
  return `${teamCode} ${number.toString().padStart(2, '0')}${prefix ? ` ${prefix}` : ''}`;
};

export const generateCatalogForCup = (year: CupYear, teamCodes: string[]): StickerCatalogItem[] => {
  const catalog: StickerCatalogItem[] = [];

  teamCodes.forEach((teamCode) => {
    // Figurinhas Comuns: 1-18 por seleção (base do álbum)
    for (let i = 1; i <= 18; i++) {
      catalog.push({
        cup_year: year,
        team_code: teamCode,
        number: i,
        category: 'Comum',
        rarity: 'Comum',
        name: `${teamCode} ${i}`,
      });
    }

    // Figurinhas Brilhantes/Foil: 1-18 (versões foil das comuns)
    for (let i = 1; i <= 18; i++) {
      catalog.push({
        cup_year: year,
        team_code: teamCode,
        number: i,
        category: 'Brilhante',
        rarity: 'Brilhante',
        name: `${teamCode} ${i} ★`,
      });
    }

    // Atualização: 1-6 por seleção (jogadores que entraram na lista final)
    for (let i = 1; i <= 6; i++) {
      catalog.push({
        cup_year: year,
        team_code: teamCode,
        number: i,
        category: 'Atualização',
        rarity: 'Atualização',
        name: `${teamCode} ATT ${i}`,
      });
    }

    // Extras/Legends: Base (1-5), Bronze (1-3), Prata (1-2), Ouro (1)
    for (let i = 1; i <= 5; i++) {
      catalog.push({
        cup_year: year,
        team_code: teamCode,
        number: i,
        category: 'Extras_Base',
        rarity: 'Extras',
        name: `${teamCode} LEG Base ${i}`,
      });
    }

    for (let i = 1; i <= 3; i++) {
      catalog.push({
        cup_year: year,
        team_code: teamCode,
        number: i,
        category: 'Extras_Bronze',
        rarity: 'Extras',
        name: `${teamCode} LEG Bronze ${i}`,
      });
    }

    for (let i = 1; i <= 2; i++) {
      catalog.push({
        cup_year: year,
        team_code: teamCode,
        number: i,
        category: 'Extras_Prata',
        rarity: 'Extras',
        name: `${teamCode} LEG Prata ${i}`,
      });
    }

    catalog.push({
      cup_year: year,
      team_code: teamCode,
      number: 1,
      category: 'Extras_Ouro',
      rarity: 'Extras',
      name: `${teamCode} LEG Ouro 1`,
    });
  });

  return catalog;
};

export const ALL_CATALOGS: Record<CupYear, StickerCatalogItem[]> = {
  2010: generateCatalogForCup(2010, [
    'BRA', 'ARG', 'ESP', 'GER', 'NED', 'URU', 'PAR', 'GHA',
    'JPN', 'KOR', 'USA', 'ENG', 'FRA', 'ITA', 'POR', 'MEX',
    'CHI', 'CIV', 'CMR', 'NGA', 'ALG', 'SVK', 'SVN', 'SRB',
    'DEN', 'GRE', 'HON', 'NZL', 'PRK', 'AUS', 'KOR'
  ]),
  2014: generateCatalogForCup(2014, [
    'BRA', 'ARG', 'GER', 'NED', 'COL', 'BEL', 'FRA', 'CRC',
    'CHI', 'MEX', 'URU', 'GRE', 'NGA', 'SUI', 'USA', 'ALG',
    'ECU', 'HON', 'IRN', 'BIH', 'CMR', 'AUS', 'ESP', 'ENG',
    'ITA', 'POR', 'CRO', 'RUS', 'KOR', 'JPN', 'GHA', 'CIV'
  ]),
  2018: generateCatalogForCup(2018, [
    'FRA', 'CRO', 'BEL', 'ENG', 'URU', 'BRA', 'SWE', 'RUS',
    'COL', 'SUI', 'JPN', 'MEX', 'DEN', 'ESP', 'POR', 'ARG',
    'GER', 'POL', 'SEN', 'KOR', 'IRN', 'PER', 'NGA', 'AUS',
    'CMR', 'EGY', 'MAR', 'TUN', 'CRI', 'PAN', 'KSA'
  ]),
  2022: generateCatalogForCup(2022, [
    'ARG', 'FRA', 'CRO', 'MAR', 'NED', 'ENG', 'BRA', 'POR',
    'JPN', 'SEN', 'USA', 'POL', 'AUS', 'KOR', 'ESP', 'SUI',
    'GER', 'ECU', 'QAT', 'IRN', 'MEX', 'KSA', 'GHA', 'CAM',
    'URU', 'BEL', 'CRC', 'CAN', 'WAL', 'DEN', 'TUN', 'SRB'
  ]),
  2026: generateCatalogForCup(2026, ['FWC']), // Placeholder
};

export const getCatalogByYear = (year: CupYear): StickerCatalogItem[] => {
  return ALL_CATALOGS[year] || [];
};

export const getAllCatalogs = (): StickerCatalogItem[] => {
  return Object.values(ALL_CATALOGS).flat();
};

export const getTotalStickersByYear = (year: CupYear): number => {
  return ALL_CATALOGS[year]?.length || 0;
};

export const getStickerKey = (sticker: StickerCatalogItem): string => {
  return `${sticker.team_code}_${sticker.number}_${sticker.category}`;
};