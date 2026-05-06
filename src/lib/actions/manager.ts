"use server";

import { createClient } from "@/lib/supabase/server";
import {
  updateTicketStatusSchema,
  changePasswordSchema,
  type UpdateTicketStatusInput,
  type ChangePasswordInput,
} from "@/lib/schemas";
import type { TicketWithRelations, TicketHistoryWithManager } from "@/lib/types";

// ── Helper: assert manager is authenticated ─────────────────

async function getAuthenticatedManager() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, manager: null, user: null };
  }

  const { data: manager } = await supabase
    .from("managers")
    .select("id, full_name, role_title")
    .eq("id", user.id)
    .single();

  return { supabase, manager, user };
}

// ── Get all tickets (manager dashboard) ─────────────────────

export type GetTicketsResult =
  | { success: true; tickets: TicketWithRelations[] }
  | { success: false; error: string };

export async function getTickets(): Promise<GetTicketsResult> {
  const { supabase, manager } = await getAuthenticatedManager();
  if (!manager) {
    return { success: false, error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("tickets")
    .select(
      `
      *,
      location:locations ( id, slug, name_ar, name_en, name_id ),
      category:categories ( id, slug, name_ar, name_en, name_id )
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    return { success: false, error: "Failed to fetch tickets" };
  }

  return { success: true, tickets: (data ?? []) as TicketWithRelations[] };
}

// ── Get single ticket with history (manager detail view) ────

export type GetTicketDetailResult =
  | {
      success: true;
      ticket: TicketWithRelations;
      history: TicketHistoryWithManager[];
    }
  | { success: false; error: string };

export async function getTicketDetail(
  ticketId: string
): Promise<GetTicketDetailResult> {
  const { supabase, manager } = await getAuthenticatedManager();
  if (!manager) {
    return { success: false, error: "Unauthorized" };
  }

  const { data: ticket, error } = await supabase
    .from("tickets")
    .select(
      `
      *,
      location:locations ( id, slug, name_ar, name_en, name_id ),
      category:categories ( id, slug, name_ar, name_en, name_id )
    `
    )
    .eq("id", ticketId)
    .single();

  if (error || !ticket) {
    return { success: false, error: "Ticket not found" };
  }

  const { data: history } = await supabase
    .from("ticket_history")
    .select(
      `
      *,
      manager:managers ( id, full_name, role_title )
    `
    )
    .eq("ticket_id", ticketId)
    .order("changed_at", { ascending: true });

  return {
    success: true,
    ticket: ticket as TicketWithRelations,
    history: (history ?? []) as TicketHistoryWithManager[],
  };
}

// ── Update ticket status (manager only) ─────────────────────

export type UpdateStatusResult =
  | { success: true }
  | { success: false; error: string };

export async function updateTicketStatus(
  input: UpdateTicketStatusInput
): Promise<UpdateStatusResult> {
  const { supabase, manager } = await getAuthenticatedManager();
  if (!manager) {
    return { success: false, error: "Unauthorized" };
  }

  // Validate input
  const parsed = updateTicketStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  // Fetch current status
  const { data: ticket, error: fetchError } = await supabase
    .from("tickets")
    .select("id, status")
    .eq("id", parsed.data.ticket_id)
    .single();

  if (fetchError || !ticket) {
    return { success: false, error: "Ticket not found" };
  }

  // Managers cannot close tickets — only set up to resolved_pending_confirmation
  if (ticket.status === "closed") {
    return { success: false, error: "Closed tickets cannot be modified" };
  }

  const oldStatus = ticket.status;
  const newStatus = parsed.data.status;

  const updatePayload: Record<string, unknown> = { status: newStatus };
  if (newStatus === "resolved_pending_confirmation") {
    updatePayload.resolved_at = new Date().toISOString();
  }

  const { error: updateError } = await supabase
    .from("tickets")
    .update(updatePayload)
    .eq("id", parsed.data.ticket_id)
    .neq("status", "closed"); // extra guard

  if (updateError) {
    return { success: false, error: "Failed to update status. Please try again." };
  }

  // Record history
  await supabase.from("ticket_history").insert({
    ticket_id: parsed.data.ticket_id,
    old_status: oldStatus,
    new_status: newStatus,
    changed_by: manager.id,
    actor_type: "manager",
    comment: parsed.data.comment ?? null,
  });

  return { success: true };
}

// ── Change password (manager settings) ──────────────────────

export type ChangePasswordResult =
  | { success: true }
  | { success: false; error: string };

export async function changePassword(
  input: ChangePasswordInput
): Promise<ChangePasswordResult> {
  const { supabase, user } = await getAuthenticatedManager();
  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
  });

  if (error) {
    return { success: false, error: "Failed to update password. Please try again." };
  }

  return { success: true };
}

// ── Get categories for location (public) ─────────────────────

export type GetCategoriesResult =
  | { success: true; categories: { id: string; slug: string; name_ar: string; name_en: string; name_id: string; sort_order: number }[] }
  | { success: false; error: string };

export async function getCategoriesForLocation(
  locationSlug: string
): Promise<GetCategoriesResult> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name_ar, name_en, name_id, sort_order, location_slugs")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load categories" };
  }

  const filtered = (data ?? []).filter((cat) => {
    if (!cat.location_slugs || cat.location_slugs.length === 0) return true;
    return cat.location_slugs.includes(locationSlug);
  });

  return { success: true, categories: filtered };
}
