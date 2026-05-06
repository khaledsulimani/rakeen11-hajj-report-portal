/**
 * One-time script to add Rawad Khayyat to Supabase Auth
 * and the managers table.
 *
 * Run:
 *   npm run db:add-rawad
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
  email: "rawad.khayyat@rakeen.com",
  full_name: "رواد خياط",
  role_title: "مدير العمليات - مشرف عام",
};

async function main() {
  console.log(`Adding manager: ${manager.full_name} <${manager.email}>\n`);

  let userId: string;

  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email: manager.email,
      password: DEFAULT_PASSWORD,
      email_confirm: true,
    });

  if (authError) {
    if (authError.message?.includes("already been registered")) {
      const { data: listData, error: listError } =
        await supabase.auth.admin.listUsers();
      if (listError) {
        console.error("Failed to list users:", listError.message);
        process.exit(1);
      }
      const existing = listData.users.find((u) => u.email === manager.email);
      if (!existing) {
        console.error("Could not find existing user after conflict.");
        process.exit(1);
      }
      userId = existing.id;
      console.log(`Auth user already exists — reusing id: ${userId}`);
    } else {
      console.error("Failed to create auth user:", authError.message);
      process.exit(1);
    }
  } else {
    userId = authData.user.id;
    console.log(`Auth user created: ${userId}`);
  }

  const { error: dbError } = await supabase.from("managers").upsert(
    {
      id: userId,
      full_name: manager.full_name,
      role_title: manager.role_title,
    },
    { onConflict: "id" }
  );

  if (dbError) {
    console.error("Failed to upsert managers row:", dbError.message);
    process.exit(1);
  }

  console.log(`\nDone! ${manager.full_name} can now log in with:`);
  console.log(`  Name:     ${manager.full_name}`);
  console.log(`  Password: ${DEFAULT_PASSWORD}`);
}

main();
