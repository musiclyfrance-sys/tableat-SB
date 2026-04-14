-- ============================================================
-- Fix : permettre à l'utilisateur anonyme de mettre à jour
-- le statut des tables (nécessaire pour le flux client)
-- ============================================================

-- Policy anon UPDATE sur tables (pour mettre à jour le statut)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'tables' AND policyname = 'anon_update_tables'
  ) THEN
    CREATE POLICY "anon_update_tables" ON tables
      FOR UPDATE TO anon
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- S'assurer que authenticated peut aussi UPDATE les tables
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'tables' AND policyname = 'authenticated_update_tables'
  ) THEN
    CREATE POLICY "authenticated_update_tables" ON tables
      FOR UPDATE TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- Policy authenticated sur server_calls (pour le polling du serveur)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'server_calls' AND policyname = 'authenticated_all_calls'
  ) THEN
    CREATE POLICY "authenticated_all_calls" ON server_calls
      FOR ALL TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;
