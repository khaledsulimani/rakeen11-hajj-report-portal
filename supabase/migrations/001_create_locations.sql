-- Migration 001: Create locations table
CREATE TABLE locations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         TEXT UNIQUE NOT NULL,
  name_ar      TEXT NOT NULL,
  name_en      TEXT NOT NULL,
  name_id      TEXT NOT NULL,
  field_schema TEXT NOT NULL CHECK (field_schema IN ('makkah', 'tent')),
  created_at   TIMESTAMPTZ DEFAULT now()
);
