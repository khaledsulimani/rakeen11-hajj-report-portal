-- Migration 002: Create categories table
-- location_slugs: NULL/empty = shown for all locations
--                 e.g. ARRAY['makkah'] = shown for Makkah only
CREATE TABLE categories (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           TEXT UNIQUE NOT NULL,
  name_ar        TEXT NOT NULL,
  name_en        TEXT NOT NULL,
  name_id        TEXT NOT NULL,
  icon           TEXT,
  is_active      BOOLEAN DEFAULT true,
  sort_order     INT DEFAULT 0,
  location_slugs TEXT[],
  created_at     TIMESTAMPTZ DEFAULT now()
);
