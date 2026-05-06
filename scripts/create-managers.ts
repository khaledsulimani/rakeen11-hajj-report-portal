/**
 * Script to create all manager accounts in Supabase Auth.
 * Run once after applying migrations:
 *   npm run db:seed-managers
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env.local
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

const managers = [
  {
    email: "abdullah.fatani@rakeen.com",
    full_name: "Abdullah Fatani",
    role_title: "Head of Office",
  },
  {
    email: "basim.salamah@rakeen.com",
    full_name: "Basim Salamah",
    role_title: "VP of Holy Sites Services",
  },
  {
    email: "abdulaziz.alzahrani@rakeen.com",
    full_name: "Abdulaziz Alzahrani",
    role_title: "Arafat Housing Specialist",
  },
  {
    email: "hassan.fatani@rakeen.com",
    full_name: "Hassan Fatani",
    role_title: "Mina Housing Specialist",
  },
  {
    email: "khaled.sulaimani@rakeen.com",
    full_name: "Khaled Sulaimani",
    role_title: "Tech Engineer",
  },
  {
    email: "faiq.fatani@rakeen.com",
    full_name: "Faiq Fatani",
    role_title: "VP of Makkah Services",
  },
  {
    email: "wissal.fatani@rakeen.com",
    full_name: "Wissal Fatani",
    role_title: "Reception & Makkah Housing Specialist",
  },
  {
    email: "amani.felfelan@rakeen.com",
    full_name: "Amani Felfelan",
    role_title: "Passports Specialist",
  },
];

async function main() {
  console.log("Creating/syncing manager accounts...\n");

  for (const manager of managers) {
    let userId: string;

    // 1. Try to create the auth user; if they already exist, look them up
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: manager.email,
        password: DEFAULT_PASSWORD,
        email_confirm: true,
      });

    if (authError) {
      if (authError.message.toLowerCase().includes("already been registered") ||
          authError.message.toLowerCase().includes("already exists") ||
          authError.code === "email_exists") {
        // User already exists in Auth — look up their ID
        const { data: listData, error: listError } =
          await supabase.auth.admin.listUsers();
        if (listError) {
          console.error(`✗ Could not list users: ${listError.message}`);
          continue;
        }
        const existing = listData.users.find((u) => u.email === manager.email);
        if (!existing) {
          console.error(`✗ Could not find existing user for ${manager.email}`);
          continue;
        }
        userId = existing.id;
        console.log(`  ~ Auth user already exists: ${manager.email}`);
      } else {
        console.error(`✗ Failed to create auth user for ${manager.email}: ${authError.message}`);
        continue;
      }
    } else {
      userId = authData.user.id;
    }

    // 2. Upsert into managers table (safe to re-run)
    const { error: dbError } = await supabase.from("managers").upsert({
      id: userId,
      full_name: manager.full_name,
      role_title: manager.role_title,
    });

    if (dbError) {
      // Table likely doesn't exist yet — migrations haven't run
      if (dbError.message.includes("schema cache") || dbError.code === "42P01") {
        console.error(
          `✗ 'managers' table not found. Run migrations first:\n` +
          `     1. Add DATABASE_URL to .env.local (Supabase Dashboard → Project Settings → Database → Connection string → Direct)\n` +
          `     2. Run: npm run db:migrate\n` +
          `     3. Then re-run: npm run db:seed-managers\n`
        );
        // All inserts will fail for the same reason — stop early
        process.exit(1);
      }
      console.error(`✗ Failed to sync manager row for ${manager.email}: ${dbError.message}`);
      continue;
    }

    console.log(`✓ Ready: ${manager.full_name} <${manager.email}>`);
  }

  console.log("\nDone. All managers can log in with password: 123456");
}

main();
