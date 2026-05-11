/**
 * lib/stripe.ts  (server-only)
 *
 * Typed Stripe client singleton.
 * Install: npm install stripe
 */

import "server-only";
import Stripe from "stripe";
import { env } from "@/lib/env";

const globalForStripe = globalThis as unknown as { stripe?: Stripe };

export const stripe =
  globalForStripe.stripe ??
  new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-04-22.dahlia",
    typescript:  true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForStripe.stripe = stripe;
}