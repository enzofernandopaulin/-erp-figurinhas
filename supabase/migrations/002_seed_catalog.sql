-- Migração 002: Seed do catálogo de figurinhas (2010-2026)
-- Execute após a migração 001

-- Função para inserir figurinhas em lote
CREATE OR REPLACE FUNCTION insert_sticker_batch(
  p_cup_year INT,
  p_team_code TEXT,
  p_number INT,
  p_category TEXT,
  p_rarity TEXT
) RETURNS VOID AS $$
BEGIN
  INSERT INTO stickers (cup_year, team_code, number, category, rarity)
  VALUES (p_cup_year, p_team_code, p_number, p_category, p_rarity)
  ON CONFLICT (cup_year, team_code, number, category) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- COPA 2010 - ÁFRICA DO SUL (32 seleções)
-- ============================================================
DO $$
DECLARE
  v_team TEXT;
  v_teams_2010 TEXT[] := ARRAY[
    'BRA','ARG','ESP','GER','NED','URU','PAR','GHA',
    'JPN','KOR','USA','ENG','FRA','ITA','POR','MEX',
    'CHI','CIV','CMR','NGA','ALG','SVK','SVN','SRB',
    'DEN','GRE','HON','NZL','PRK','AUS','KOR'
  ];
BEGIN
  FOREACH v_team IN ARRAY v_teams_2010 LOOP
    -- Comuns (1-18)
    FOR i IN 1..18 LOOP
      PERFORM insert_sticker_batch(2010, v_team, i, 'Comum', 'Comum');
    END LOOP;
    -- Brilhantes (1-18)
    FOR i IN 1..18 LOOP
      PERFORM insert_sticker_batch(2010, v_team, i, 'Brilhante', 'Brilhante');
    END LOOP;
    -- Atualização (1-6)
    FOR i IN 1..6 LOOP
      PERFORM insert_sticker_batch(2010, v_team, i, 'Atualização', 'Atualização');
    END LOOP;
    -- Extras Base (1-5)
    FOR i IN 1..5 LOOP
      PERFORM insert_sticker_batch(2010, v_team, i, 'Extras_Base', 'Extras');
    END LOOP;
    -- Extras Bronze (1-3)
    FOR i IN 1..3 LOOP
      PERFORM insert_sticker_batch(2010, v_team, i, 'Extras_Bronze', 'Extras');
    END LOOP;
    -- Extras Prata (1-2)
    FOR i IN 1..2 LOOP
      PERFORM insert_sticker_batch(2010, v_team, i, 'Extras_Prata', 'Extras');
    END LOOP;
    -- Extras Ouro (1)
    PERFORM insert_sticker_batch(2010, v_team, 1, 'Extras_Ouro', 'Extras');
  END LOOP;
END $$;

-- ============================================================
-- COPA 2014 - BRASIL (32 seleções)
-- ============================================================
DO $$
DECLARE
  v_team TEXT;
  v_teams_2014 TEXT[] := ARRAY[
    'BRA','ARG','GER','NED','COL','BEL','FRA','CRC',
    'CHI','MEX','URU','GRE','NGA','SUI','USA','ALG',
    'ECU','HON','IRN','BIH','CMR','AUS','ESP','ENG',
    'ITA','POR','CRO','RUS','KOR','JPN','GHA','CIV'
  ];
BEGIN
  FOREACH v_team IN ARRAY v_teams_2014 LOOP
    FOR i IN 1..18 LOOP
      PERFORM insert_sticker_batch(2014, v_team, i, 'Comum', 'Comum');
      PERFORM insert_sticker_batch(2014, v_team, i, 'Brilhante', 'Brilhante');
    END LOOP;
    FOR i IN 1..6 LOOP
      PERFORM insert_sticker_batch(2014, v_team, i, 'Atualização', 'Atualização');
    END LOOP;
    FOR i IN 1..5 LOOP
      PERFORM insert_sticker_batch(2014, v_team, i, 'Extras_Base', 'Extras');
    END LOOP;
    FOR i IN 1..3 LOOP
      PERFORM insert_sticker_batch(2014, v_team, i, 'Extras_Bronze', 'Extras');
    END LOOP;
    FOR i IN 1..2 LOOP
      PERFORM insert_sticker_batch(2014, v_team, i, 'Extras_Prata', 'Extras');
    END LOOP;
    PERFORM insert_sticker_batch(2014, v_team, 1, 'Extras_Ouro', 'Extras');
  END LOOP;
END $$;

-- ============================================================
-- COPA 2018 - RÚSSIA (32 seleções)
-- ============================================================
DO $$
DECLARE
  v_team TEXT;
  v_teams_2018 TEXT[] := ARRAY[
    'FRA','CRO','BEL','ENG','URU','BRA','SWE','RUS',
    'COL','SUI','JPN','MEX','DEN','ESP','POR','ARG',
    'GER','POL','SEN','KOR','IRN','PER','NGA','AUS',
    'CMR','EGY','MAR','TUN','CRI','PAN','KSA'
  ];
BEGIN
  FOREACH v_team IN ARRAY v_teams_2018 LOOP
    FOR i IN 1..18 LOOP
      PERFORM insert_sticker_batch(2018, v_team, i, 'Comum', 'Comum');
      PERFORM insert_sticker_batch(2018, v_team, i, 'Brilhante', 'Brilhante');
    END LOOP;
    FOR i IN 1..6 LOOP
      PERFORM insert_sticker_batch(2018, v_team, i, 'Atualização', 'Atualização');
    END LOOP;
    FOR i IN 1..5 LOOP
      PERFORM insert_sticker_batch(2018, v_team, i, 'Extras_Base', 'Extras');
    END LOOP;
    FOR i IN 1..3 LOOP
      PERFORM insert_sticker_batch(2018, v_team, i, 'Extras_Bronze', 'Extras');
    END LOOP;
    FOR i IN 1..2 LOOP
      PERFORM insert_sticker_batch(2018, v_team, i, 'Extras_Prata', 'Extras');
    END LOOP;
    PERFORM insert_sticker_batch(2018, v_team, 1, 'Extras_Ouro', 'Extras');
  END LOOP;
END $$;

-- ============================================================
-- COPA 2022 - CATAR (32 seleções)
-- ============================================================
DO $$
DECLARE
  v_team TEXT;
  v_teams_2022 TEXT[] := ARRAY[
    'ARG','FRA','CRO','MAR','NED','ENG','BRA','POR',
    'JPN','SEN','USA','POL','AUS','KOR','ESP','SUI',
    'GER','ECU','QAT','IRN','MEX','KSA','GHA','CAM',
    'URU','BEL','CRC','CAN','WAL','DEN','TUN','SRB'
  ];
BEGIN
  FOREACH v_team IN ARRAY v_teams_2022 LOOP
    FOR i IN 1..18 LOOP
      PERFORM insert_sticker_batch(2022, v_team, i, 'Comum', 'Comum');
      PERFORM insert_sticker_batch(2022, v_team, i, 'Brilhante', 'Brilhante');
    END LOOP;
    FOR i IN 1..6 LOOP
      PERFORM insert_sticker_batch(2022, v_team, i, 'Atualização', 'Atualização');
    END LOOP;
    FOR i IN 1..5 LOOP
      PERFORM insert_sticker_batch(2022, v_team, i, 'Extras_Base', 'Extras');
    END LOOP;
    FOR i IN 1..3 LOOP
      PERFORM insert_sticker_batch(2022, v_team, i, 'Extras_Bronze', 'Extras');
    END LOOP;
    FOR i IN 1..2 LOOP
      PERFORM insert_sticker_batch(2022, v_team, i, 'Extras_Prata', 'Extras');
    END LOOP;
    PERFORM insert_sticker_batch(2022, v_team, 1, 'Extras_Ouro', 'Extras');
  END LOOP;
END $$;

-- ============================================================
-- COPA 2026 - EUA/CAN/MÉXICO (Placeholder - 48 seleções TBD)
-- ============================================================
DO $$
BEGIN
  -- Placeholder inicial com uma seleção genérica
  FOR i IN 1..18 LOOP
    PERFORM insert_sticker_batch(2026, 'FWC', i, 'Comum', 'Comum');
    PERFORM insert_sticker_batch(2026, 'FWC', i, 'Brilhante', 'Brilhante');
  END LOOP;
  FOR i IN 1..6 LOOP
    PERFORM insert_sticker_batch(2026, 'FWC', i, 'Atualização', 'Atualização');
  END LOOP;
  FOR i IN 1..5 LOOP
    PERFORM insert_sticker_batch(2026, 'FWC', i, 'Extras_Base', 'Extras');
  END LOOP;
  FOR i IN 1..3 LOOP
    PERFORM insert_sticker_batch(2026, 'FWC', i, 'Extras_Bronze', 'Extras');
  END LOOP;
  FOR i IN 1..2 LOOP
    PERFORM insert_sticker_batch(2026, 'FWC', i, 'Extras_Prata', 'Extras');
  END LOOP;
  PERFORM insert_sticker_batch(2026, 'FWC', 1, 'Extras_Ouro', 'Extras');
END $$;

-- Verificação: contar total de figurinhas por copa
SELECT cup_year, COUNT(*) as total_stickers
FROM stickers
GROUP BY cup_year
ORDER BY cup_year;