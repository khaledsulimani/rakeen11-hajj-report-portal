-- Migration 004: Create managers table
-- Extends Supabase auth.users. All managers see ALL tickets (no RLS restriction on tickets).
CREATE TABLE managers (
  id         UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name  TEXT NOT NULL,
  role_title TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
