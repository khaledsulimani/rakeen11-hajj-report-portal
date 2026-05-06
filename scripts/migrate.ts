/**
 * Migration runner — executes all SQL files in supabase/migrations/ in order.
 *
 * Prerequisites:
 *   Add DATABASE_URL to your .env.local. Get the "Direct connection" string from:
 *   Supabase Dashboard → Project Settings → Database → Connection string → Direct
 *
 *   It looks like:
 *   postgresql://postgres:[YOUR-PASSWORD]@db.tgfogphnychcpncseabk.supabase.co:5432/postgres
 *
 * Run:
 *   npx tsx scripts/migrate.ts
 */
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";
import { Client } from "pg";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error(
    "\n✗ DATABASE_URL is not set in .env.local\n\n" +
      "  1. Go to: Supabase Dashboard → Project Settings → Database → Connection string\n" +
      "  2. Copy the 'Direct connection' string (port 5432)\n" +
      "  3. Add it to .env.local as:\n" +
      "     DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.tgfogphnychcpncseabk.supabase.co:5432/postgres\n" +
      "  4. Re-run: npx tsx scripts/migrate.ts\n"
  );
  process.exit(1);
}

const MIGRATIONS_DIR = path.resolve(__dirname, "../supabase/migrations");

async function main() {
  const client = new Client({ connectionString: DATABASE_URL });

  try {
    await client.connect();
    console.log("✓ Connected to database\n");

    // Create migrations tracking table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        filename   TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT now()
      );
    `);

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of files) {
      // Check if already applied
      const { rows } = await client.query(
        "SELECT 1 FROM _migrations WHERE filename = $1",
        [file]
      );
      if (rows.length > 0) {
        console.log(`  — Skipped (already applied): ${file}`);
        continue;
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");

      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          "INSERT INTO _migrations (filename) VALUES ($1)",
          [file]
        );
        await client.query("COMMIT");
        console.log(`  ✓ Applied: ${file}`);
      } catch (err) {
        await client.query("ROLLBACK");
        console.error(`  ✗ Failed: ${file}`);
        console.error(`    ${(err as Error).message}`);
        console.error("\nRolled back. Fix the error and re-run.\n");
        process.exit(1);
      }
    }

    console.log("\n✓ All migrations applied successfully.");
  } finally {
    await client.end();
  }
}

main();
