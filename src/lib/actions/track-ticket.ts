"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  trackTicketSchema,
  closeTicketSchema,
  type TrackTicketInput,
  type CloseTicketInput,
} from "@/lib/schemas";
import { rateLimit } from "@/lib/rate-limit";
import type { TicketWithRelations, TicketHistoryWithManager } from "@/lib/types";

export type TrackTicketResult =
  | {
      success: true;
      ticket: TicketWithRelations;
      history: TicketHistoryWithManager[];
    }
  | { success: false; error: string; rateLimited?: boolean };

export type CloseTicketResult =
  | { success: true }
  | { success: false; error: string; rateLimited?: boolean };

/**
 * Public server action — look up a ticket by reference_no.
 * Rate limited: max 5 lookups per IP per minute.
 */
export async function getTicketByRef(
  input: TrackTicketInput
): Promise<TrackTicketResult> {
  // 1. Rate limit by IP
  const headersList = await headers();
  const ip =
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown";

  const { allowed } = rateLimit(ip, 5, 60_000);
  if (!allowed) {
    return {
      success: false,
      error: "Too many requests. Please wait a minute and try again.",
      rateLimited: true,
    };
  }

  // 2. Validate input
  const parsed = trackTicketSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reference number",
    };
  }

  const supabase = await createClient();

  // 3. Fetch ticket with joined location and category
  const { data: ticket, error } = await supabase
    .from("tickets")
    .select(
      `
      *,
      location:locations ( id, slug, name_ar, name_en, name_id ),
      category:categories ( id, slug, name_ar, name_en, name_id )
    `
    )
    .eq("reference_no", parsed.data.reference_no)
    .single();

  if (error || !ticket) {
    return { success: false, error: "Ticket not found" };
  }

  // 4. Fetch history with manager info
  const { data: history } = await supabase
    .from("ticket_history")
    .select(
      `
      *,
      manager:managers ( id, full_name, role_title )
    `
    )
    .eq("ticket_id", ticket.id)
    .order("changed_at", { ascending: true });

  return {
    success: true,
    ticket: ticket as TicketWithRelations,
    history: (history ?? []) as TicketHistoryWithManager[],
  };
}

/**
 * Public server action — pilgrim confirms resolution.
 * Only allowed when status is 'resolved_pending_confirmation'.
 * Rate limited: max 5 attempts per IP per minute.
 * This transition is irreversible.
 */
export async function closeTicket(
  input: CloseTicketInput
): Promise<CloseTicketResult> {
  // 1. Rate limit
  const headersList = await headers();
  const ip =
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown";

  const { allowed } = rateLimit(ip, 5, 60_000);
  if (!allowed) {
    return {
      success: false,
      error: "Too many requests. Please wait a minute and try again.",
      rateLimited: true,
    };
  }

  // 2. Validate input
  const parsed = closeTicketSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid reference number" };
  }

  const supabase = await createClient();

  // 3. Fetch current ticket — must be in 'resolved_pending_confirmation'
  const { data: ticket, error: fetchError } = await supabase
    .from("tickets")
    .select("id, status")
    .eq("reference_no", parsed.data.reference_no)
    .single();

  if (fetchError || !ticket) {
    return { success: false, error: "Ticket not found" };
  }

  if (ticket.status !== "resolved_pending_confirmation") {
    return {
      success: false,
      error: "This ticket cannot be closed at this stage",
    };
  }

  // 4. Update to 'closed' — irreversible
  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("tickets")
    .update({ status: "closed", closed_at: now })
    .eq("id", ticket.id)
    .eq("status", "resolved_pending_confirmation"); // guard against race condition

  if (updateError) {
    return { success: false, error: "Failed to close ticket. Please try again." };
  }

  // 5. Record history
  await supabase.from("ticket_history").insert({
    ticket_id: ticket.id,
    old_status: "resolved_pending_confirmation",
    new_status: "closed",
    changed_by: null,
    actor_type: "pilgrim",
    comment: "Pilgrim confirmed resolution",
  });

  return { success: true };
}
