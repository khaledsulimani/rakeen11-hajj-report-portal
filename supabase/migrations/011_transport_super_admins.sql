-- Migration 011: Transport category, super-admin flags, Rawad Khayyat, Alaa Nakhal
-- Run this in the Supabase SQL editor.

-- ============================================================
-- 1. Add "النقل والتصعيد" (Transport & Escalation) category
--    Available at all locations (location_slugs = NULL)
-- ============================================================
INSERT INTO categories (slug, name_ar, name_en, name_id, sort_order, location_slugs)
VALUES (
  'transport',
  'النقل والتصعيد',
  'Transport & Escalation',
  'Transportasi & Eskalasi',
  16,
  NULL
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- 2. Promote Khalid to super admin in team_members
-- ============================================================
UPDATE team_members
SET is_global = true,
    role_title_en = 'Tech Engineer & Super Admin',
    role_title_ar = 'مهندس تقني - مشرف عام'
WHERE id = 'khaled';

-- ============================================================
-- 3. Add "patients" to Azza's category_slugs
-- ============================================================
UPDATE team_members
SET category_slugs = ARRAY['deaths', 'patients']
WHERE id = 'azza';

-- ============================================================
-- 4. Insert Rawad Khayyat as super admin in team_members
-- ============================================================
INSERT INTO team_members (id, full_name_en, full_name_ar, role_title_en, role_title_ar, is_global, location_slugs, category_slugs)
VALUES (
  'rawad',
  'Rawad Khayyat',
  'رواد خياط',
  'Operations Manager & Super Admin',
  'مدير العمليات - مشرف عام',
  true,
  '{}',
  '{}'
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 5. Insert Alaa Nakhal as transport specialist in team_members
-- ============================================================
INSERT INTO team_members (id, full_name_en, full_name_ar, role_title_en, role_title_ar, is_global, location_slugs, category_slugs)
VALUES (
  'alaa',
  'Alaa Nakhal',
  'علاء نخال',
  'Transport & Escalation Specialist',
  'أخصائي النقل والتصعيد',
  false,
  '{}',
  ARRAY['transport']
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 6. Update Khalid's full_name in managers table to Arabic
--    (in case it still holds the English or old Arabic value)
-- ============================================================
UPDATE managers
SET full_name = 'خالد سليماني',
    role_title = 'مهندس تقني - مشرف عام'
WHERE full_name IN ('Khaled Sulaimani', 'خالد السليماني', 'خالد سليماني');

-- ============================================================
-- Verify
-- ============================================================
SELECT id, full_name FROM managers ORDER BY full_name;
SELECT id, full_name_ar, is_global, category_slugs FROM team_members ORDER BY id;
