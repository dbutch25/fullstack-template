/**
 * lib/stripe/subscription.ts  (server-only)
 *
 * Subscription status helpers and access guards.
 *
 * The golden rule: never compare stripeSubscriptionStatus directly in
 * page or component code. Always use hasAccess() so the logic is in one place.
 *
 * Usage in server components / layouts:
 *   const user = await getCurrentUser();
 *   if (!hasAccess(user)) redirect("/pricing");
 *
 * Usage as a hard guard (throws redirect):
 *   await requireSubscription();
 */

import "server-only";
import { redirect }       from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import type { AuthUser }  from "@/lib/auth/auth";
import { PAID_PRICE_IDS } from "./products";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SubscriptionUser extends AuthUser {
  stripeCustomerId?:         string | null;
  stripeSubscriptionId?:     string | null;
  stripeSubscriptionStatus?: string | null;
  stripePriceId?:            string | null;
  stripeCurrentPeriodEnd?:   Date   | null;
}

// ── Access check ──────────────────────────────────────────────────────────────

/**
 * Returns true if the user has an active paid subscription.
 *
 * "Active" means status is "active" or "trialing" AND the price ID is
 * one we recognise as a paid plan. This prevents edge cases where a
 * canceled subscription still has a future period end.
 */
export function hasAccess(user: SubscriptionUser | null): boolean {
  if (!user) return false;

  const activeStatuses = ["active", "trialing"];
  const statusOk = activeStatuses.includes(user.stripeSubscriptionStatus ?? "");
  const priceOk  = user.stripePriceId
    ? PAID_PRICE_IDS.includes(user.stripePriceId)
    : false;

  return statusOk && priceOk;
}

/**
 * Returns true if the user's subscription is in a grace period
 * (past_due but not yet canceled). Useful for showing payment warnings.
 */
export function isPastDue(user: SubscriptionUser | null): boolean {
  return user?.stripeSubscriptionStatus === "past_due";
}

/**
 * Returns true if the subscription is canceled but the period hasn't ended yet.
 * The user still has access until stripeCurrentPeriodEnd.
 */
export function isCanceledButActive(user: SubscriptionUser | null): boolean {
  if (!user) return false;
  if (user.stripeSubscriptionStatus !== "canceled") return false;
  if (!user.stripeCurrentPeriodEnd) return false;
  return user.stripeCurrentPeriodEnd > new Date();
}

// ── Guards ────────────────────────────────────────────────────────────────────

/**
 * Require an active subscription. Call at the top of protected server
 * components, layouts, or actions.
 *
 * Redirects to /pricing if the user is not subscribed.
 * Redirects to /sign-in if not authenticated at all.
 */
export async function requireSubscription() {
  const user = await getCurrentUser() as SubscriptionUser | null;

  if (!user) redirect("/sign-in");

  if (!hasAccess(user) && !isCanceledButActive(user)) {
    redirect("/pricing");
  }

  return user;
}

/**
 * Get the full subscription details for the current user.
 * Returns null if not authenticated or no subscription.
 */
export async function getSubscription(): Promise<{
  status:    string | null;
  priceId:   string | null;
  periodEnd: Date   | null;
  hasAccess: boolean;
  isPastDue: boolean;
} | null> {
  const user = await getCurrentUser() as SubscriptionUser | null;
  if (!user) return null;

  return {
    status:    user.stripeSubscriptionStatus ?? null,
    priceId:   user.stripePriceId ?? null,
    periodEnd: user.stripeCurrentPeriodEnd ?? null,
    hasAccess: hasAccess(user),
    isPastDue: isPastDue(user),
  };
}