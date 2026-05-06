// Database row types — mirror the PostgreSQL schema exactly

export type LocationSlug = "makkah" | "arafat" | "mina";
export type FieldSchema = "makkah" | "tent";
export type TicketStatus =
  | "open"
  | "in_progress"
  | "resolved_pending_confirmation"
  | "closed";
export type ActorType = "manager" | "pilgrim";

// ── locations ───────────────────────────────────────────────
export interface Location {
  id: string;
  slug: LocationSlug;
  name_ar: string;
  name_en: string;
  name_id: string;
  field_schema: FieldSchema;
  created_at: string;
}

// ── categories ──────────────────────────────────────────────
export interface Category {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  name_id: string;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  location_slugs: LocationSlug[] | null; // null = all locations
  created_at: string;
}

// ── location_details JSONB shapes ───────────────────────────
export interface MakkahDetails {
  residence_name: string;
  floor: string;
  cluster: string;
}

export interface TentDetails {
  tent_number: string;
  cluster: string;
}

export type LocationDetails = MakkahDetails | TentDetails;

// ── managers ────────────────────────────────────────────────
export interface Manager {
  id: string;
  full_name: string;
  role_title: string;
  created_at: string;
}

// ── tickets ─────────────────────────────────────────────────
export interface Ticket {
  id: string;
  reference_no: string;
  location_id: string;
  location_details: LocationDetails;
  category_id: string;
  status: TicketStatus;
  pilgrim_name: string | null;
  notes: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
}

// Ticket with joined relations (used in dashboard queries)
export interface TicketWithRelations extends Ticket {
  location: Pick<Location, "id" | "slug" | "name_ar" | "name_en" | "name_id">;
  category: Pick<Category, "id" | "slug" | "name_ar" | "name_en" | "name_id">;
}

// ── ticket_history ──────────────────────────────────────────
export interface TicketHistory {
  id: string;
  ticket_id: string;
  old_status: TicketStatus | null;
  new_status: TicketStatus;
  changed_by: string | null;
  actor_type: ActorType;
  comment: string | null;
  changed_at: string;
}

export interface TicketHistoryWithManager extends TicketHistory {
  manager: Pick<Manager, "id" | "full_name" | "role_title"> | null;
}

// ── team_members ────────────────────────────────────────────
export interface TeamMemberRow {
  id: string;
  full_name_en: string;
  full_name_ar: string;
  role_title_en: string;
  role_title_ar: string;
  is_global: boolean;
  location_slugs: LocationSlug[];
  category_slugs: string[];
  created_at: string;
}
