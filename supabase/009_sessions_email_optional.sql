-- ============================================================
-- TABLEAT — Migration 009 : email client optionnel
-- ============================================================
-- Contexte : retour terrain (restaurateur pro).
-- L'écran d'identification initial devient trop friction : prénom seul suffit.
-- L'email est désormais collecté en option APRÈS le paiement, pour recevoir
-- la facture par mail depuis l'écran de confirmation.
--
-- Ce changement est strictement additif côté data :
--   - les sessions existantes gardent leur email (non-null)
--   - les nouvelles sessions peuvent être créées sans email
--   - l'email peut être renseigné plus tard via UPDATE
-- ============================================================

-- Rendre guest_email nullable
ALTER TABLE sessions ALTER COLUMN guest_email DROP NOT NULL;

-- Normaliser les chaînes vides éventuelles en NULL (cohérence)
UPDATE sessions SET guest_email = NULL WHERE guest_email = '';
