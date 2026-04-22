-- ============================================================
-- TABLEAT — Migration 010 : statut par plat (kitchen per-item)
-- ============================================================
-- Contexte : retour terrain (restaurateur pro).
-- Avant : toute la commande passe d'un statut à l'autre en bloc.
--         Si l'entrée est prête mais le plat principal encore en cuisson,
--         impossible d'envoyer l'entrée au client sans attendre le plat.
--
-- Après : chaque ligne (order_items) a son propre statut.
--         Le chef coche au fur et à mesure. Le serveur voit "entrée prête"
--         pour la table 5 même si le plat est encore "preparing".
--         Le statut de la commande globale (orders.status) est recalculé
--         automatiquement = min(statuts des items) :
--           - au moins un item "confirmed"   → order = confirmed
--           - aucun confirmed, ≥1 preparing  → order = preparing
--           - aucun preparing, ≥1 ready      → order = ready
--           - tous delivered                 → order = delivered
--
-- Compatibilité : 100% rétrocompat.
--   - Les composants existants qui lisent orders.status continuent de fonctionner.
--   - L'analytics et les filtres par statut de commande restent valides.
--   - Le backfill aligne les items existants sur le statut de leur commande.
--
-- Rien n'est cassé côté paiement : is_paid reste indépendant du statut cuisine.
-- ============================================================

-- ── 1. Ajout colonne status sur order_items ──────────────────────────────────
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'confirmed'
  CHECK (status IN ('pending','confirmed','preparing','ready','delivered'));

-- ── 2. Backfill : aligner chaque item sur le statut de sa commande ───────────
UPDATE order_items oi
   SET status = o.status
  FROM orders o
 WHERE oi.order_id = o.id
   AND oi.status = 'confirmed'        -- ne touche que les lignes nouvellement créées (default)
   AND o.status IS NOT NULL;

-- ── 3. Index pour les agrégations cuisine/serveur ────────────────────────────
CREATE INDEX IF NOT EXISTS idx_order_items_order_status
  ON order_items(order_id, status);

CREATE INDEX IF NOT EXISTS idx_order_items_status
  ON order_items(status)
  WHERE status IN ('confirmed','preparing','ready');

-- ── 4. Fonction d'agrégat : recalculer orders.status depuis ses items ────────
-- Rang ordinal : pending=0, confirmed=1, preparing=2, ready=3, delivered=4
-- Le statut global = min(rangs) = "l'item le plus en retard gagne".
CREATE OR REPLACE FUNCTION recalc_order_status_from_items(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_status TEXT;
BEGIN
  SELECT CASE MIN(
           CASE status
             WHEN 'pending'    THEN 0
             WHEN 'confirmed'  THEN 1
             WHEN 'preparing'  THEN 2
             WHEN 'ready'      THEN 3
             WHEN 'delivered'  THEN 4
           END
         )
         WHEN 0 THEN 'pending'
         WHEN 1 THEN 'confirmed'
         WHEN 2 THEN 'preparing'
         WHEN 3 THEN 'ready'
         WHEN 4 THEN 'delivered'
       END
    INTO v_new_status
    FROM order_items
   WHERE order_id = p_order_id;

  -- Aucun item (cas edge : tous supprimés) → on ne touche pas orders.status
  IF v_new_status IS NULL THEN
    RETURN;
  END IF;

  UPDATE orders
     SET status     = v_new_status,
         updated_at = NOW()
   WHERE id = p_order_id
     AND status IS DISTINCT FROM v_new_status;
END;
$$;

-- ── 5. Trigger : à chaque INSERT/UPDATE/DELETE d'item, on recalcule ──────────
CREATE OR REPLACE FUNCTION trg_order_items_recalc_order_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM recalc_order_status_from_items(OLD.order_id);
    RETURN OLD;
  END IF;

  -- INSERT ou UPDATE
  PERFORM recalc_order_status_from_items(NEW.order_id);

  -- Si l'UPDATE change d'order_id (très rare mais safe), recalculer l'ancien aussi
  IF TG_OP = 'UPDATE' AND NEW.order_id IS DISTINCT FROM OLD.order_id THEN
    PERFORM recalc_order_status_from_items(OLD.order_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_items_recalc_order_status ON order_items;
CREATE TRIGGER order_items_recalc_order_status
AFTER INSERT OR UPDATE OF status OR DELETE
ON order_items
FOR EACH ROW
EXECUTE FUNCTION trg_order_items_recalc_order_status();

-- ── 6. Normalisation finale : recalculer toutes les commandes existantes ─────
-- (Safe-guard : si des ordres ont été manuellement désynchronisés, on réaligne.)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT DISTINCT order_id FROM order_items LOOP
    PERFORM recalc_order_status_from_items(r.order_id);
  END LOOP;
END $$;
