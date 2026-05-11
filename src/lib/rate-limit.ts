/**
 * lib/rate-limit.ts  (server-only)
 *
 * Thin wrapper around @upstash/ratelimit.
 *
 * Requires installation:
 *   npm install @upstash/ratelimit @upstash/redis
 *
 * Requires env vars (add to .env.local and Vercel dashboard):
 *   UPSTASH_REDIS_REST_URL=
 *   UPSTASH_REDIS_REST_TOKEN=
 *
 * If the env vars are absent the limiter degrades gracefully — all requests
 * pass through with a warning. This keeps the app usable in local dev
 * without a Redis instance, while still being protected in production.
 *
 * Usage in proxy.ts:
 *   const result = await rateLimit(ip, "sign-in");
 *   if (!result.success) return rateLimitResponse(result);
 *
 * Limits defined here (adjust per project):
 *   sign-in          → 5 attempts per 15 minutes per IP
 *   sign-up          → 3 attempts per hour per IP
 *   forgot-password  → 3 attempts per hour per IP
 *   form-submit      → 5 submissions per 5 minutes per IP
 */

import "server-only";

// ── Types ─────────────────────────────────────────────────────────────────────

export type RateLimitKey =
  | "sign-in"
  | "sign-up"
  | "forgot-password"
  | "form-submit";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number; // Unix timestamp (ms) when the window resets
}

// ── Window config ─────────────────────────────────────────────────────────────

const LIMITS: Record<RateLimitKey, { requests: number; window: string }> = {
  "sign-in":         { requests: 5,  window: "15 m" },
  "sign-up":         { requests: 3,  window: "1 h"  },
  "forgot-password": { requests: 3,  window: "1 h"  },
  "form-submit":     { requests: 5,  window: "5 m"  },
};

// ── Client (lazy-initialised so cold starts don't fail without env vars) ───────

let _limiter: Map<string, ReturnType<typeof buildLimiter>> | null = null;

function buildLimiter(requests: number, window: string) {
  // Dynamic import keeps the build working even if the package is absent
  // (the graceful-degradation branch below handles that case at runtime)
  const { Ratelimit } = require("@upstash/ratelimit");
  const { Redis }     = require("@upstash/redis");

  const redis = new Redis({
    url:   process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });

  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
  });
}

function getLimiters() {
  if (_limiter) return _limiter;
  _limiter = new Map(
    Object.entries(LIMITS).map(([key, cfg]) => [
      key,
      buildLimiter(cfg.requests, cfg.window),
    ]),
  );
  return _limiter;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Check a rate limit for the given key and identifier (typically an IP).
 *
 * @param identifier  Usually the client IP address.
 * @param key         Which limit bucket to check.
 */
export async function rateLimit(
  identifier: string,
  key: RateLimitKey,
): Promise<RateLimitResult> {
  const url   = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  // ── Graceful degradation ─────────────────────────────────────────────
  if (!url || !token) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[rate-limit] UPSTASH_REDIS_REST_URL / TOKEN not set. " +
        "Rate limiting is DISABLED. Set these vars in production.",
      );
    }
    const cfg = LIMITS[key];
    return { success: true, limit: cfg.requests, remaining: cfg.requests, reset: 0 };
  }

  try {
    const limiters = getLimiters();
    const limiter  = limiters.get(key)!;
    const result   = await limiter.limit(`${key}:${identifier}`);
    return {
      success:   result.success,
      limit:     result.limit,
      remaining: result.remaining,
      reset:     result.reset,
    };
  } catch (err) {
    // Never let a Redis failure block a legitimate request
    console.error("[rate-limit] Redis error:", err);
    const cfg = LIMITS[key];
    return { success: true, limit: cfg.requests, remaining: cfg.requests, reset: 0 };
  }
}

/**
 * Build a 429 Response with standard Retry-After headers.
 * Use this in proxy.ts when rateLimit() returns success: false.
 */
export function rateLimitResponse(result: RateLimitResult) {
  const retryAfterSeconds = Math.ceil((result.reset - Date.now()) / 1000);
  return new Response("Too many requests", {
    status: 429,
    headers: {
      "Retry-After":          String(Math.max(retryAfterSeconds, 1)),
      "X-RateLimit-Limit":    String(result.limit),
      "X-RateLimit-Remaining": "0",
      "X-RateLimit-Reset":    String(result.reset),
    },
  });
}