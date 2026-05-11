/**
 * lib/inngest/functions/scheduled.ts
 *
 * Cron-scheduled background jobs.
 *
 * Note on date serialization:
 *   Inngest v4 serializes step.run() return values to JSON, converting Date
 *   objects to ISO strings. ExpiringUser.stripeCurrentPeriodEnd is therefore
 *   typed as `string | null` (not Date) to match what Inngest hands back.
 */

import { inngest }     from "@/lib/inngest/client";
import type { Events } from "@/lib/inngest/client";
import { prisma }      from "@/lib/db";

// ── Types ─────────────────────────────────────────────────────────────────────

// Dates are serialized to ISO strings by Inngest's step.run() JSON boundary
interface ExpiringUser {
  id:                     string;
  email:                  string;
  name:                   string;
  stripeCurrentPeriodEnd: string | null;
}

// ── Subscription expiry reminders ─────────────────────────────────────────────

export const subscriptionExpiryReminder = inngest.createFunction(
  {
    id:       "subscription-expiry-reminder",
    name:     "Send subscription expiry reminders",
    triggers: [{ cron: "0 9 * * *" }],
  },
  async ({ step }) => {
    const now        = new Date();
    const targetDays = [7, 3];
    let totalSent    = 0;

    for (const days of targetDays) {
      const windowStart = new Date(now);
      const windowEnd   = new Date(now);

      windowStart.setDate(windowStart.getDate() + days);
      windowStart.setHours(0, 0, 0, 0);
      windowEnd.setDate(windowEnd.getDate() + days);
      windowEnd.setHours(23, 59, 59, 999);

      // step.run() serializes the return to JSON — dates become ISO strings
      const expiringUsers = await step.run(
        `find-expiring-${days}d`,
        async (): Promise<ExpiringUser[]> => {
          const users = await prisma.user.findMany({
            where: {
              stripeSubscriptionStatus: "active",
              stripeCurrentPeriodEnd:   { gte: windowStart, lte: windowEnd },
            },
            select: {
              id:                     true,
              email:                  true,
              name:                   true,
              stripeCurrentPeriodEnd: true,
            },
          });
          // Convert Date → string here, before the JSON boundary
          return users.map((u) => ({
            ...u,
            stripeCurrentPeriodEnd: u.stripeCurrentPeriodEnd?.toISOString() ?? null,
          }));
        },
      );

      if (expiringUsers.length === 0) continue;

      await step.sendEvent(
        `send-reminders-${days}d`,
        expiringUsers.map((user: ExpiringUser) => ({
          name: "billing/subscription.expiry-reminder" as const,
          data: {
            userId:    user.id,
            email:     user.email,
            name:      user.name,
            expiresAt: user.stripeCurrentPeriodEnd ?? "",
            daysLeft:  days,
          },
        })),
      );

      totalSent += expiringUsers.length;
    }

    return { totalSent };
  },
);

// ── Expiry reminder email (per user) ──────────────────────────────────────────

export const sendExpiryReminderEmail = inngest.createFunction(
  {
    id:       "send-expiry-reminder-email",
    name:     "Send subscription expiry reminder email",
    retries:  3,
    triggers: [{ event: "billing/subscription.expiry-reminder" }],
  },
  async ({ event, step }) => {
    const { email, name, daysLeft, expiresAt } =
      event.data as Events["billing/subscription.expiry-reminder"]["data"];

    await step.run("send-email", async () => {
      // TODO: add sendSubscriptionExpiryEmail to lib/email/send.ts
      console.log(
        `[inngest] Expiry reminder → ${email} (${name}): ${daysLeft} days left, expires ${expiresAt}`,
      );
    });

    return { sent: true, to: email, daysLeft };
  },
);

// ── Webhook event cleanup ─────────────────────────────────────────────────────

export const cleanupWebhookEvents = inngest.createFunction(
  {
    id:       "cleanup-webhook-events",
    name:     "Clean up old Stripe webhook events",
    triggers: [{ cron: "0 2 * * 0" }],
  },
  async ({ step }) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);

    const { count } = await step.run("delete-old-events", async () => {
      return prisma.stripeWebhookEvent.deleteMany({
        where: { processedAt: { lt: cutoff } },
      });
    });

    return { deletedCount: count, cutoff: cutoff.toISOString() };
  },
);