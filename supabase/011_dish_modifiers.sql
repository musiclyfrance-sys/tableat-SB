-- ============================================================
-- TABLEAT — Migration 011 : Personnalisation des plats (add-ons)
-- ============================================================
-- Contexte : retour terrain (restaurateur pro).
-- Un burger peut être servi avec frites OU patate douce. Une entrecôte peut
-- être "bien cuite" ou "à point". Certains restaurants facturent un supplément
-- (ex : +10 MAD pour la patate douce).
--
-- Modèle : chaque plat a N "groupes de choix" (ex: Cuisson, Accompagnement).
-- Chaque groupe a N options (ex: Bien cuit / À point). Les options peuvent
-- porter un supplément de prix (price_delta).
--
-- Mode de sélection :
--   - 'single' : radio buttons, l'utilisateur doit en choisir exactement 1
--   - 'multi'  : checkboxes, min_select..max_select options
--
-- L'order_item snapshot les modifiers choisis dans order_item_modifiers pour
-- garder l'historique même si le menu est modifié plus tard.
-- ============================================================

-- ── 1. Groupes de choix par plat ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dish_modifier_groups (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dish_id        UUID NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  name_fr        TEXT NOT NULL,
  name_ar        TEXT,
  name_en        TEXT,
  subtitle_fr    TEXT,
  subtitle_ar    TEXT,
  subtitle_en    TEXT,
  selection_mode TEXT NOT NULL CHECK (selection_mode IN ('single','multi')),
  is_required    BOOLEAN DEFAULT FALSE,
  min_select     INT DEFAULT 0 CHECK (min_select >= 0),
  max_select     INT CHECK (max_select IS NULL OR max_select >= 1),
  display_order  INT DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modifier_groups_dish
  ON dish_modifier_groups(dish_id);

-- ── 2. Options à l'intérieur d'un groupe ─────────────────────────────────
CREATE TABLE IF NOT EXISTS dish_modifier_options (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id       UUID NOT NULL REFERENCES dish_modifier_groups(id) ON DELETE CASCADE,
  name_fr        TEXT NOT NULL,
  name_ar        TEXT,
  name_en        TEXT,
  price_delta    NUMERIC NOT NULL DEFAULT 0,   -- MAD, peut être négatif (remise)
  display_order  INT DEFAULT 0,
  is_available   BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modifier_options_group
  ON dish_modifier_options(group_id);

-- ── 3. Snapshot sur la ligne de commande ─────────────────────────────────
-- On stocke name/price_delta pour que l'historique reste lisible même si
-- le manager change/supprime l'option ou le groupe après la commande.
CREATE TABLE IF NOT EXISTS order_item_modifiers (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id  UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  group_id       UUID REFERENCES dish_modifier_groups(id) ON DELETE SET NULL,
  option_id      UUID REFERENCES dish_modifier_options(id) ON DELETE SET NULL,
  group_name     TEXT NOT NULL,
  option_name    TEXT NOT NULL,
  price_delta    NUMERIC NOT NULL DEFAULT 0,
  display_order  INT DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_item_modifiers_item
  ON order_item_modifiers(order_item_id);

-- ── 4. RLS ────────────────────────────────────────────────────────────────
ALTER TABLE dish_modifier_groups  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dish_modifier_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_item_modifiers  ENABLE ROW LEVEL SECURITY;

-- Lecture publique du menu (anon = client)
CREATE POLICY "anon_read_modifier_groups"
  ON dish_modifier_groups FOR SELECT TO anon USING (true);

CREATE POLICY "anon_read_modifier_options"
  ON dish_modifier_options FOR SELECT TO anon USING (true);

-- Le client peut créer/lire ses propres modifiers de commande
CREATE POLICY "anon_insert_item_modifiers"
  ON order_item_modifiers FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "anon_select_item_modifiers"
  ON order_item_modifiers FOR SELECT TO anon USING (true);

-- ── 5. Realtime ───────────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE dish_modifier_groups;
ALTER PUBLICATION supabase_realtime ADD TABLE dish_modifier_options;
ALTER PUBLICATION supabase_realtime ADD TABLE order_item_modifiers;
