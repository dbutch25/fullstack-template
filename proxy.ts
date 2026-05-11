/**
 * proxy.ts
 *
 * Next.js 16 replaces middleware.ts with proxy.ts.
 * Runs on the Node.js runtime (not edge), so Prisma/better-auth imports are safe.
 *
 * Responsibilities:
 *   1. Rate-limit auth and form-submission endpoints by IP
 *   2. Redirect authenticated users away from auth pages (/sign-in, etc.)
 *   3. Redirect unauthenticated users away from protected routes (/admin, /dashboard)
 *
 * IMPORTANT — two-layer auth:
 *   This file checks for the presence of a session cookie (fast, no DB read).
 *   It does NOT check the user's role — that happens in each layout/action.
 *   proxy.ts is a UX convenience; the authoritative guards are in lib/auth/server.ts.
 *
 * Rate limiting:
 *   Uses Upstash Redis when env vars are present; degrades gracefully if absent.
 *   Limits are defined in lib/rate-limit.ts.
 */

import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { rateLimit, rateLimitResponse, type RateLimitKey } from "@/lib/rate-limit";

// ── Route config ──────────────────────────────────────────────────────────────

// Routes that logged-in users should not see
const AUTH_ROUTES = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/verify",
];

// Route prefixes that require a session cookie
const PROTECTED_PREFIXES = ["/admin", "/dashboard"];

// Map API route suffixes → rate-limit bucket.
// better-auth posts to /api/auth/<action> for email/password flows.
const RATE_LIMITED_API: Record<string, RateLimitKey> = {
  "/api/auth/sign-in/email":     "sign-in",
  "/api/auth/sign-up/email":     "sign-up",
  "/api/auth/forget-password":   "forgot-password",
};

// ── Helper: get the real client IP ───────────────────────────────────────────

function getIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

// ── Proxy handler ─────────────────────────────────────────────────────────────

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = getIp(req);

  // ── 1. Rate limit POST requests to auth API endpoints ─────────────────
  if (req.method === "POST") {
    const bucket = RATE_LIMITED_API[pathname] as RateLimitKey | undefined;
    if (bucket) {
      const result = await rateLimit(ip, bucket);
      if (!result.success) {
        return rateLimitResponse(result);
      }
    }
  }

  // ── 2. Read the session cookie — no DB round-trip ─────────────────────
  const sessionCookie = getSessionCookie(req);
  const isAuthenticated = Boolean(sessionCookie);

  // ── 3. Authenticated users → bounce away from auth pages ─────────────
  if (isAuthenticated && AUTH_ROUTES.some((r) => pathname.startsWith(r))) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // ── 4. Protected routes → require a session cookie ────────────────────
  if (
    !isAuthenticated &&
    PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
  ) {
    const signIn = new URL("/sign-in", req.url);
    signIn.searchParams.set("next", pathname); // restore after sign-in
    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     *   - _next/static (static files)
     *   - _next/image  (image optimisation)
     *   - favicon.ico
     *   - Any file with a known static extension
     */
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico|css|js|woff2?)$).*)",
  ],
};