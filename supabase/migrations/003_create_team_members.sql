-- Migration 003: Create team_members lookup table
-- This is a static reference table used purely for UI "Action Team" tag computation.
-- These are NOT Supabase Auth users.
CREATE TABLE team_members (
  id             TEXT PRIMARY KEY,
  full_name_en   TEXT NOT NULL,
  full_name_ar   TEXT NOT NULL,
  role_title_en  TEXT NOT NULL,
  role_title_ar  TEXT NOT NULL,
  is_global      BOOLEAN DEFAULT false,
  location_slugs TEXT[] DEFAULT '{}',
  category_slugs TEXT[] DEFAULT '{}',
  created_at     TIMESTAMPTZ DEFAULT now()
);
