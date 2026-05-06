-- Migration 008: Add new categories (deaths, patients) and Azza team member
-- Run this in the Supabase SQL editor BEFORE running scripts/add-azza.ts

-- ============================================================
-- 1. Push existing "other" to sort_order 14 to make room
-- ============================================================
UPDATE categories SET sort_order = 14 WHERE slug = 'other';

-- ============================================================
-- 2. Insert new shared categories (available in all 3 locations)
-- ============================================================
INSERT INTO categories (slug, name_ar, name_en, name_id, sort_order, location_slugs)
VALUES
  ('deaths',   'الوفيات', 'Deaths',   'Kematian', 12, NULL),
  ('patients', 'المرضى',  'Patients', 'Pasien',   13, NULL)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- 3. Add Azza as a team member (action tag lookup — NOT an auth user)
--    Run scripts/add-azza.ts separately to create her auth account.
-- ============================================================
INSERT INTO team_members (
  id,
  full_name_en,
  full_name_ar,
  role_title_en,
  role_title_ar,
  is_global,
  location_slugs,
  category_slugs
)
VALUES (
  'azza',
  'Azza Mumena',
  'عزه مؤمنه',
  'Deaths & Patients Specialist',
  'أخصائية الوفيات والمرضى',
  false,
  '{}',
  ARRAY['deaths']
)
ON CONFLICT (id) DO NOTHING;
