-- Migration 005: Create tickets table
-- reference_no format: {prefix}-{4 digits}
--   M = Makkah, A = Arafat, N = Mina
-- location_details JSONB:
--   Makkah: { "residence_name": "", "floor": "", "cluster": "" }
--   Arafat/Mina: { "tent_number": "", "cluster": "" }

CREATE TABLE tickets (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no     TEXT UNIQUE NOT NULL,
  location_id      UUID NOT NULL REFERENCES locations (id),
  location_details JSONB NOT NULL,
  category_id      UUID NOT NULL REFERENCES categories (id),
  status           TEXT NOT NULL DEFAULT 'open'
                     CHECK (status IN (
                       'open',
                       'in_progress',
                       'resolved_pending_confirmation',
                       'closed'
                     )),
  pilgrim_name     TEXT,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now(),
  resolved_at      TIMESTAMPTZ,
  closed_at        TIMESTAMPTZ
);

CREATE INDEX idx_tickets_reference_no ON tickets (reference_no);
CREATE INDEX idx_tickets_status       ON tickets (status);
CREATE INDEX idx_tickets_location_id  ON tickets (location_id);
CREATE INDEX idx_tickets_created_at   ON tickets (created_at DESC);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_tickets_updated_at
  BEFORE UPDATE ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
