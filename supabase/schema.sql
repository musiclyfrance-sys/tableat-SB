-- ============================================================
-- TABLEAT — Schéma base de données complet
-- Multi-tenant : chaque restaurant est isolé via restaurant_id
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. RESTAURANTS (le "tenant" central)
-- ============================================================
CREATE TABLE restaurants (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE, -- ex: "le-jardin-casablanca" → URL du menu
  description_fr  TEXT,
  description_ar  TEXT,
  description_en  TEXT,
  logo_url        TEXT,
  pack            SMALLINT NOT NULL DEFAULT 1 CHECK (pack IN (1, 2, 3)),
  status          TEXT NOT NULL DEFAULT 'trial' CHECK (status IN ('trial', 'active', 'inactive')),
  -- Pack 2+
  google_my_business_url TEXT,
  -- Pack 3
  primary_color   TEXT DEFAULT '#000000',
  secondary_color TEXT DEFAULT '#ffffff',
  -- Comptabilité
  tva_rate        NUMERIC(4,2) DEFAULT 10.00,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. USERS (staff restaurant : manager, serveur, cuisine)
-- ============================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('manager', 'serveur', 'cuisine')),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. TABLES (tables physiques du restaurant)
-- ============================================================
CREATE TABLE tables (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  internal_name TEXT NOT NULL, -- "Table 1", "Terrasse A" — jamais visible client
  qr_token      TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  status        TEXT NOT NULL DEFAULT 'libre' CHECK (status IN ('libre', 'commande_en_cours', 'servi_attente_paiement', 'cash_a_encaisser')),
  position_x    INTEGER DEFAULT 0, -- pour le plan de salle
  position_y    INTEGER DEFAULT 0,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. CATEGORIES (catégories du menu)
-- ============================================================
CREATE TABLE categories (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name_fr       TEXT NOT NULL,
  name_ar       TEXT,
  name_en       TEXT,
  display_order SMALLINT DEFAULT 0,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. DISHES (plats du menu)
-- ============================================================
CREATE TABLE dishes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name_fr         TEXT NOT NULL,
  name_ar         TEXT,
  name_en         TEXT,
  description_fr  TEXT,
  description_ar  TEXT,
  description_en  TEXT,
  price           NUMERIC(10,2) NOT NULL,
  image_url       TEXT,
  is_available    BOOLEAN DEFAULT TRUE,
  is_vegetarian   BOOLEAN DEFAULT FALSE,
  is_spicy        BOOLEAN DEFAULT FALSE,
  is_new          BOOLEAN DEFAULT FALSE, -- Pack 2 : badge "Nouveau"
  display_order   SMALLINT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 6. SESSIONS (session d'une table : 1 scan → 1 session)
-- ============================================================
CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id      UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  guest_name    TEXT NOT NULL,
  guest_email   TEXT NOT NULL,
  language      TEXT DEFAULT 'fr' CHECK (language IN ('fr', 'ar', 'en')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paying', 'closed')),
  opened_at     TIMESTAMPTZ DEFAULT NOW(),
  closed_at     TIMESTAMPTZ
);

-- ============================================================
-- 7. ORDERS (commandes passées dans une session)
-- ============================================================
CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  table_id        UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
                    'pending',       -- reçue, en attente confirmation
                    'confirmed',     -- confirmée par le manager/serveur
                    'preparing',     -- en préparation (cuisine)
                    'ready',         -- prête (signal cuisine → serveur)
                    'delivered'      -- livrée à la table
                  )),
  payment_method  TEXT CHECK (payment_method IN ('cash', 'card')),
  payment_status  TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  subtotal        NUMERIC(10,2) DEFAULT 0,
  tip_amount      NUMERIC(10,2) DEFAULT 0,
  tip_percent     NUMERIC(5,2) DEFAULT 0,
  total_amount    NUMERIC(10,2) DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 8. ORDER ITEMS (plats dans une commande)
-- ============================================================
CREATE TABLE order_items (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id      UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  dish_id       UUID NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  dish_name     TEXT NOT NULL, -- copie du nom au moment de la commande
  dish_price    NUMERIC(10,2) NOT NULL, -- copie du prix au moment de la commande
  quantity      SMALLINT NOT NULL DEFAULT 1,
  note          TEXT, -- ex: "sans harissa"
  -- Bill split : email du convive qui paye cet article
  paid_by_email TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 9. SERVER CALLS (appels serveur depuis la table)
-- ============================================================
CREATE TABLE server_calls (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id    UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  table_id      UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  reason        TEXT NOT NULL CHECK (reason IN (
                  'call',          -- "Appeler le serveur"
                  'payment_cash'   -- "Payer en cash"
                )),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'handled')),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  handled_at    TIMESTAMPTZ
);

-- ============================================================
-- 10. DAILY REPORTS (rapport de caisse quotidien 23h59)
-- ============================================================
CREATE TABLE daily_reports (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id     UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  report_date       DATE NOT NULL,
  total_orders      INTEGER DEFAULT 0,
  total_revenue     NUMERIC(10,2) DEFAULT 0,
  card_revenue      NUMERIC(10,2) DEFAULT 0,
  cash_revenue      NUMERIC(10,2) DEFAULT 0,
  total_tips        NUMERIC(10,2) DEFAULT 0,
  covers_count      INTEGER DEFAULT 0,
  average_basket    NUMERIC(10,2) DEFAULT 0,
  anomaly_amount    NUMERIC(10,2) DEFAULT 0,
  status            TEXT DEFAULT 'ok' CHECK (status IN ('ok', 'anomaly')),
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(restaurant_id, report_date)
);

-- ============================================================
-- INDEX (pour la performance)
-- ============================================================
CREATE INDEX idx_tables_restaurant      ON tables(restaurant_id);
CREATE INDEX idx_tables_qr_token        ON tables(qr_token);
CREATE INDEX idx_dishes_restaurant      ON dishes(restaurant_id);
CREATE INDEX idx_dishes_category        ON dishes(category_id);
CREATE INDEX idx_sessions_table         ON sessions(table_id);
CREATE INDEX idx_sessions_status        ON sessions(status);
CREATE INDEX idx_orders_session         ON orders(session_id);
CREATE INDEX idx_orders_restaurant      ON orders(restaurant_id);
CREATE INDEX idx_orders_status          ON orders(status);
CREATE INDEX idx_order_items_order      ON order_items(order_id);
CREATE INDEX idx_server_calls_status    ON server_calls(status);
CREATE INDEX idx_server_calls_restaurant ON server_calls(restaurant_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) — chaque restaurant voit SEULEMENT ses données
-- ============================================================
ALTER TABLE restaurants    ENABLE ROW LEVEL SECURITY;
ALTER TABLE users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables         ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dishes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders         ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE server_calls   ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports  ENABLE ROW LEVEL SECURITY;

-- Staff restaurant : voit uniquement les données de son restaurant
CREATE POLICY "staff_own_restaurant" ON restaurants
  FOR ALL USING (
    id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_tables" ON tables
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_categories" ON categories
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_dishes" ON dishes
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_sessions" ON sessions
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_orders" ON orders
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_order_items" ON order_items
  FOR ALL USING (
    order_id IN (
      SELECT id FROM orders WHERE restaurant_id IN (
        SELECT restaurant_id FROM users WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "staff_own_server_calls" ON server_calls
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "staff_own_daily_reports" ON daily_reports
  FOR ALL USING (
    restaurant_id IN (SELECT restaurant_id FROM users WHERE id = auth.uid())
  );

-- Clients (anonymes) : peuvent lire le menu et créer des commandes/sessions
CREATE POLICY "public_read_categories" ON categories
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "public_read_dishes" ON dishes
  FOR SELECT USING (is_available = TRUE);

CREATE POLICY "public_read_tables" ON tables
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "public_insert_sessions" ON sessions
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "public_read_own_session" ON sessions
  FOR SELECT USING (TRUE);

CREATE POLICY "public_insert_orders" ON orders
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "public_read_own_orders" ON orders
  FOR SELECT USING (TRUE);

CREATE POLICY "public_insert_order_items" ON order_items
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "public_insert_server_calls" ON server_calls
  FOR INSERT WITH CHECK (TRUE);

-- ============================================================
-- FUNCTION : mise à jour automatique du champ updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_restaurants_updated_at
  BEFORE UPDATE ON restaurants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_dishes_updated_at
  BEFORE UPDATE ON dishes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

