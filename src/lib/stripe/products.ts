/**
 * lib/stripe/products.ts
 *
 * ── THE ONE FILE YOU EDIT PER PROJECT ────────────────────────────────────────
 *
 * Define your Stripe products and prices here.
 * All other billing code reads from this file — nothing else needs changing
 * when you add or rename plans.
 *
 * Setup steps:
 *   1. Create products in the Stripe Dashboard (or via the Stripe CLI).
 *   2. Copy the price IDs (price_xxx) into PLANS below.
 *   3. Run `npx prisma db push` — no migrations needed, the schema is unchanged.
 *
 * The PLANS object is used by:
 *   - PricingCard component (features, labels)
 *   - hasAccess() guard (which priceIds grant access)
 *   - Checkout session creation (which priceId to subscribe to)
 *   - Admin dashboard (plan name display)
 *
 * Stripe CLI quickstart:
 *   stripe products create --name="Pro" --description="Full access"
 *   stripe prices create \
 *     --product=prod_xxx \
 *     --unit-amount=1900 \
 *     --currency=usd \
 *     --recurring[interval]=month
 */

// ── Plan definitions ──────────────────────────────────────────────────────────

export interface PlanFeature {
  label:   string;
  included: boolean;
}

export interface Plan {
  id:          string;         // internal key, e.g. "pro"
  name:        string;         // display name
  description: string;
  monthlyPrice: number;        // in dollars, for display only
  yearlyPrice:  number;        // in dollars, for display only
  monthlyPriceId: string;      // Stripe price ID (price_xxx)
  yearlyPriceId:  string;      // Stripe price ID (price_xxx)
  features:    PlanFeature[];
  highlight?:  boolean;        // show "Most popular" badge
}

/**
 * Your plans — edit this per project.
 * Replace the placeholder price IDs with real ones from your Stripe dashboard.
 */
export const PLANS = {
  pro: {
    id:           "pro",
    name:         "Pro",
    description:  "Everything you need to get started.",
    monthlyPrice: 19,
    yearlyPrice:  190,               // ~2 months free
    monthlyPriceId: "price_REPLACE_MONTHLY",  // ← replace
    yearlyPriceId:  "price_REPLACE_YEARLY",   // ← replace
    highlight:    true,
    features: [
      { label: "Unlimited projects",      included: true  },
      { label: "Priority support",        included: true  },
      { label: "Advanced analytics",      included: true  },
      { label: "Custom domain",           included: true  },
      { label: "White-label",             included: false },
    ],
  },
  enterprise: {
    id:           "enterprise",
    name:         "Enterprise",
    description:  "For teams that need more.",
    monthlyPrice: 99,
    yearlyPrice:  990,
    monthlyPriceId: "price_REPLACE_ENT_MONTHLY",  // ← replace
    yearlyPriceId:  "price_REPLACE_ENT_YEARLY",   // ← replace
    features: [
      { label: "Unlimited projects",      included: true },
      { label: "Priority support",        included: true },
      { label: "Advanced analytics",      included: true },
      { label: "Custom domain",           included: true },
      { label: "White-label",             included: true },
    ],
  },
} satisfies Record<string, Plan>;

export type PlanId = keyof typeof PLANS;

// ── Helpers ───────────────────────────────────────────────────────────────────

/** All Stripe price IDs that grant paid access — used by hasAccess() */
export const PAID_PRICE_IDS: string[] = Object.values(PLANS).flatMap((p) => [
  p.monthlyPriceId,
  p.yearlyPriceId,
]);

/** Look up a plan by its Stripe price ID */
export function getPlanByPriceId(priceId: string): Plan | undefined {
  return Object.values(PLANS).find(
    (p) => p.monthlyPriceId === priceId || p.yearlyPriceId === priceId,
  );
}

/** Look up a plan by its internal ID */
export function getPlanById(id: PlanId): Plan {
  return PLANS[id];
}