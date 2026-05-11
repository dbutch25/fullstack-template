/**
 * lib/inngest/client.ts
 *
 * Central Inngest client with fully-typed event schemas.
 *
 * All events that flow through Inngest are declared here so every
 * function gets autocomplete on event.data and mis-typed payloads
 * are caught at compile time rather than runtime.
 *
 * Usage (sending an event):
 *   import { inngest } from "@/lib/inngest/client";
 *   await inngest.send({ name: "email/form.submitted", data: { ... } });
 */

import { Inngest, EventSchemas } from "inngest";

// ── Event schema map ──────────────────────────────────────────────────────────

type Events = {
  // ── Email ──────────────────────────────────────────────────────────────────

  /**
   * Triggered when a visitor submits any CMS form.
   * The form handler fires this instead of calling Resend directly —
   * Inngest handles retries, backoff, and delivery visibility.
   */
  "email/form.submitted": {
    data: {
      to: string[];           // recipient email addresses (form owner notifications)
      formName: string;       // human-readable form name for the email subject
      formId: string;         // CMS form ID for linking back from the email
      submissionId: string;   // submission ID for dedup / idempotency
      formData: Record<string, string>; // field label → value pairs
    };
  };

  /**
   * Triggered after a new user signs up and verifies their email.
   * Delayed 60 seconds so they're not hit mid-verification flow.
   */
  "email/user.welcome": {
    data: {
      userId: string;
      email: string;
      name: string;
    };
  };

  /**
   * Triggered when a user requests a password reset — wraps better-auth's
   * own reset flow so the email is queued + retried rather than fire-and-forget.
   */
  "email/password.reset": {
    data: {
      email: string;
      resetUrl: string;      // the full signed reset URL
      expiresInMinutes: number;
    };
  };

  // ── Stripe ─────────────────────────────────────────────────────────────────

  /**
   * Fired by the /api/stripe/webhook route immediately after signature
   * verification. Returns 200 to Stripe right away; heavy processing happens
   * here asynchronously with automatic retries.
   */
  "stripe/webhook.received": {
    data: {
      eventId: string;    // Stripe event ID (evt_xxx) — used for idempotency
      eventType: string;  // e.g. "customer.subscription.updated"
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      payload: any;       // raw Stripe event object
    };
  };

  // ── Billing ────────────────────────────────────────────────────────────────

  /**
   * Fired by the scheduled expiry-check function.
   * Sends a "your subscription expires in N days" reminder to the user.
   */
  "billing/subscription.expiry-reminder": {
    data: {
      userId: string;
      email: string;
      name: string;
      expiresAt: string;   // ISO date string
      daysLeft: number;    // 7, 3, or 1
    };
  };
};

// ── Client ────────────────────────────────────────────────────────────────────

export const inngest = new Inngest({
  id: "fullstack-template",
  schemas: new EventSchemas().fromRecord<Events>(),
});
