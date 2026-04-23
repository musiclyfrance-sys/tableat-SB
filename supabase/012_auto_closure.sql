-- ============================================================
-- TABLEAT — Migration 012 : Horaires restaurant + clôture automatique
--
-- Ajoute :
--   - restaurants.opening_time / closing_time / timezone / auto_closure_enabled
--   - Nouvelle table daily_closures : snapshot riche généré automatiquement
--     à la fermeture du restaurant (par Vercel Cron via /api/cron/daily-closure)
--
-- ⚠️ Cette migration est IDEMPOTENTE : on peut la re-jouer sans casser les données.
-- ============================================================

-- ── 1. Ajouter les horaires au restaurant ─────────────────────────────────────

ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS opening_time          TIME        DEFAULT '10:00',
  ADD COLUMN IF NOT EXISTS closing_time          TIME        DEFAULT '23:00',
  ADD COLUMN IF NOT EXISTS timezone              TEXT        DEFAULT 'Africa/Casablanca',
  ADD COLUMN IF NOT EXISTS auto_closure_enabled  BOOLEAN     DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS last_auto_closure_at  TIMESTAMPTZ;

COMMENT ON COLUMN restaurants.opening_time         IS 'Heure d''ouverture locale (info affichage, pas utilisée pour la clôture)';
COMMENT ON COLUMN restaurants.closing_time         IS 'Heure de fermeture locale — le cron lance la clôture à cette heure dans le fuseau configuré';
COMMENT ON COLUMN restaurants.timezone             IS 'Fuseau IANA. Maroc = Africa/Casablanca';
COMMENT ON COLUMN restaurants.auto_closure_enabled IS 'Permet de désactiver la clôture auto pour un restau (maintenance, tests...)';
COMMENT ON COLUMN restaurants.last_auto_closure_at IS 'Dernière exécution réussie du cron de clôture — évite les doubles clôtures';

-- ── 2. Table daily_closures : snapshot des clôtures automatiques ──────────────

CREATE TABLE IF NOT EXISTS daily_closures (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id         UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  -- Date métier (= date dans le fuseau local du restau)
  business_date         DATE        NOT NULL,
  -- Quand le cron a tourné (UTC en DB, affichage local côté UI)
  closed_at             TIMESTAMPTZ DEFAULT NOW(),

  -- ── Ce qu'on a encaissé (orders.payment_status='paid') ──────────────────
  card_collected        NUMERIC     DEFAULT 0,    -- payment_method='card'
  cash_collected        NUMERIC     DEFAULT 0,    -- payment_method='cash'
  total_collected       NUMERIC     DEFAULT 0,    -- carte + cash
  tips_total            NUMERIC     DEFAULT 0,
  tips_card             NUMERIC     DEFAULT 0,
  tips_cash             NUMERIC     DEFAULT 0,

  -- ── Ce qui aurait dû être encaissé (sommes commandes du jour) ───────────
  expected_revenue      NUMERIC     DEFAULT 0,    -- somme toutes orders du jour
  orders_count          INT         DEFAULT 0,
  covers_count          INT         DEFAULT 0,    -- nb sessions distinctes

  -- ── Pertes (tables libérées sans paiement) ──────────────────────────────
  write_off_amount      NUMERIC     DEFAULT 0,    -- orders.payment_method=null mais paid=true

  -- ── Écart (expected - collected - write_off) ────────────────────────────
  -- Idéalement 0. Si > 0 : commandes non payées et non libérées (anomalie).
  discrepancy           NUMERIC     DEFAULT 0,
  is_balanced           BOOLEAN     DEFAULT TRUE, -- |discrepancy| < 5 MAD

  -- ── Détails stockés en JSON pour le PDF / export ────────────────────────
  -- { orders: [{id, table, amount, method, created_at}], unpaid: [...] }
  snapshot_data         JSONB       DEFAULT '{}'::jsonb,

  -- Notes manager (annotations a posteriori, ex : "casse verre 120 MAD")
  manager_notes         TEXT,

  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(restaurant_id, business_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_closures_restaurant_date
  ON daily_closures(restaurant_id, business_date DESC);

COMMENT ON TABLE  daily_closures IS 'Clôture automatique quotidienne : snapshot riche pour rapprochement caisse';
COMMENT ON COLUMN daily_closures.business_date    IS 'Date locale du service. Cloture du 23 avril = jour vendredi 23 avril.';
COMMENT ON COLUMN daily_closures.discrepancy      IS 'Écart caisse. >0 = manque à gagner non identifié, <0 = sur-encaissement';
COMMENT ON COLUMN daily_closures.is_balanced      IS 'True si |discrepancy| < 5 MAD. Sinon le manager doit investiguer.';
COMMENT ON COLUMN daily_closures.snapshot_data    IS 'JSON détaillé pour reconstruire le PDF sans ré-agréger les orders (pratique si une commande est modifiée après coup)';

-- Trigger updated_at auto
CREATE OR REPLACE FUNCTION trg_daily_closures_touch() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS daily_closures_touch ON daily_closures;
CREATE TRIGGER daily_closures_touch
  BEFORE UPDATE ON daily_closures
  FOR EACH ROW EXECUTE FUNCTION trg_daily_closures_touch();

-- ── 3. RLS ───────────────────────────────────────────────────────────────────
-- Tout le service cron passe par le service-role → bypass RLS.
-- On active quand même RLS + une policy lecture pour les managers connectés.

ALTER TABLE daily_closures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_read_closures" ON daily_closures;
CREATE POLICY "auth_read_closures"
  ON daily_closures FOR SELECT
  TO authenticated
  USING (
    restaurant_id IN (
      SELECT restaurant_id FROM users WHERE email = (auth.jwt() ->> 'email')
    )
  );

-- ── 4. Realtime (optionnel — affichage live dans la page Comptabilité) ───────
-- Idempotent : vérifie d'abord que la table n'est pas déjà dans la publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'daily_closures'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE daily_closures;
  END IF;
END $$;
