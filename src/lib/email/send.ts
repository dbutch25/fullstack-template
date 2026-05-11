/**
 * lib/email/send.ts  (server-only)
 *
 * All outbound transactional emails go through this file.
 * Each function is typed so callers know exactly what they need to pass.
 *
 * Adding a new email type:
 *   1. Create a template in lib/email/templates/<name>.tsx
 *   2. Add a send function here
 *   3. Call it from the relevant server action or auth hook
 */

import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";
import { VerifyEmail } from "./templates/verify-email";
import { ResetPasswordEmail } from "./templates/reset-password";
import { FormSubmissionEmail } from "./templates/form-submission";

const resend = new Resend(env.RESEND_API_KEY);

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Base send wrapper — logs errors in development, re-throws in production.
 * All public send functions use this internally.
 */
async function send(options: Parameters<typeof resend.emails.send>[0]) {
  const { data, error } = await resend.emails.send(options);
  if (error) {
    console.error("[email] send failed:", error);
    if (env.NODE_ENV === "production") throw new Error(error.message);
  }
  return data;
}

// ── Verification ──────────────────────────────────────────────────────────────

export async function sendVerificationEmail(opts: {
  to:   string;
  name: string;
  url:  string;
}) {
  return send({
    from:    env.RESEND_FROM_EMAIL,
    to:      opts.to,
    subject: "Verify your email address",
    react:   VerifyEmail({ name: opts.name, url: opts.url }),
  });
}

// ── Password reset ────────────────────────────────────────────────────────────

export async function sendResetPasswordEmail(opts: {
  to:   string;
  name: string;
  url:  string;
}) {
  return send({
    from:    env.RESEND_FROM_EMAIL,
    to:      opts.to,
    subject: "Reset your password",
    react:   ResetPasswordEmail({ name: opts.name, url: opts.url }),
  });
}

// ── Form submission notification ──────────────────────────────────────────────

export async function sendFormSubmissionEmail(opts: {
  to:       string[];
  formName: string;
  data:     Record<string, unknown>;
}) {
  // No recipients = nothing to send; not an error
  if (opts.to.length === 0) return;

  return send({
    from:    env.RESEND_FROM_EMAIL,
    to:      opts.to,
    subject: `New submission: ${opts.formName}`,
    react:   FormSubmissionEmail({ formName: opts.formName, data: opts.data }),
  });
}