-- ============================================================
-- TABLEAT — Seed data : restaurant test + menu marocain
-- À exécuter APRÈS 001_schema.sql
-- ============================================================

-- ── Restaurant test ───────────────────────────────────────────────────────────
INSERT INTO restaurants (
  id, name, slug,
  description_fr, description_ar, description_en,
  pack, status, primary_color, secondary_color,
  bg_type, bg_value
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Mon Restaurant',
  'demo',
  'Restaurant traditionnel marocain au cœur de Casablanca.',
  'مطعم مغربي تقليدي في قلب الدار البيضاء.',
  'Traditional Moroccan restaurant in the heart of Casablanca.',
  1,
  'active',
  '#C84B31',
  '#111828',
  'color',
  '#111828'
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description_fr = EXCLUDED.description_fr,
  updated_at = NOW();

-- ── Tables (12 tables avec qr_token lisible) ──────────────────────────────────
INSERT INTO tables (restaurant_id, internal_name, qr_token) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Table 1',  'table-1'),
  ('00000000-0000-0000-0000-000000000001', 'Table 2',  'table-2'),
  ('00000000-0000-0000-0000-000000000001', 'Table 3',  'table-3'),
  ('00000000-0000-0000-0000-000000000001', 'Table 4',  'table-4'),
  ('00000000-0000-0000-0000-000000000001', 'Table 5',  'table-5'),
  ('00000000-0000-0000-0000-000000000001', 'Table 6',  'table-6'),
  ('00000000-0000-0000-0000-000000000001', 'Table 7',  'table-7'),
  ('00000000-0000-0000-0000-000000000001', 'Table 8',  'table-8'),
  ('00000000-0000-0000-0000-000000000001', 'Table 9',  'table-9'),
  ('00000000-0000-0000-0000-000000000001', 'Table 10', 'table-10'),
  ('00000000-0000-0000-0000-000000000001', 'Terrasse 1','terrasse-1'),
  ('00000000-0000-0000-0000-000000000001', 'Bar',       'bar-1')
ON CONFLICT (qr_token) DO NOTHING;

-- ── Catégories ────────────────────────────────────────────────────────────────
INSERT INTO categories (id, restaurant_id, name_fr, name_ar, name_en, emoji, display_order) VALUES
  ('cat-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Entrées',   'المقبلات',    'Starters',  '🥗', 1),
  ('cat-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Plats',     'الأطباق',     'Main',      '🍽️', 2),
  ('cat-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Desserts',  'الحلويات',    'Desserts',  '🍯', 3),
  ('cat-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Boissons',  'المشروبات',   'Drinks',    '🫖', 4)
ON CONFLICT (id) DO NOTHING;

-- ── Plats ─────────────────────────────────────────────────────────────────────
INSERT INTO dishes (
  restaurant_id, category_id,
  name_fr, name_ar, name_en,
  description_fr,
  price, is_available, is_vegetarian, is_spicy, is_new, display_order
) VALUES

-- Entrées
('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000001',
 'Harira', 'حريرة', 'Harira',
 'Soupe traditionnelle marocaine aux tomates, lentilles et pois chiches, parfumée au cumin et à la coriandre.',
 35, true, true, false, false, 1),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000001',
 'Briouates au fromage', 'بريوات بالجبن', 'Cheese Briouates',
 'Feuilletés croustillants farcis au fromage frais et aux herbes, frits à la perfection.',
 55, true, true, false, true, 2),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000001',
 'Zaalouk', 'زعلوك', 'Zaalouk',
 'Caviar d''aubergines fumées à l''huile d''olive, ail et épices. Servi avec pain khobz.',
 45, true, true, false, false, 3),

-- Plats
('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000002',
 'Couscous Royal', 'كسكس ملكي', 'Royal Couscous',
 'Couscous maison à la vapeur, sept légumes, agneau confit, merguez et kefta. La recette de grand-mère.',
 145, true, false, false, false, 1),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000002',
 'Tajine Agneau Pruneaux', 'طاجن لحم الضأن بالبرقوق', 'Lamb & Prune Tagine',
 'Épaule d''agneau confite aux pruneaux, amandes grillées et sésame. Cuit 3h en tajine traditionnel.',
 135, true, false, false, false, 2),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000002',
 'Tajine Légumes Charmoula', 'طاجن خضار شرمولة', 'Vegetable Tagine',
 'Légumes de saison marinés à la charmoula, olives et citron confit. 100% végétarien.',
 95, true, true, false, false, 3),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000002',
 'Pastilla au Poulet', 'بسطيلة بالدجاج', 'Chicken Pastilla',
 'Feuilleté croustillant au poulet, amandes, oignons caramélisés et cannelle. Spécialité Fassie.',
 115, true, false, false, true, 4),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000002',
 'Méchoui d''Agneau', 'مشوي الضأن', 'Roasted Lamb',
 'Agneau entier rôti au four traditionnellement, sel de cumin. Portions généreuses.',
 165, false, false, true, false, 5),

-- Desserts
('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000003',
 'Cornes de Gazelle', 'قرون الغزال', 'Gazelle Horns',
 'Pâtisseries fines à la pâte d''amandes parfumée à la fleur d''oranger, enrobées de sucre glace.',
 45, true, true, false, false, 1),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000003',
 'Chebakia au Miel', 'شباكية بالعسل', 'Honey Chebakia',
 'Gâteaux en forme de fleur, frits et trempés dans le miel, parsemés de graines de sésame.',
 40, true, true, false, false, 2),

-- Boissons
('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000004',
 'Thé à la Menthe', 'أتاي بالنعناع', 'Mint Tea',
 'Thé vert gunpowder infusé à la menthe fraîche et sucre à volonté. Servi en théière.',
 25, true, true, false, false, 1),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000004',
 'Jus d''Orange Frais', 'عصير البرتقال', 'Fresh Orange Juice',
 'Oranges pressées à la commande, 100% naturel sans sucre ajouté.',
 30, true, true, false, false, 2),

('00000000-0000-0000-0000-000000000001', 'cat-0000-0000-0000-000000000004',
 'Eau Minérale Sidi Ali', 'ماء معدني سيدي علي', 'Sidi Ali Water',
 'Bouteille 50cl ou 1L.',
 15, true, true, false, false, 3);
