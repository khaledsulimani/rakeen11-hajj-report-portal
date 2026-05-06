-- Migration 006: Create ticket_history table
-- Immutable audit log. Every status change appends a row here.
-- changed_by is NULL when actor_type = 'pilgrim' (no manager auth for pilgrim).
CREATE TABLE ticket_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   UUID NOT NULL REFERENCES tickets (id) ON DELETE CASCADE,
  old_status  TEXT,
  new_status  TEXT NOT NULL,
  changed_by  UUID REFERENCES managers (id),
  actor_type  TEXT NOT NULL CHECK (actor_type IN ('manager', 'pilgrim')),
  comment     TEXT,
  changed_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_ticket_history_ticket_id ON ticket_history (ticket_id);
