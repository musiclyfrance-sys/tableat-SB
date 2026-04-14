-- ============================================================
-- TABLEAT — Fix RLS (syntaxe correcte PostgreSQL)
-- Colle ce contenu dans Supabase SQL Editor → Run
-- ============================================================
-- PostgreSQL ne supporte pas "CREATE POLICY IF NOT EXISTS"
-- On utilise DROP POLICY IF EXISTS + CREATE POLICY
-- ============================================================

-- 1. order_items : SELECT pour utilisateurs authentifiés (managers/serveurs/cuisine)
DROP POLICY IF EXISTS authenticated_select_order_items ON order_items;
CREATE POLICY authenticated_select_order_items
  ON order_items FOR SELECT TO authenticated USING (true);

-- 2. order_items : SELECT pour anonymes (clients via menu)
DROP POLICY IF EXISTS anon_select_order_items ON order_items;
CREATE POLICY anon_select_order_items
  ON order_items FOR SELECT TO anon USING (true);

-- 3. order_items : INSERT pour anonymes (les clients passent leurs commandes)
DROP POLICY IF EXISTS anon_insert_order_items ON order_items;
CREATE POLICY anon_insert_order_items
  ON order_items FOR INSERT TO anon WITH CHECK (true);

-- 4. order_items : UPDATE pour authentifiés (mark is_paid)
DROP POLICY IF EXISTS authenticated_update_order_items ON order_items;
CREATE POLICY authenticated_update_order_items
  ON order_items FOR UPDATE TO authenticated USING (true);

-- 5. sessions : SELECT pour authentifiés (afficher guest_name dans dashboard)
DROP POLICY IF EXISTS authenticated_select_sessions ON sessions;
CREATE POLICY authenticated_select_sessions
  ON sessions FOR SELECT TO authenticated USING (true);

-- 6. sessions : SELECT pour anonymes (valider session dans MenuClient)
DROP POLICY IF EXISTS anon_select_sessions ON sessions;
CREATE POLICY anon_select_sessions
  ON sessions FOR SELECT TO anon USING (true);

-- 7. sessions : UPDATE pour authentifiés (fermeture session depuis dashboard)
DROP POLICY IF EXISTS authenticated_update_sessions ON sessions;
CREATE POLICY authenticated_update_sessions
  ON sessions FOR UPDATE TO authenticated USING (true);

-- ============================================================
-- Vérification finale
-- ============================================================
SELECT tablename, policyname, roles, cmd
FROM pg_policies
WHERE tablename IN ('order_items', 'sessions')
ORDER BY tablename, policyname;
