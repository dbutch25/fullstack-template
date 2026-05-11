/**
 * lib/inngest/functions/email.ts
 *
 * Inngest functions for outbound email.
 *
 * These replace the `void sendX().catch(console.error)` pattern in server
 * actions. Every email is now queued, retried up to 3× on failure, and
 * visible in the Inngest dashboard with full event history.
 *
 * Functions:
 *   sendFormNotification  — notifies form owners of new submissions
 *   sendWelcomeEmail      — welcome email 60 s after sign-up
 *   sendPasswordReset     — queued password-reset email
 */

import { inngest } from "@/lib/inngest/client";
import { resend } from "@/lib/email/resend";
import { FormSubmissionEmail } from "@/lib/email/templates/form-submission";
import { WelcomeEmail } from "@/lib/email/templates/welcome";
import { ResetPasswordEmail } from "@/lib/email/templates/reset-password";
import { siteConfig } from "@/lib/config/site";
import { render } from "@react-email/render";

// ── Form submission notification ──────────────────────────────────────────────

/**
 * Sends a notification email to form owners when a new submission arrives.
 *
 * Triggered by: submitForm() server action
 * Idempotency key: submissionId — duplicate events are silently skipped.
 * Retries: 3 attempts with exponential backoff
 */
export const sendFormNotification = inngest.createFunction(
  {
    id: "send-form-notification",
    name: "Send form submission notification",
    retries: 3,
    idempotency: "event.data.submissionId",
  },
  { event: "email/form.submitted" },
  async ({ event, step }) => {
    const { to, formName, formData, submissionId } = event.data;

    if (to.length === 0) {
      return { skipped: true, reason: "No recipients configured for this form" };
    }

    const html = await step.run("render-email", async () => {
      return render(
        FormSubmissionEmail({ formName, formData, submissionId })
      );
    });

    const result = await step.run("send-email", async () => {
      return resend.emails.send({
        from: `${siteConfig.name} <notifications@${siteConfig.domain}>`,
        to,
        subject: `New submission: ${formName}`,
        html,
      });
    });

    return { sent: true, recipients: to.length, resendId: result.data?.id };
  }
);

// ── Welcome email ─────────────────────────────────────────────────────────────

/**
 * Sends a welcome email to new users after sign-up.
 * Delayed 60 seconds so the user finishes email verification first.
 *
 * Triggered by: your sign-up server action or a better-auth hook
 * Retries: 2 attempts
 */
export const sendWelcomeEmail = inngest.createFunction(
  {
    id: "send-welcome-email",
    name: "Send welcome email",
    retries: 2,
    idempotency: "event.data.userId",
  },
  { event: "email/user.welcome" },
  async ({ event, step }) => {
    const { email, name } = event.data;

    // Give the user 60 seconds to land on the verified screen before the
    // welcome email arrives in their inbox.
    await step.sleep("delay-for-verification", "60s");

    const html = await step.run("render-email", async () => {
      return render(WelcomeEmail({ name, appUrl: siteConfig.url }));
    });

    const result = await step.run("send-email", async () => {
      return resend.emails.send({
        from: `${siteConfig.name} <hello@${siteConfig.domain}>`,
        to: email,
        subject: `Welcome to ${siteConfig.name}`,
        html,
      });
    });

    return { sent: true, resendId: result.data?.id };
  }
);

// ── Password reset email ──────────────────────────────────────────────────────

/**
 * Queued password-reset email. Decouples the reset request response time
 * from Resend API latency and gives automatic retries on transient failures.
 *
 * Triggered by: /api/auth/[...all] (hooked via better-auth's sendResetPassword)
 * Retries: 3 attempts
 */
export const sendPasswordResetEmail = inngest.createFunction(
  {
    id: "send-password-reset-email",
    name: "Send password reset email",
    retries: 3,
    // Throttle to 5 resets per email per 10 minutes to prevent abuse
    throttle: {
      count: 5,
      period: "10m",
      key: "event.data.email",
    },
  },
  { event: "email/password.reset" },
  async ({ event, step }) => {
    const { email, resetUrl, expiresInMinutes } = event.data;

    const html = await step.run("render-email", async () => {
      return render(
        ResetPasswordEmail({ resetUrl, expiresInMinutes })
      );
    });

    const result = await step.run("send-email", async () => {
      return resend.emails.send({
        from: `${siteConfig.name} <no-reply@${siteConfig.domain}>`,
        to: email,
        subject: `Reset your ${siteConfig.name} password`,
        html,
      });
    });

    return { sent: true, resendId: result.data?.id };
  }
);
