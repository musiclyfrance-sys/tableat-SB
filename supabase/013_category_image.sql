-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 013 : Photos de section
-- ─────────────────────────────────────────────────────────────────────────────
--
-- Ajoute une colonne `image_url` sur la table categories. Permet au manager
-- d'uploader une photo de section (en remplacement ou en complément de l'emoji).
-- Les photos sont utilisées côté client pour l'écran "choix de section" plein
-- écran qui s'affiche juste après la saisie du prénom.
--
-- Idempotent : utilise IF NOT EXISTS.
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS image_url text;

-- Index léger pour filtrer rapidement les sections avec photo (utile côté client
-- si on veut n'afficher que les sections qui ont une image). Partial index
-- pour ne pas indexer les NULL.
CREATE INDEX IF NOT EXISTS categories_image_url_idx
  ON public.categories (id)
  WHERE image_url IS NOT NULL;

COMMENT ON COLUMN public.categories.image_url IS
  'URL publique Supabase Storage (bucket menu-photos) de la photo de section. NULL si pas de photo — dans ce cas, côté client on utilise un gradient de fallback.';
