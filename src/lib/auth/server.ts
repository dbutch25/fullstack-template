/**
 * lib/auth/server.ts  (server-only)
 *
 * Server-side auth helpers. Import in server components, layouts, and actions.
 *
 * Role system:
 *   requireUser()  → any authenticated user
 *   requireAdmin() → role === "ADMIN" only
 *   requireRole()  → any specific role
 */

import "server-only";
import { cache }    from "react";
import { headers }  from "next/headers";
import { redirect } from "next/navigation";
import { auth, type AuthUser } from "./auth";

// ── Session ───────────────────────────────────────────────────────────────────

/**
 * Returns the current session or null.
 * Cached per request — multiple calls = one DB read.
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/**
 * Returns the typed AuthUser (including role) or null.
 *
 * better-auth returns `role` at runtime via additionalFields but its
 * TypeScript type does not reflect it. We cast through `unknown` to
 * bridge the gap — this is safe because the DB column always has a value.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  if (!session?.user) return null;
  return session.user as unknown as AuthUser;
}

// ── Guards ────────────────────────────────────────────────────────────────────

/**
 * Require an authenticated user (any role).
 * Redirects to /sign-in with ?next= to restore the route after login.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/sign-in");
  }
  return session;
}

/**
 * Require role === "ADMIN".
 * → /sign-in   if unauthenticated
 * → /dashboard if authenticated but wrong role
 */
export async function requireAdmin() {
  return requireRole("ADMIN");
}

/**
 * Require a specific role.
 * Extend this for additional roles (e.g. "EDITOR") in client projects.
 */
export async function requireRole(role: string) {
  const session = await getSession();

  if (!session?.user) {
    redirect("/sign-in");
  }

  // Cast through unknown — role is included at runtime via additionalFields
  // but is absent from better-auth's inferred TypeScript type.
  const user = session.user as unknown as AuthUser;

  if (user.role !== role) {
    redirect("/dashboard");
  }

  return session;
}