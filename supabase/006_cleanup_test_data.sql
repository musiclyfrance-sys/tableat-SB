-- ============================================================
-- TABLEAT — Nettoyage des données de test
-- À exécuter UNE SEULE FOIS manuellement dans Supabase SQL Editor
-- ============================================================
-- Ce script marque comme fermées toutes les sessions et
-- comme payées toutes les commandes antérieures à aujourd'hui.
-- Utile pour repartir d'un état propre après la phase de développement.
-- ============================================================

BEGIN;

-- 1. Fermer toutes les sessions actives créées avant aujourd'hui
UPDATE sessions
SET
  status     = 'closed',
  closed_at  = NOW()
WHERE
  status    = 'active'
  AND created_at < CURRENT_DATE::timestamptz;

-- 2. Marquer comme payées toutes les commandes en attente de paiement
--    liées aux sessions maintenant fermées (ou sans session active)
UPDATE orders
SET
  payment_status = 'paid',
  status         = 'delivered',
  updated_at     = NOW()
WHERE
  payment_status = 'pending'
  AND created_at < CURRENT_DATE::timestamptz;

-- 3. Marquer les server_calls non traités comme handled
UPDATE server_calls
SET
  status     = 'handled',
  handled_at = NOW()
WHERE
  status     = 'pending'
  AND created_at < CURRENT_DATE::timestamptz;

-- 4. Remettre toutes les tables en statut 'libre'
--    (elles seront re-passées en 'commande_en_cours' dès la prochaine commande réelle)
UPDATE tables
SET status = 'libre'
WHERE status != 'libre';

COMMIT;

-- Vérification : affiche le résumé après nettoyage
SELECT
  (SELECT COUNT(*) FROM sessions  WHERE status = 'closed'  AND closed_at >= CURRENT_DATE)  AS sessions_fermées_aujourd_hui,
  (SELECT COUNT(*) FROM orders    WHERE payment_status = 'paid' AND updated_at >= CURRENT_DATE) AS commandes_soldées_aujourd_hui,
  (SELECT COUNT(*) FROM tables    WHERE status = 'libre')                                       AS tables_libres;
