/**
 * lib/inngest/index.ts
 *
 * Re-exports every Inngest function so the serve handler stays clean.
 * Add new functions here as the project grows.
 *
 * Usage in app/api/inngest/route.ts:
 *   import { functions } from "@/lib/inngest";
 */

export { inngest } from "./client";

export {
  sendFormNotification,
  sendWelcomeEmail,
  sendPasswordResetEmail,
} from "./functions/email";

export {
  checkExpiringSubscriptions,
  sendExpiryReminder,
} from "./functions/billing";

export {
  processStripeWebhook,
} from "./functions/stripe";

// ── Typed function list for serve() ───────────────────────────────────────────

import {
  sendFormNotification,
  sendWelcomeEmail,
  sendPasswordResetEmail,
} from "./functions/email";

import {
  checkExpiringSubscriptions,
  sendExpiryReminder,
} from "./functions/billing";

import { processStripeWebhook } from "./functions/stripe";

export const functions = [
  sendFormNotification,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  checkExpiringSubscriptions,
  sendExpiryReminder,
  processStripeWebhook,
];
