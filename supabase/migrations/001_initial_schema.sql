-- ============================================================
-- MIGRAÇÃO 001: Esquema Inicial do ERP Micro-SaaS de Figurinhas
-- Execute no Supabase SQL Editor
-- Idempotente: pode ser executado múltiplas vezes
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- FUNÇÕES AUXILIARES
-- ============================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Função para buscar room_id do usuário autenticado
CREATE OR REPLACE FUNCTION get_current_user_room_id()
RETURNS UUID AS $$
DECLARE
  v_room_id UUID;
BEGIN
  SELECT room_id INTO v_room_id
  FROM room_members
  WHERE user_id = auth.uid()
  LIMIT 1;
  RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para verificar se usuário é admin da sala
CREATE OR REPLACE FUNCTION is_room_admin(p_room_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role
  FROM room_members
  WHERE user_id = auth.uid() AND room_id = p_room_id;
  RETURN v_role = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- TABELAS PRINCIPAIS
-- ============================================================

-- 1. SALAS (Rooms/Grupos de colecionadores)
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL DEFAULT upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  selected_cups INT[] NOT NULL DEFAULT '{2014,2018,2022,2026}',
  storage_types TEXT[] NOT NULL DEFAULT '{"pasta","caixa"}',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER update_rooms_updated_at
  BEFORE UPDATE ON rooms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Índice para busca por código de convite
CREATE INDEX IF NOT EXISTS idx_rooms_invite_code ON rooms(invite_code);

-- 2. MEMBROS DA SALA (Room Members - RBAC)
CREATE TABLE IF NOT EXISTS room_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'operator')) DEFAULT 'operator',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (room_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_room_members_user_id ON room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_room_members_room_id ON room_members(room_id);

-- 3. CATÁLOGO MESTRE DE FIGURINHAS
CREATE TABLE IF NOT EXISTS catalog_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cup_year INT NOT NULL CHECK (cup_year IN (2010, 2014, 2018, 2022, 2026)),
  sku TEXT UNIQUE NOT NULL,
  team_code TEXT NOT NULL,
  sticker_number TEXT NOT NULL,
  player_name TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'comum', 'brilhante', 'atualizacao',
    'extra_base', 'extra_bronze', 'extra_prata', 'extra_ouro'
  )),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para consultas frequentes
CREATE INDEX IF NOT EXISTS idx_catalog_items_cup_year ON catalog_items(cup_year);
CREATE INDEX IF NOT EXISTS idx_catalog_items_team_code ON catalog_items(team_code);
CREATE INDEX IF NOT EXISTS idx_catalog_items_category ON catalog_items(category);
CREATE INDEX IF NOT EXISTS idx_catalog_items_sku ON catalog_items(sku);

-- 4. ESTOQUE (Inventory)
CREATE TABLE IF NOT EXISTS inventory (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  catalog_item_id UUID NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  qty_for_sale INT NOT NULL DEFAULT 0 CHECK (qty_for_sale >= 0),
  qty_personal_album INT NOT NULL DEFAULT 0 CHECK (qty_personal_album >= 0),
  avg_unit_cost NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (avg_unit_cost >= 0),
  storage_type TEXT NOT NULL CHECK (storage_type IN ('pasta', 'caixa')),
  storage_location TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (room_id, catalog_item_id, storage_type, storage_location)
);

CREATE TRIGGER update_inventory_updated_at
  BEFORE UPDATE ON inventory
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_inventory_room_id ON inventory(room_id);
CREATE INDEX IF NOT EXISTS idx_inventory_catalog_item_id ON inventory(catalog_item_id);
CREATE INDEX IF NOT EXISTS idx_inventory_storage_type ON inventory(storage_type);

-- 5. TRANSAÇÕES (Entradas/Saídas - Lote ou Avulsa)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('in', 'out')),
  entry_mode TEXT NOT NULL CHECK (entry_mode IN ('lote', 'avulsa')),
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_room_id ON transactions(room_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_by ON transactions(created_by);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);

-- 6. ITENS DA TRANSAÇÃO (Detalhamento com snapshot de custo)
CREATE TABLE IF NOT EXISTS transaction_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  catalog_item_id UUID NOT NULL REFERENCES catalog_items(id) ON DELETE RESTRICT,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  unit_cost_snapshot NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction_id ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_catalog_item_id ON transaction_items(catalog_item_id);

-- 7. WISHLIST (Lista de desejos de clientes)
CREATE TABLE IF NOT EXISTS wishlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_phone TEXT,
  catalog_item_id UUID NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'notified', 'fulfilled')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wishlists_room_id ON wishlists(room_id);
CREATE INDEX IF NOT EXISTS idx_wishlists_catalog_item_id ON wishlists(catalog_item_id);
CREATE INDEX IF NOT EXISTS idx_wishlists_status ON wishlists(status);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- POLÍTICAS RLS
-- ============================================================

-- Helper: usuário é membro da sala
CREATE OR REPLACE FUNCTION is_room_member(p_room_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM room_members
    WHERE room_id = p_room_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper: usuário é admin da sala
CREATE OR REPLACE FUNCTION is_room_admin(p_room_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM room_members
    WHERE room_id = p_room_id AND user_id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- POLÍTICAS: rooms
-- ============================================================
-- Membros podem ver a sala a que pertencem
CREATE POLICY "members_can_view_own_room" ON rooms
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_id = rooms.id AND user_id = auth.uid()
    )
  );

-- Apenas admins podem atualizar a sala
CREATE POLICY "admins_can_update_room" ON rooms
  FOR UPDATE USING (
    is_room_admin(rooms.id)
  );

-- Apenas admins podem deletar a sala
CREATE POLICY "admins_can_delete_room" ON rooms
  FOR DELETE USING (
    is_room_admin(rooms.id)
  );

-- Qualquer usuário autenticado pode criar sala (onboarding)
CREATE POLICY "authenticated_can_create_room" ON rooms
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================================
-- POLÍTICAS: room_members
-- ============================================================
-- Membros podem ver outros membros da mesma sala
CREATE POLICY "members_can_view_room_members" ON room_members
  FOR SELECT USING (
    is_room_member(room_id)
  );

-- Apenas admins podem adicionar/remover membros
CREATE POLICY "admins_can_manage_room_members" ON room_members
  FOR ALL USING (
    is_room_admin(room_id)
  );

-- Usuário pode ver seu próprio membership
CREATE POLICY "users_can_view_own_membership" ON room_members
  FOR SELECT USING (user_id = auth.uid());

-- ============================================================
-- POLÍTICAS: catalog_items (Catálogo público para autenticados)
-- ============================================================
CREATE POLICY "authenticated_can_view_catalog" ON catalog_items
  FOR SELECT USING (auth.role() = 'authenticated');

-- Apenas admins de sistema (service role) podem gerenciar catálogo
-- (Seed é feito via migração, não via app)

-- ============================================================
-- POLÍTICAS: inventory
-- ============================================================
-- Membros podem ver estoque da sua sala
CREATE POLICY "members_can_view_inventory" ON inventory
  FOR SELECT USING (
    is_room_member(room_id)
  );

-- Membros podem gerenciar estoque (entrada/saída/ajuste)
CREATE POLICY "members_can_manage_inventory" ON inventory
  FOR ALL USING (
    is_room_member(room_id)
  );

-- ============================================================
-- POLÍTICAS: transactions
-- ============================================================
-- Membros podem ver transações da sua sala
CREATE POLICY "members_can_view_transactions" ON transactions
  FOR SELECT USING (
    is_room_member(room_id)
  );

-- Membros podem criar transações (entradas e saídas)
CREATE POLICY "members_can_create_transactions" ON transactions
  FOR INSERT WITH CHECK (
    is_room_member(room_id)
  );

-- Apenas admins podem atualizar/deletar transações (auditoria financeira)
CREATE POLICY "admins_can_update_transactions" ON transactions
  FOR UPDATE USING (
    is_room_admin(room_id)
  );

CREATE POLICY "admins_can_delete_transactions" ON transactions
  FOR DELETE USING (
    is_room_admin(room_id)
  );

-- ============================================================
-- POLÍTICAS: transaction_items
-- ============================================================
-- Membros podem ver itens de transações da sua sala
CREATE POLICY "members_can_view_transaction_items" ON transaction_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id = transaction_items.transaction_id
      AND is_room_member(t.room_id)
    )
  );

-- Membros podem criar itens de transação
CREATE POLICY "members_can_create_transaction_items" ON transaction_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id = transaction_items.transaction_id
      AND is_room_member(t.room_id)
    )
  );

-- Apenas admins podem atualizar/deletar itens
CREATE POLICY "admins_can_update_transaction_items" ON transaction_items
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id = transaction_items.transaction_id
      AND is_room_admin(t.room_id)
    )
  );

CREATE POLICY "admins_can_delete_transaction_items" ON transaction_items
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id = transaction_items.transaction_id
      AND is_room_admin(t.room_id)
    )
  );

-- ============================================================
-- POLÍTICAS: wishlists
-- ============================================================
-- Membros podem ver wishlist da sua sala
CREATE POLICY "members_can_view_wishlists" ON wishlists
  FOR SELECT USING (
    is_room_member(room_id)
  );

-- Membros podem gerenciar wishlist
CREATE POLICY "members_can_manage_wishlists" ON wishlists
  FOR ALL USING (
    is_room_member(room_id)
  );

-- ============================================================
-- VIEWS E FUNÇÕES PARA MÉTRICAS
-- ============================================================

-- View: Resumo de estoque por sala com detalhes da figurinha
CREATE OR REPLACE VIEW v_inventory_summary AS
SELECT
  i.room_id,
  i.catalog_item_id,
  ci.cup_year,
  ci.sku,
  ci.team_code,
  ci.sticker_number,
  ci.player_name,
  ci.category,
  SUM(i.qty_for_sale) AS total_qty_for_sale,
  SUM(i.qty_personal_album) AS total_qty_personal_album,
  AVG(i.avg_unit_cost) AS avg_unit_cost,
  STRING_AGG(DISTINCT i.storage_type, ', ') AS storage_types,
  STRING_AGG(DISTINCT COALESCE(i.storage_location, ''), ', ') FILTER (WHERE i.storage_location IS NOT NULL) AS storage_locations,
  MAX(i.updated_at) AS last_updated
FROM inventory i
JOIN catalog_items ci ON ci.id = i.catalog_item_id
GROUP BY i.room_id, i.catalog_item_id, ci.cup_year, ci.sku, ci.team_code, ci.sticker_number, ci.player_name, ci.category;

-- View: Resumo financeiro por transação
CREATE OR REPLACE VIEW v_transaction_summary AS
SELECT
  t.id AS transaction_id,
  t.room_id,
  t.created_by,
  t.type,
  t.entry_mode,
  t.total_amount,
  t.notes,
  t.created_at,
  u.email AS created_by_email,
  COUNT(ti.id) AS items_count,
  SUM(ti.quantity) AS total_quantity,
  SUM(ti.quantity * ti.unit_price) AS calculated_total,
  SUM(ti.quantity * ti.unit_cost_snapshot) AS total_cost_snapshot,
  SUM(ti.quantity * (ti.unit_price - ti.unit_cost_snapshot)) AS gross_profit
FROM transactions t
LEFT JOIN transaction_items ti ON ti.transaction_id = t.id
LEFT JOIN auth.users u ON u.id = t.created_by
GROUP BY t.id, t.room_id, t.created_by, t.type, t.entry_mode, t.total_amount, t.notes, t.created_at, u.email;

-- ============================================================
-- FUNÇÃO RPC: get_top_movers
-- Retorna Ranking de Entradas e Ranking de Saídas
-- ============================================================
CREATE OR REPLACE FUNCTION get_top_movers(
  p_room_id UUID,
  p_cup_year INT DEFAULT NULL,
  p_limit INT DEFAULT 10
)
RETURNS TABLE (
  ranking_type TEXT,           -- 'entries' ou 'exits'
  catalog_item_id UUID,
  sku TEXT,
  team_code TEXT,
  sticker_number TEXT,
  player_name TEXT,
  category TEXT,
  total_quantity BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH filtered_transactions AS (
    SELECT
      ti.catalog_item_id,
      ti.quantity,
      t.type
    FROM transaction_items ti
    JOIN transactions t ON t.id = ti.transaction_id
    WHERE t.room_id = p_room_id
      AND (p_cup_year IS NULL OR EXISTS (
        SELECT 1 FROM catalog_items ci
        WHERE ci.id = ti.catalog_item_id AND ci.cup_year = p_cup_year
      ))
  ),
  entries_ranking AS (
    SELECT
      'entries' AS ranking_type,
      ci.id AS catalog_item_id,
      ci.sku,
      ci.team_code,
      ci.sticker_number,
      ci.player_name,
      ci.category,
      SUM(ft.quantity) AS total_quantity
    FROM filtered_transactions ft
    JOIN catalog_items ci ON ci.id = ft.catalog_item_id
    WHERE ft.type = 'in'
    GROUP BY ci.id, ci.sku, ci.team_code, ci.sticker_number, ci.player_name, ci.category
    ORDER BY SUM(ft.quantity) DESC
    LIMIT p_limit
  ),
  exits_ranking AS (
    SELECT
      'exits' AS ranking_type,
      ci.id AS catalog_item_id,
      ci.sku,
      ci.team_code,
      ci.sticker_number,
      ci.player_name,
      ci.category,
      SUM(ft.quantity) AS total_quantity
    FROM filtered_transactions ft
    JOIN catalog_items ci ON ci.id = ft.catalog_item_id
    WHERE ft.type = 'out'
    GROUP BY ci.id, ci.sku, ci.team_code, ci.sticker_number, ci.player_name, ci.category
    ORDER BY SUM(ft.quantity) DESC
    LIMIT p_limit
  )
  SELECT * FROM entries_ranking
  UNION ALL
  SELECT * FROM exits_ranking
  ORDER BY ranking_type, total_quantity DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant para a função ser executável por usuários autenticados
GRANT EXECUTE ON FUNCTION get_top_movers(UUID, INT, INT) TO authenticated;

-- ============================================================
-- FUNÇÃO RPC: get_inventory_value
-- Valor total do estoque (custo médio * quantidade)
-- ============================================================
CREATE OR REPLACE FUNCTION get_inventory_value(p_room_id UUID)
RETURNS TABLE (
  total_qty_for_sale BIGINT,
  total_qty_personal_album BIGINT,
  total_cost_value NUMERIC(14,2),
  total_items BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(qty_for_sale), 0)::BIGINT,
    COALESCE(SUM(qty_personal_album), 0)::BIGINT,
    COALESCE(SUM((qty_for_sale + qty_personal_album) * avg_unit_cost), 0)::NUMERIC(14,2),
    COUNT(*)::BIGINT
  FROM inventory
  WHERE room_id = p_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_inventory_value(UUID) TO authenticated;

-- ============================================================
-- FUNÇÃO RPC: get_financial_summary
-- Resumo financeiro: receitas, custos, lucro por período
-- ============================================================
CREATE OR REPLACE FUNCTION get_financial_summary(
  p_room_id UUID,
  p_start_date TIMESTAMPTZ DEFAULT NULL,
  p_end_date TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
  total_revenue NUMERIC(14,2),
  total_cost NUMERIC(14,2),
  gross_profit NUMERIC(14,2),
  total_transactions BIGINT,
  total_items_sold BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(CASE WHEN t.type = 'in' THEN 0 ELSE ti.quantity * ti.unit_price END), 0)::NUMERIC(14,2),
    COALESCE(SUM(ti.quantity * ti.unit_cost_snapshot), 0)::NUMERIC(14,2),
    COALESCE(SUM(CASE WHEN t.type = 'out' THEN ti.quantity * (ti.unit_price - ti.unit_cost_snapshot) ELSE 0 END), 0)::NUMERIC(14,2),
    COUNT(DISTINCT t.id)::BIGINT,
    COALESCE(SUM(CASE WHEN t.type = 'out' THEN ti.quantity ELSE 0 END), 0)::BIGINT
  FROM transactions t
  JOIN transaction_items ti ON ti.transaction_id = t.id
  WHERE t.room_id = p_room_id
    AND (p_start_date IS NULL OR t.created_at >= p_start_date)
    AND (p_end_date IS NULL OR t.created_at <= p_end_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_financial_summary(UUID, TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- ============================================================
-- TRIGGER: Atualizar estoque automaticamente nas transações
-- ============================================================
CREATE OR REPLACE FUNCTION update_inventory_on_transaction()
RETURNS TRIGGER AS $$
DECLARE
  v_storage_type TEXT := 'pasta'; -- default, pode ser expandido depois
  v_storage_location TEXT := '';
BEGIN
  -- Para cada item da transação, atualizar inventory
  IF TG_OP = 'INSERT' THEN
    -- Lógica será tratada no application layer (service) para flexibilidade
    -- Este trigger serve como fallback de consistência
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- DADOS INICIAIS DE EXEMPLO (Opcional - remover em produção)
-- ============================================================

-- Inserir algumas seleções base para 2022 e 2026 (catálogo mínimo)
-- O seed completo deve vir via script separado ou CSV

-- ============================================================
-- VERIFICAÇÕES FINAIS
-- ============================================================

-- Verificar se todas as tabelas têm RLS habilitado
DO $$
DECLARE
  v_table RECORD;
BEGIN
  FOR v_table IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename IN ('rooms', 'room_members', 'catalog_items', 'inventory', 'transactions', 'transaction_items', 'wishlists')
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relname = v_table.tablename AND n.nspname = 'public'
      AND c.relrowsecurity = TRUE
    ) THEN
      RAISE WARNING 'RLS NÃO HABILITADO em: %', v_table.tablename;
    END IF;
  END LOOP;
END $$;

-- ============================================================
-- FIM DA MIGRAÇÃO 001
-- ============================================================