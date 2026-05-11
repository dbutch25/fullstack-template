"use server";

/**
 * lib/cms/billing.actions.ts
 *
 * Server actions for Stripe billing flows.
 */

import { z }                               from "zod";
import { requireUser }                     from "@/lib/auth/server";
import { stripe }                          from "@/lib/stripe";
import { createOrRetrieveCustomer }        from "@/lib/stripe/customer";
import { PLANS, PAID_PRICE_IDS }           from "@/lib/stripe/products";
import { action }                          from "./action";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// ── Checkout ──────────────────────────────────────────────────────────────────

export async function createCheckoutSession(input: unknown) {
  return action(
    z.object({
      priceId:     z.string().min(1),
      successPath: z.string().default("/dashboard"),
      cancelPath:  z.string().default("/pricing"),
    }),
    input,
    async ({ priceId, successPath, cancelPath }) => {
      const session = await requireUser();
      const user    = session.user;

      if (!PAID_PRICE_IDS.includes(priceId)) {
        throw new Error("Invalid price ID");
      }

      const customerId = await createOrRetrieveCustomer({
        userId: user.id,
        email:  user.email,
        name:   user.name,
      });

      const checkoutSession = await stripe.checkout.sessions.create({
        customer:   customerId,
        mode:       "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${APP_URL}${successPath}?checkout=success`,
        cancel_url:  `${APP_URL}${cancelPath}?checkout=canceled`,
        allow_promotion_codes:      true,
        billing_address_collection: "auto",
        subscription_data: {
          metadata: { userId: user.id },
        },
      });

      if (!checkoutSession.url) {
        throw new Error("Failed to create checkout session");
      }

      return { url: checkoutSession.url };
    },
  );
}

// ── Billing portal ────────────────────────────────────────────────────────────

export async function createPortalSession(input: unknown) {
  return action(
    z.object({
      returnPath: z.string().default("/dashboard"),
    }),
    input,
    async ({ returnPath }) => {
      const session = await requireUser();
      const user    = session.user;

      const { prisma } = await import("@/lib/db");
      const dbUser = await prisma.user.findUniqueOrThrow({
        where:  { id: user.id },
        select: { stripeCustomerId: true },
      });

      if (!dbUser.stripeCustomerId) {
        throw new Error("No billing account found. Please subscribe first.");
      }

      const portalSession = await stripe.billingPortal.sessions.create({
        customer:   dbUser.stripeCustomerId,
        return_url: `${APP_URL}${returnPath}`,
      });

      return { url: portalSession.url };
    },
  );
}