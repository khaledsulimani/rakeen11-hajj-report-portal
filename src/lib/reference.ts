import type { SupabaseClient } from "@supabase/supabase-js";
import type { LocationSlug } from "@/lib/types";

const LOCATION_PREFIX: Record<LocationSlug, string> = {
  makkah: "M",
  arafat: "A",
  mina: "N",
};

/**
 * Generates a unique reference number in the format {prefix}-{4 digits}.
 * e.g. M-1234, A-0056, N-9999
 *
 * Retries up to MAX_ATTEMPTS times on collision.
 */
export async function generateReferenceNo(
  supabase: SupabaseClient,
  locationSlug: LocationSlug,
  maxAttempts = 10
): Promise<string> {
  const prefix = LOCATION_PREFIX[locationSlug];

  for (let i = 0; i < maxAttempts; i++) {
    const digits = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
    const candidate = `${prefix}-${digits}`;

    const { data } = await supabase
      .from("tickets")
      .select("reference_no")
      .eq("reference_no", candidate)
      .maybeSingle();

    if (!data) {
      // No collision — candidate is free
      return candidate;
    }
  }

  throw new Error(
    `Failed to generate a unique reference number for location '${locationSlug}' after ${maxAttempts} attempts.`
  );
}
