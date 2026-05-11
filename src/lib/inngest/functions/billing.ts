/**
 * lib/inngest/functions/billing.ts
 *
 * Background jobs for subscription lifecycle management.
 *
 * Functions:
 *   checkExpiringSubscriptions  — cron: runs daily, fans out reminder events
 *   sendExpiryReminder          — sends the actual "expires in N days" email
 */

import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { resend } from "@/lib/email/resend";
import { SubscriptionExpiryEmail } from "@/lib/email/templates/subscription-expiry";
import { siteConfig } from "@/lib/config/site";
import { render } from "@react-email/render";
import { differenceInDays, parseISO } from "date-fns";

// ── Scheduled expiry check ────────────────────────────────────────────────────

/**
 * Runs daily at 09:00 UTC. Scans for subscriptions expiring in exactly
 * 7, 3, or 1 day(s) and fans out one billing/subscription.expiry-reminder
 * event per qualifying user.
 *
 * Fan-out keeps each reminder idempotent and retryable independently —
 * one bad email address doesn't block all the others.
 */
export const checkExpiringSubscriptions = inngest.createFunction(
  {
    id: "check-expiring-subscriptions",
    name: "Daily subscription expiry check",
    retries: 2,
  },
  { cron: "0 9 * * *" }, // 09:00 UTC every day
  async ({ step }) => {
    const REMIND_AT_DAYS = [7, 3, 1];

    const users = await step.run("fetch-expiring-users", async () => {
      const now = new Date();
      const upper = new Date(now);
      upper.setDate(upper.getDate() + 8); // fetch up to 8 days ahead

      return db.user.findMany({
        where: {
          stripeSubscriptionStatus: "active",
          stripeCurrentPeriodEnd: {
            gte: now,
            lte: upper,
          },
        },
        select: {
          id: true,
          email: true,
          name: true,
          stripeCurrentPeriodEnd: true,
        },
      });
    });

    const events = users
      .map((user) => {
        const daysLeft = differenceInDays(
          user.stripeCurrentPeriodEnd!,
          new Date()
        );
        if (!REMIND_AT_DAYS.includes(daysLeft)) return null;
        return {
          name: "billing/subscription.expiry-reminder" as const,
          data: {
            userId: user.id,
            email: user.email,
            name: user.name,
            expiresAt: user.stripeCurrentPeriodEnd!.toISOString(),
            daysLeft,
          },
        };
      })
      .filter(Boolean);

    if (events.length > 0) {
      await inngest.send(events as Parameters<typeof inngest.send>[0]);
    }

    return { checked: users.length, reminded: events.length };
  }
);

// ── Expiry reminder email ─────────────────────────────────────────────────────

/**
 * Sends the "your subscription expires in N days" email.
 * One event per user per reminder window — idempotency prevents duplicates
 * if the daily cron fires twice (e.g. after a Vercel redeploy).
 *
 * Retries: 3 attempts
 */
export const sendExpiryReminder = inngest.createFunction(
  {
    id: "send-expiry-reminder",
    name: "Send subscription expiry reminder",
    retries: 3,
    // One reminder per user per daysLeft value — safe to reprocess
    idempotency: "event.data.userId + '-' + event.data.daysLeft",
  },
  { event: "billing/subscription.expiry-reminder" },
  async ({ event, step }) => {
    const { email, name, expiresAt, daysLeft } = event.data;

    const html = await step.run("render-email", async () => {
      return render(
        SubscriptionExpiryEmail({
          name,
          expiresAt,
          daysLeft,
          billingUrl: `${siteConfig.url}/dashboard/billing`,
        })
      );
    });

    const result = await step.run("send-email", async () => {
      return resend.emails.send({
        from: `${siteConfig.name} <billing@${siteConfig.domain}>`,
        to: email,
        subject: `Your subscription expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
        html,
      });
    });

    return { sent: true, daysLeft, resendId: result.data?.id };
  }
);
