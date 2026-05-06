/**
 * In-memory rate limiter for server actions and API routes.
 * Uses a sliding window per IP address.
 *
 * This is suitable for a single-instance or Vercel serverless deployment
 * where each function instance manages its own state. For multi-region
 * deployments, replace with an edge KV store (e.g. Upstash Redis).
 */

interface WindowEntry {
  count: number;
  windowStart: number;
}

const store = new Map<string, WindowEntry>();

/**
 * Check whether an IP has exceeded the rate limit.
 * @param ip        - Identifier (IP address or other key)
 * @param limit     - Max requests allowed in the window
 * @param windowMs  - Window size in milliseconds
 * @returns { allowed: boolean; remaining: number }
 */
export function rateLimit(
  ip: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now - entry.windowStart > windowMs) {
    // New window
    store.set(ip, { count: 1, windowStart: now });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}

// Clean up stale entries every 5 minutes to prevent memory leaks
if (typeof setInterval !== "undefined") {
  setInterval(
    () => {
      const now = Date.now();
      // Use a 10-minute max window for cleanup
      const maxWindow = 10 * 60 * 1000;
      for (const [key, entry] of store.entries()) {
        if (now - entry.windowStart > maxWindow) {
          store.delete(key);
        }
      }
    },
    5 * 60 * 1000
  );
}
