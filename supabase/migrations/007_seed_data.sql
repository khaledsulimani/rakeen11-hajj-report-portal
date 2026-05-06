-- Migration 007: Seed data
-- Inserts the 3 locations, 14 categories, and 8 team members.
-- NOTE: Manager Supabase Auth accounts must be created separately via
--       the Supabase dashboard or via `scripts/create-managers.ts`.
--       Default password for all managers: 123456

-- ============================================================
-- LOCATIONS
-- ============================================================
INSERT INTO locations (slug, name_ar, name_en, name_id, field_schema) VALUES
  ('makkah', 'سكن مكة',  'Makkah Accommodation', 'Akomodasi Mekah', 'makkah'),
  ('arafat', 'عرفة',     'Arafat',               'Arafah',          'tent'),
  ('mina',   'منى',      'Mina',                 'Mina',            'tent');

-- ============================================================
-- CATEGORIES
-- location_slugs = NULL  → available for all 3 locations
-- location_slugs = ARRAY['makkah']           → Makkah only
-- location_slugs = ARRAY['arafat', 'mina']   → Arafat & Mina only
-- ============================================================
INSERT INTO categories (slug, name_ar, name_en, name_id, sort_order, location_slugs) VALUES
  -- Makkah only
  ('room',              'الغرفة',                      'Room',                     'Kamar',                    1,  ARRAY['makkah']),
  ('elevator',          'المصعد',                      'Elevator',                 'Lift',                     2,  ARRAY['makkah']),
  ('overcrowding_room', 'وجود تكدس في الغرفة',         'Overcrowding in Room',     'Kepadatan di Kamar',       3,  ARRAY['makkah']),
  -- Arafat & Mina only
  ('tent',              'الخيمة',                      'Tent',                     'Tenda',                    1,  ARRAY['arafat', 'mina']),
  ('overcrowding_tent', 'وجود تكدس في الخيمة',         'Overcrowding in Tent',     'Kepadatan di Tenda',       2,  ARRAY['arafat', 'mina']),
  -- Shared (all 3 locations)
  ('bathrooms',         'الحمامات',                    'Bathrooms',                'Kamar Mandi',              4,  NULL),
  ('electrical_fault',  'عطل كهربائي',                 'Electrical Fault',         'Gangguan Listrik',         5,  NULL),
  ('ac_fault',          'عطل في التكييف',              'AC Fault',                 'Gangguan AC',              6,  NULL),
  ('missing_bedding',   'نقص مرتبة أو مخدة',           'Missing Mattress or Pillow','Kekurangan Kasur atau Bantal', 7, NULL),
  ('worker_shortage',   'نقص عمالة',                   'Shortage of Workers',      'Kekurangan Tenaga Kerja',  8,  NULL),
  ('meal_delay',        'تأخير وجبة',                  'Meal Delay',               'Keterlambatan Makanan',    9,  NULL),
  ('no_cold_drinks',    'عدم توفر مشروبات باردة',      'No Cold Drinks',           'Tidak Ada Minuman Dingin', 10, NULL),
  ('no_water',          'عدم وجود مياه شرب',           'No Drinking Water',        'Tidak Ada Air Minum',      11, NULL),
  -- "Other" — triggers mandatory notes textarea in the UI
  ('other',             'أخرى',                        'Other',                    'Lainnya',                  12, NULL);

-- ============================================================
-- TEAM MEMBERS (UI Action Tag lookup — NOT auth users)
-- location_slugs: locations this person is responsible for
-- category_slugs: categories this person is responsible for
-- is_global = true: tagged on every ticket regardless of location/category
-- ============================================================
INSERT INTO team_members (id, full_name_en, full_name_ar, role_title_en, role_title_ar, is_global, location_slugs, category_slugs) VALUES
  (
    'abdullah',
    'Abdullah Fatani',
    'عبدالله فطاني',
    'Head of Office',
    'رئيس المكتب',
    true,
    '{}',
    '{}'
  ),
  (
    'basim',
    'Basim Salamah',
    'باسم سلامة',
    'VP of Holy Sites Services',
    'نائب الرئيس لخدمات المشاعر المقدسة',
    false,
    ARRAY['arafat', 'mina'],
    '{}'
  ),
  (
    'abdulaziz',
    'Abdulaziz Alzahrani',
    'عبدالعزيز الزهراني',
    'Arafat Housing Specialist',
    'أخصائي تسكين مشعر عرفات',
    false,
    ARRAY['arafat'],
    '{}'
  ),
  (
    'hassan',
    'Hassan Fatani',
    'حسن فطاني',
    'Mina Housing Specialist',
    'أخصائي تسكين مشعر منى',
    false,
    ARRAY['mina'],
    '{}'
  ),
  (
    'khaled',
    'Khaled Sulaimani',
    'خالد السليماني',
    'Tech Engineer',
    'مهندس تقني',
    false,
    '{}',
    '{}'   -- No current category trigger; reserved for future IT/Software category
  ),
  (
    'faiq',
    'Faiq Fatani',
    'فائق فطاني',
    'VP of Makkah Services',
    'نائب الرئيس لخدمات مكة المكرمة',
    false,
    ARRAY['makkah'],
    '{}'
  ),
  (
    'wissal',
    'Wissal Fatani',
    'وصال فطاني',
    'Reception & Makkah Housing Specialist',
    'أخصائية الاستقبال وإسكان مكة المكرمة',
    false,
    ARRAY['makkah'],
    '{}'
  ),
  (
    'amani',
    'Amani Felfelan',
    'أماني فلفلان',
    'Passports Specialist',
    'أخصائية جوازات',
    false,
    '{}',
    ARRAY['passports']
  );
