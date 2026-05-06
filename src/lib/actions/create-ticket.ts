"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createTicketSchema, type CreateTicketInput } from "@/lib/schemas";
import { generateReferenceNo } from "@/lib/reference";
import { rateLimit } from "@/lib/rate-limit";
import { sendTicketNotification } from "@/lib/email";
import type { Ticket } from "@/lib/types";

export type CreateTicketResult =
  | { success: true; ticket: Pick<Ticket, "id" | "reference_no" | "status"> }
  | { success: false; error: string; rateLimited?: boolean };

/**
 * Public server action — no authentication required.
 * Validates input, generates a unique reference_no, inserts the ticket,
 * and records the initial 'open' history entry.
 * Rate limited: max 10 submissions per IP per hour to prevent abuse.
 */
export async function createTicket(
  input: CreateTicketInput
): Promise<CreateTicketResult> {
  // 0. Rate limit by IP — max 10 submissions per hour
  const headersList = await headers();
  const ip =
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown";

  const { allowed } = rateLimit(`submit:${ip}`, 10, 60 * 60 * 1000);
  if (!allowed) {
    return {
      success: false,
      error: "Too many submissions from this device. Please try again in an hour.",
      rateLimited: true,
    };
  }

  // 1. Validate
  const parsed = createTicketSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const data = parsed.data;
  const supabase = await createClient();

  // 2. Resolve location_id from slug
  const { data: location, error: locationError } = await supabase
    .from("locations")
    .select("id, slug, name_ar")
    .eq("slug", data.location_slug)
    .single();

  if (locationError || !location) {
    return { success: false, error: "Invalid location" };
  }

  // 3. Validate category belongs to this location
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, slug, name_ar, location_slugs")
    .eq("id", data.category_id)
    .eq("is_active", true)
    .single();

  if (categoryError || !category) {
    return { success: false, error: "Invalid category" };
  }

  // Check category is valid for the selected location
  if (
    category.location_slugs !== null &&
    category.location_slugs.length > 0 &&
    !category.location_slugs.includes(data.location_slug)
  ) {
    return {
      success: false,
      error: "Category is not available for the selected location",
    };
  }

  // 4. Generate unique reference_no
  let referenceNo: string;
  try {
    referenceNo = await generateReferenceNo(supabase, data.location_slug);
  } catch {
    return { success: false, error: "Failed to generate reference number. Please try again." };
  }

  // 5. Insert ticket
  const { data: ticket, error: ticketError } = await supabase
    .from("tickets")
    .insert({
      reference_no: referenceNo,
      location_id: location.id,
      location_details: data.location_details,
      category_id: data.category_id,
      status: "open",
      pilgrim_name: data.pilgrim_name ?? null,
      notes: data.notes ?? null,
      image_url: data.image_url ?? null,
    })
    .select("id, reference_no, status")
    .single();

  if (ticketError || !ticket) {
    // Handle rare reference_no collision at DB level (unique constraint)
    if (ticketError?.code === "23505") {
      return { success: false, error: "Reference number conflict. Please try again." };
    }
    return { success: false, error: "Failed to submit complaint. Please try again." };
  }

  // 6. Record initial history entry
  await supabase.from("ticket_history").insert({
    ticket_id: ticket.id,
    old_status: null,
    new_status: "open",
    changed_by: null,
    actor_type: "pilgrim",
    comment: null,
  });

  // 7. Send email notifications (non-blocking — failure never fails the request)
  sendTicketNotification({
    referenceNo: ticket.reference_no,
    locationName: location.name_ar,
    categoryName: category.name_ar,
    pilgrimName: data.pilgrim_name,
    notes: data.notes,
    imageUrl: data.image_url,
    locationSlug: data.location_slug,
    categorySlug: category.slug,
  }).catch((err) =>
    console.error("[createTicket] Email notification failed silently:", err)
  );

  return { success: true, ticket };
}
