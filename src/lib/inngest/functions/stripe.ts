/**
 * lib/inngest/functions/stripe.ts
 *
 * Handles Stripe webhook events asynchronously via Inngest.
 *
 * Flow:
 *   1. /api/stripe/webhook verifies the signature and fires "stripe/webhook.received"
 *   2. Returns 200 to Stripe immediately (no timeout risk)
 *   3. This function picks up the event, checks idempotency, then routes it
 *
 * Idempotency:
 *   Stripe may deliver the same event more than once. We record each processed
 *   eventId in the StripeWebhookEvent table and skip duplicates.
 *
 * Supported events:
 *   checkout.session.completed        — provision access after payment
 *   customer.subscription.updated     — sync status + period end to User row
 *   customer.subscription.deleted     — revoke access
 *   invoice.payment_failed            — mark past_due, notify user
 */

import Stripe from "stripe";
import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe/client";

// ── Handler ───────────────────────────────────────────────────────────────────

export const processStripeWebhook = inngest.createFunction(
  {
    id: "process-stripe-webhook",
    name: "Process Stripe webhook",
    retries: 5,
    // Each Stripe event is processed exactly once — safe to replay
    idempotency: "event.data.eventId",
  },
  { event: "stripe/webhook.received" },
  async ({ event, step }) => {
    const { eventId, eventType, payload } = event.data;

    // ── Idempotency guard ──────────────────────────────────────────────────
    const alreadyProcessed = await step.run("check-idempotency", async () => {
      const existing = await db.stripeWebhookEvent.findUnique({
        where: { stripeEventId: eventId },
      });
      return Boolean(existing);
    });

    if (alreadyProcessed) {
      return { skipped: true, reason: "Already processed", eventId };
    }

    // ── Route by event type ────────────────────────────────────────────────
    await step.run("handle-event", async () => {
      switch (eventType) {
        case "checkout.session.completed":
          await handleCheckoutCompleted(payload as Stripe.CheckoutSession);
          break;

        case "customer.subscription.updated":
          await handleSubscriptionUpdated(payload as Stripe.Subscription);
          break;

        case "customer.subscription.deleted":
          await handleSubscriptionDeleted(payload as Stripe.Subscription);
          break;

        case "invoice.payment_failed":
          await handlePaymentFailed(payload as Stripe.Invoice);
          break;

        default:
          // Unhandled event — not an error, just a no-op
          break;
      }
    });

    // ── Mark as processed ──────────────────────────────────────────────────
    await step.run("record-processed", async () => {
      await db.stripeWebhookEvent.create({
        data: {
          stripeEventId: eventId,
          eventType,
          processedAt: new Date(),
        },
      });
    });

    return { processed: true, eventType, eventId };
  }
);

// ── Event handlers ────────────────────────────────────────────────────────────

async function handleCheckoutCompleted(session: Stripe.CheckoutSession) {
  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;

  if (!customerId) return;

  // Retrieve the full subscription object
  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id;

  if (!subscriptionId) return;

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  await db.user.update({
    where: { stripeCustomerId: customerId },
    data: {
      stripeSubscriptionId: subscription.id,
      stripeSubscriptionStatus: subscription.status,
      stripePriceId: subscription.items.data[0]?.price.id ?? null,
      stripeCurrentPeriodEnd: new Date(
        subscription.current_period_end * 1000
      ),
    },
  });
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id;

  if (!customerId) return;

  await db.user.update({
    where: { stripeCustomerId: customerId },
    data: {
      stripeSubscriptionId: subscription.id,
      stripeSubscriptionStatus: subscription.status,
      stripePriceId: subscription.items.data[0]?.price.id ?? null,
      stripeCurrentPeriodEnd: new Date(
        subscription.current_period_end * 1000
      ),
    },
  });
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id;

  if (!customerId) return;

  await db.user.update({
    where: { stripeCustomerId: customerId },
    data: {
      stripeSubscriptionId: null,
      stripeSubscriptionStatus: "canceled",
      stripePriceId: null,
      stripeCurrentPeriodEnd: null,
    },
  });
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId =
    typeof invoice.customer === "string"
      ? invoice.customer
      : invoice.customer?.id;

  if (!customerId) return;

  await db.user.update({
    where: { stripeCustomerId: customerId },
    data: { stripeSubscriptionStatus: "past_due" },
  });
}
