-- ============================================================
-- TABLEAT — Migration 001 : Schéma complet
-- À exécuter dans Supabase > SQL Editor
-- ============================================================

-- Activer les extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 1. RESTAURANTS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS restaurants (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                    TEXT NOT NULL,
  slug                    TEXT UNIQUE NOT NULL,
  description_fr          TEXT,
  description_ar          TEXT,
  description_en          TEXT,
  logo_url                TEXT,
  pack                    INT DEFAULT 1 CHECK (pack IN (1,2,3)),
  status                  TEXT DEFAULT 'trial' CHECK (status IN ('trial','active','inactive')),
  google_my_business_url  TEXT,
  primary_color           TEXT DEFAULT '#C84B31',
  secondary_color         TEXT DEFAULT '#111828',
  social_instagram        TEXT,
  social_facebook         TEXT,
  social_linkedin         TEXT,
  bg_type                 TEXT DEFAULT 'color',
  bg_value                TEXT DEFAULT '#111828',
  tva_rate                NUMERIC DEFAULT 10,
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  updated_at              TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. USERS (staff restaurant) ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('manager','serveur','cuisine')),
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. TABLES (tables physiques du restaurant) ────────────────────────────────
CREATE TABLE IF NOT EXISTS tables (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  internal_name TEXT NOT NULL,
  qr_token      TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::TEXT,
  status        TEXT DEFAULT 'libre' CHECK (status IN ('libre','commande_en_cours','servi_attente_paiement','cash_a_encaisser')),
  position_x    INT DEFAULT 0,
  position_y    INT DEFAULT 0,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── 4. CATÉGORIES ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  name_fr       TEXT NOT NULL,
  name_ar       TEXT,
  name_en       TEXT,
  emoji         TEXT,
  display_order INT DEFAULT 0,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── 5. PLATS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dishes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id  UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id    UUID REFERENCES categories(id) ON DELETE CASCADE,
  name_fr        TEXT NOT NULL,
  name_ar        TEXT,
  name_en        TEXT,
  description_fr TEXT,
  description_ar TEXT,
  description_en TEXT,
  price          NUMERIC NOT NULL,
  image_url      TEXT,
  is_available   BOOLEAN DEFAULT TRUE,
  is_vegetarian  BOOLEAN DEFAULT FALSE,
  is_spicy       BOOLEAN DEFAULT FALSE,
  is_new         BOOLEAN DEFAULT FALSE,
  display_order  INT DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── 6. SESSIONS (une par personne par visite de table) ────────────────────────
-- Plusieurs sessions peuvent être actives pour la même table en même temps
-- → chacune = 1 client à la table
CREATE TABLE IF NOT EXISTS sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id      UUID REFERENCES tables(id) ON DELETE CASCADE,
  guest_name    TEXT NOT NULL,
  guest_email   TEXT NOT NULL,
  language      TEXT DEFAULT 'fr' CHECK (language IN ('fr','ar','en')),
  status        TEXT DEFAULT 'active' CHECK (status IN ('active','paying','closed')),
  opened_at     TIMESTAMPTZ DEFAULT NOW(),
  closed_at     TIMESTAMPTZ
);

-- ── 7. COMMANDES ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id  UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id     UUID REFERENCES sessions(id) ON DELETE CASCADE,
  table_id       UUID REFERENCES tables(id) ON DELETE CASCADE,
  status         TEXT DEFAULT 'pending' CHECK (status IN ('pending','confirmed','preparing','ready','delivered')),
  payment_method TEXT CHECK (payment_method IN ('cash','card')),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending','paid')),
  subtotal       NUMERIC DEFAULT 0,
  tip_amount     NUMERIC DEFAULT 0,
  total_amount   NUMERIC DEFAULT 0,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── 8. LIGNES DE COMMANDE ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID REFERENCES orders(id) ON DELETE CASCADE,
  dish_id     UUID REFERENCES dishes(id),
  dish_name   TEXT NOT NULL,   -- snapshot au moment de la commande
  dish_price  NUMERIC NOT NULL, -- snapshot
  quantity    INT NOT NULL DEFAULT 1,
  note        TEXT,
  is_paid     BOOLEAN DEFAULT FALSE,
  paid_by     TEXT,            -- email ou nom du payeur
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── 9. APPELS SERVEUR ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS server_calls (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id    UUID REFERENCES sessions(id) ON DELETE CASCADE,
  table_id      UUID REFERENCES tables(id) ON DELETE CASCADE,
  reason        TEXT DEFAULT 'call' CHECK (reason IN ('call','payment_cash')),
  status        TEXT DEFAULT 'pending' CHECK (status IN ('pending','handled')),
  guest_name    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  handled_at    TIMESTAMPTZ
);

-- ── 10. RAPPORTS QUOTIDIENS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_reports (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id  UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  report_date    DATE NOT NULL,
  total_orders   INT DEFAULT 0,
  total_revenue  NUMERIC DEFAULT 0,
  card_revenue   NUMERIC DEFAULT 0,
  cash_revenue   NUMERIC DEFAULT 0,
  total_tips     NUMERIC DEFAULT 0,
  covers_count   INT DEFAULT 0,
  average_basket NUMERIC DEFAULT 0,
  anomaly_amount NUMERIC DEFAULT 0,
  status         TEXT DEFAULT 'ok' CHECK (status IN ('ok','anomaly')),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(restaurant_id, report_date)
);

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE restaurants   ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables        ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dishes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders        ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE server_calls  ENABLE ROW LEVEL SECURITY;

-- Lecture publique (client anonyme peut lire restaurant/menu)
CREATE POLICY "anon_read_restaurants"  ON restaurants  FOR SELECT TO anon USING (true);
CREATE POLICY "anon_read_tables"       ON tables       FOR SELECT TO anon USING (true);
CREATE POLICY "anon_read_categories"   ON categories   FOR SELECT TO anon USING (true);
CREATE POLICY "anon_read_dishes"       ON dishes       FOR SELECT TO anon USING (true);

-- Sessions : insert + select + update (le client crée sa propre session)
CREATE POLICY "anon_insert_sessions"   ON sessions FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_select_sessions"   ON sessions FOR SELECT TO anon USING (true);
CREATE POLICY "anon_update_sessions"   ON sessions FOR UPDATE TO anon USING (true);

-- Commandes
CREATE POLICY "anon_insert_orders"     ON orders FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_select_orders"     ON orders FOR SELECT TO anon USING (true);
CREATE POLICY "anon_update_orders"     ON orders FOR UPDATE TO anon USING (true);

-- Lignes de commande
CREATE POLICY "anon_insert_items"      ON order_items FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_select_items"      ON order_items FOR SELECT TO anon USING (true);
CREATE POLICY "anon_update_items"      ON order_items FOR UPDATE TO anon USING (true);

-- Appels serveur
CREATE POLICY "anon_insert_calls"      ON server_calls FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_select_calls"      ON server_calls FOR SELECT TO anon USING (true);
CREATE POLICY "anon_update_calls"      ON server_calls FOR UPDATE TO anon USING (true);

-- ── REALTIME ──────────────────────────────────────────────────────────────────
-- Activer le realtime sur les tables qui en ont besoin
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE server_calls;
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE tables;
