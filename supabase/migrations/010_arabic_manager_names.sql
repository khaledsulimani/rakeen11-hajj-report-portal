-- Migration 010: Set all managers.full_name to Arabic
-- The login action compares the user's Arabic input against this column.
-- Run this in the Supabase SQL editor.

UPDATE managers SET full_name = 'عبدالله فطاني'       WHERE full_name IN ('Abdullah Fatani',     'عبدالله فطاني');
UPDATE managers SET full_name = 'باسم سلامةالله'           WHERE full_name IN ('Basim Salamah',        'باسم سلامة',       'باسم سلامةالله');
UPDATE managers SET full_name = 'عبدالعزيز الزهراني'  WHERE full_name IN ('Abdulaziz Alzahrani',  'عبدالعزيز الزهراني');
UPDATE managers SET full_name = 'حسن فطاني'            WHERE full_name IN ('Hassan Fatani',        'حسن فطاني');
UPDATE managers SET full_name = 'خالد سليماني'         WHERE full_name IN ('Khaled Sulaimani',     'خالد السليماني',   'خالد سليماني');
UPDATE managers SET full_name = 'فائق فطاني'           WHERE full_name IN ('Faiq Fatani',          'فائق فطاني');
UPDATE managers SET full_name = 'وصال فطاني'           WHERE full_name IN ('Wissal Fatani',        'وصال فطاني');
UPDATE managers SET full_name = 'اماني فلفلان'         WHERE full_name IN ('Amani Felfelan',       'أماني فلفلان',   'اماني',   'اماني فلفلان');
UPDATE managers SET full_name = 'عزه مؤمنه'            WHERE full_name IN ('Azza Mumena',          'عزه مؤمنه');

-- Verify
SELECT id, full_name FROM managers ORDER BY full_name;
