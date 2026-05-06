/**
 * Runtime environment variable validation.
 * Validates required env vars at module load time so the app
 * crashes early with a clear error rather than mysterious runtime failures.
 *
 * Import this at the top of any server-side entry point that needs env vars
 * (e.g. supabase/server.ts is already imported by every server action).
 */

const REQUIRED_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
] as const;

// Only validate on the server side — in browser bundles, NEXT_PUBLIC_ vars are
// inlined at build time as literal replacements and process.env[dynamicKey]
// always returns undefined, causing false-positive "missing" errors.
if (typeof window === "undefined" && typeof process !== "undefined" && process.env.NODE_ENV !== "test") {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `[hajj-portal] Missing required environment variables:\n${missing.map((k) => `  - ${k}`).join("\n")}\n\nCreate a .env.local file with these values.`
    );
  }
}

export const env = {
  SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
} as const;
