-- Migration 012: Nusuk Card categories + image_url column + storage bucket
-- Run in Supabase SQL Editor (or via supabase db push)

-- 1. Add two new categories
INSERT INTO categories (slug, name_ar, name_en, name_id, sort_order, is_active, location_slugs)
VALUES
  ('lost_nusuk_card',    'ضياع بطاقة نسك',   'Lost Nusuk Card',    'Kartu Nusuk Hilang',       17, true, NULL),
  ('missing_nusuk_card', 'فقدان بطاقة نسك',   'Missing Nusuk Card', 'Kartu Nusuk Tidak Ada',    18, true, NULL)
ON CONFLICT (slug) DO NOTHING;

-- 2. Add image_url column to tickets (idempotent)
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 3. Create storage bucket for ticket images (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('ticket-images', 'ticket-images', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Allow anyone to upload to the ticket-images bucket
DROP POLICY IF EXISTS "Public upload ticket images" ON storage.objects;
CREATE POLICY "Public upload ticket images"
  ON storage.objects FOR INSERT
  TO public
  WITH CHECK (bucket_id = 'ticket-images');

-- 5. Allow anyone to read from the ticket-images bucket
DROP POLICY IF EXISTS "Public read ticket images" ON storage.objects;
CREATE POLICY "Public read ticket images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'ticket-images');

-- 6. Update Rawad's role title in managers table
UPDATE managers
SET role_title = 'موظف خدمة عملاء'
WHERE full_name = 'رواد خياط';
