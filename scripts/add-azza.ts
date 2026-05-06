/**
 * One-time script to add Azza Hassan Mumena to Supabase Auth
 * and the managers table.
 *
 * Run AFTER applying migration 008 in the Supabase SQL editor:
 *   npx tsx scripts/add-azza.ts
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */
import * as path from "path";
import * as dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEFAULT_PASSWORD = "123456";

const manager = {
  email: "azza.mumena@rakeen.com",
  full_name: "Azza Mumena",
  role_title: "Deaths & Patients Specialist",
};

async function main() {
  console.log(`Adding manager: ${manager.full_name} <${manager.email}>\n`);

  // 1. Create Auth user (idempotent — skips if already exists)
  let userId: string;

  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email: manager.email,
      password: DEFAULT_PASSWORD,
      email_confirm: true,
    });

  if (authError) {
    if (authError.message?.includes("already been registered")) {
      // User exists — look them up
      const { data: listData, error: listError } =
        await supabase.auth.admin.listUsers();
      if (listError) {
        console.error("Failed to list users:", listError.message);
        process.exit(1);
      }
      const existing = listData.users.find((u) => u.email === manager.email);
      if (!existing) {
        console.error("User not found after creation conflict.");
        process.exit(1);
      }
      userId = existing.id;
      console.log(`  Auth user already exists — reusing id: ${userId}`);
    } else {
      console.error(`  Auth creation failed: ${authError.message}`);
      process.exit(1);
    }
  } else {
    userId = authData.user!.id;
    console.log(`  Created Auth user: ${userId}`);
  }

  // 2. Upsert into managers table
  const { error: managerError } = await supabase
    .from("managers")
    .upsert(
      {
        id: userId,
        full_name: manager.full_name,
        role_title: manager.role_title,
      },
      { onConflict: "id" }
    );

  if (managerError) {
    console.error(`  managers table upsert failed: ${managerError.message}`);
    process.exit(1);
  }

  console.log(`  ✓ managers record inserted/updated`);
  console.log(`\nDone! Azza can now log in with:`);
  console.log(`  Email:    ${manager.email}`);
  console.log(`  Password: ${DEFAULT_PASSWORD}`);
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
