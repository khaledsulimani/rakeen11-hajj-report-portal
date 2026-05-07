"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { loginSchema, type LoginInput } from "@/lib/schemas";

export type LoginResult =
  | { success: true }
  | { success: false; error: string };

const GENERIC_ERROR = "الاسم أو كلمة المرور غير صحيحة";

/**
 * Normalise an Arabic name for fuzzy matching:
 * - trim leading/trailing whitespace
 * - collapse multiple spaces to one
 * - remove Arabic tatweel (kashida) ـ
 * - remove common diacritics (harakat)
 */
function normaliseArabic(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, " ")            // collapse spaces
    .replace(/ـ/g, "")               // remove tatweel
    .replace(/[\u064B-\u065F]/g, ""); // remove harakat
}

/**
 * Fix known names that users type with an extra space but the DB stores joined.
 * Applied BEFORE normalisation so the normalised comparison finds a match.
 */
function fixKnownNameVariants(name: string): string {
  return name
    .replace(/عبد\s+الله\s+فطاني/g, "عبدالله فطاني")
    .replace(/عبد\s+العزيز\s+الزهراني/g, "عبدالعزيز الزهراني");
}

/**
 * Manager login:
 *  1. Use the service-role admin client to bypass RLS and look up the manager.
 *  2. Fetch the linked Auth email via the admin REST API.
 *  3. Sign in with the regular SSR client using email + password.
 */
export async function login(
  input: LoginInput,
  locale: string
): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    console.log("[login] Schema validation failed:", parsed.error.issues);
    return { success: false, error: GENERIC_ERROR };
  }

  const rawName = parsed.data.name;
  const normName = normaliseArabic(fixKnownNameVariants(rawName));
  console.log(`[login] Incoming name: "${rawName}" → normalised: "${normName}"`);

  // ── Build service-role admin client (bypasses RLS) ──────────────────────
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("[login] Missing SUPABASE env vars — check .env.local");
    return { success: false, error: "Server configuration error" };
  }

  const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // ── Step 1: Find manager by name (admin client bypasses RLS) ────────────
  // Fetch all managers and match locally after normalising stored names so
  // minor space/diacritic differences don't cause a miss.
  const { data: allManagers, error: listError } = await adminSupabase
    .from("managers")
    .select("id, full_name");

  if (listError) {
    console.error("[login] Failed to list managers:", listError.message);
    return { success: false, error: GENERIC_ERROR };
  }

  console.log(`[login] Total managers in DB: ${allManagers?.length ?? 0}`);

  const manager = (allManagers ?? []).find(
    (m) => normaliseArabic(m.full_name) === normName
  );

  if (!manager) {
    console.log(
      "[login] No manager matched. Stored names:",
      (allManagers ?? []).map((m) => `"${m.full_name}"`)
    );
    return { success: false, error: GENERIC_ERROR };
  }

  console.log(`[login] Matched manager id=${manager.id} name="${manager.full_name}"`);

  // ── Step 2: Fetch auth email via admin REST API ──────────────────────────
  const adminRes = await fetch(
    `${supabaseUrl}/auth/v1/admin/users/${manager.id}`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    }
  );

  if (!adminRes.ok) {
    console.error(
      `[login] Admin user fetch failed: ${adminRes.status} ${adminRes.statusText}`
    );
    return { success: false, error: GENERIC_ERROR };
  }

  const authUser = (await adminRes.json()) as { email?: string };
  const email = authUser.email;

  if (!email) {
    console.error("[login] Auth user has no email:", authUser);
    return { success: false, error: GENERIC_ERROR };
  }

  console.log(`[login] Resolved email: ${email}`);

  // ── Step 3: Sign in with SSR client ─────────────────────────────────────
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (signInError) {
    console.log(`[login] signInWithPassword failed: ${signInError.message}`);
    return { success: false, error: GENERIC_ERROR };
  }

  // ── Step 4: Confirm session ──────────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.error("[login] Session not found after successful sign-in");
    return { success: false, error: GENERIC_ERROR };
  }

  console.log(`[login] Login successful for user id=${user.id}`);

  redirect(`/${locale}/dashboard`);
}

/**
 * Manager logout — clears the session.
 */
export async function logout(locale: string): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${locale}/dashboard/login`);
}

