/**
 * app/api/stripe/webhook/route.ts
 *
 * Stripe webhook receiver.
 *
 * Responsibilities (intentionally minimal):
 *   1. Verify the Stripe-Signature header — reject anything unsigned
 *   2. Fire a "stripe/webhook.received" Inngest event with the raw payload
 *   3. Return 200 immediately so Stripe marks the event as delivered
 *
 * All business logic (DB updates, emails, etc.) lives in
 * lib/inngest/functions/stripe.ts and runs asynchronously with retries.
 *
 * Why this separation?
 *   Stripe times out webhooks at 30 s. Inngest functions can run for minutes.
 *   Separating them means slow DB queries or Resend latency can never cause
 *   Stripe to retry a webhook that was already received.
 */

import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { inngest } from "@/lib/inngest/client";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const body = await req.text(); // must be raw text for signature verification
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[stripe/webhook] Signature verification failed:", message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Hand off to Inngest — returns 200 to Stripe before any processing begins
  await inngest.send({
    name: "stripe/webhook.received",
    data: {
      eventId: event.id,
      eventType: event.type,
      payload: event.data.object,
    },
  });

  return NextResponse.json({ received: true });
}
