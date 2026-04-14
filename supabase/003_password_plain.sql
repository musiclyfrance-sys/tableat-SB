-- Ajoute le stockage du mot de passe en clair pour l'admin
-- À exécuter dans Supabase > SQL Editor
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_plain TEXT;
