-- ============================================================
-- TABLEAT — Fix RLS : order_items + sessions lisibles par les authentifiés
-- À exécuter UNE SEULE FOIS dans Supabase SQL Editor (projet PRODUCTION)
-- ============================================================
-- Problème : les vues Cuisine et Manager ne voient pas les plats
--            car les utilisateurs authentifiés (managers, serveurs, cuisiniers)
--            n'ont pas de politique SELECT sur order_items et sessions.
-- ============================================================

-- 1. order_items : lecture pour les authentifiés (managers/serveurs/cuisine)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'order_items'
      AND policyname = 'authenticated_select_order_items'
  ) THEN
    CREATE POLICY authenticated_select_order_items
      ON order_items FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- 2. order_items : lecture pour les anonymes (clients via menu)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'order_items'
      AND policyname = 'anon_select_order_items'
  ) THEN
    CREATE POLICY anon_select_order_items
      ON order_items FOR SELECT
      TO anon
      USING (true);
  END IF;
END $$;

-- 3. sessions : lecture pour les authentifiés (pour afficher guest_name dans le dashboard)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'sessions'
      AND policyname = 'authenticated_select_sessions'
  ) THEN
    CREATE POLICY authenticated_select_sessions
      ON sessions FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- 4. sessions : UPDATE pour les authentifiés (fermeture de session côté dashboard)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'sessions'
      AND policyname = 'authenticated_update_sessions'
  ) THEN
    CREATE POLICY authenticated_update_sessions
      ON sessions FOR UPDATE
      TO authenticated
      USING (true);
  END IF;
END $$;

-- Vérification
SELECT schemaname, tablename, policyname, roles, cmd
FROM pg_policies
WHERE tablename IN ('order_items', 'sessions')
ORDER BY tablename, policyname;
