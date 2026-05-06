-- Migration 009: Fix manager name formatting + add Special Needs category
-- Run this in the Supabase SQL editor.

-- ============================================================
-- 1. Correct team_members names to two-part (First + Last) format
--    and fix the "فطاني" spelling (ط not ت)
-- ============================================================
UPDATE team_members SET full_name_en = 'Abdullah Fatani',    full_name_ar = 'عبدالله فطاني'    WHERE id = 'abdullah';
UPDATE team_members SET full_name_en = 'Basim Salamah',      full_name_ar = 'باسم سلامة'        WHERE id = 'basim';
UPDATE team_members SET full_name_en = 'Abdulaziz Alzahrani',full_name_ar = 'عبدالعزيز الزهراني' WHERE id = 'abdulaziz';
UPDATE team_members SET full_name_en = 'Hassan Fatani',      full_name_ar = 'حسن فطاني'         WHERE id = 'hassan';
UPDATE team_members SET full_name_en = 'Wissal Fatani',      full_name_ar = 'وصال فطاني'        WHERE id = 'wissal';
UPDATE team_members SET full_name_en = 'Amani Felfelan',     full_name_ar = 'أماني فلفلان'      WHERE id = 'amani';
UPDATE team_members SET full_name_en = 'Azza Mumena',        full_name_ar = 'عزه مؤمنه'         WHERE id = 'azza';

-- ============================================================
-- 2. Correct managers table display names (matched by current value)
--    These are the names shown in the dashboard navigation bar.
-- ============================================================
UPDATE managers SET full_name = 'Abdullah Fatani'    WHERE full_name = 'Abdullah Farooq Fatani';
UPDATE managers SET full_name = 'Basim Salamah'      WHERE full_name = 'Basim Osama Salamah';
UPDATE managers SET full_name = 'Abdulaziz Alzahrani'WHERE full_name = 'Abdulaziz Abdullah Alzahrani';
UPDATE managers SET full_name = 'Hassan Fatani'      WHERE full_name = 'Hassan Farooq Fatani';
UPDATE managers SET full_name = 'Wissal Fatani'      WHERE full_name = 'Wissal Farooq Fatani';
UPDATE managers SET full_name = 'Amani Felfelan'     WHERE full_name = 'Amani Hassan Felfelan';
UPDATE managers SET full_name = 'Azza Mumena'        WHERE full_name = 'Azza Hassan Mumena';

-- ============================================================
-- 3. Insert new "Special Needs Assistance" category
--    sort_order 15 (after other=14); available at all 3 locations
-- ============================================================
INSERT INTO categories (slug, name_ar, name_en, name_id, sort_order, location_slugs)
VALUES (
  'special_needs',
  'طلب مساعدة ذوي احتياجات خاصة',
  'Special Needs Assistance',
  'Bantuan Kebutuhan Khusus',
  15,
  NULL
)
ON CONFLICT (slug) DO NOTHING;
