/**
 * INNGEST USAGE EXAMPLES
 * ─────────────────────────────────────────────────────────────────────────────
 * Drop-in replacements for the current fire-and-forget email pattern.
 * These show how to migrate existing server actions to use Inngest.
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. FORM SUBMISSIONS (lib/cms/forms.actions.ts)
//
// BEFORE (fire-and-forget, no retries):
//   void sendFormSubmissionEmail({ to, formName, formData }).catch(console.error);
//
// AFTER (queued, 3× retries, visible in Inngest dashboard):
// ─────────────────────────────────────────────────────────────────────────────

import { inngest } from "@/lib/inngest/client";

// In your submitForm() server action:
async function exampleSubmitForm() {
  // ... save submission to DB first, get submissionId back ...
  const submissionId = "sub_xxx";
  const form = { id: "form_xxx", name: "Contact", notifyEmails: ["admin@example.com"] };
  const fieldValues = { Name: "Jane", Message: "Hello" };

  await inngest.send({
    name: "email/form.submitted",
    data: {
      to: form.notifyEmails,
      formName: form.name,
      formId: form.id,
      submissionId,
      formData: fieldValues,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. WELCOME EMAIL (after sign-up + email verification)
//
// Hook this into better-auth's databaseHooks.user.create, or call it from
// your sign-up server action after the user is created.
// ─────────────────────────────────────────────────────────────────────────────

async function exampleSendWelcome(user: { id: string; email: string; name: string }) {
  await inngest.send({
    name: "email/user.welcome",
    data: {
      userId: user.id,
      email: user.email,
      name: user.name,
    },
  });
  // Inngest delays 60 s automatically — no setTimeout needed here
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. BETTER-AUTH PASSWORD RESET HOOK (lib/auth.ts)
//
// Wire this into better-auth's emailAndPassword.sendResetPassword option
// instead of calling Resend directly.
// ─────────────────────────────────────────────────────────────────────────────

// In your betterAuth({ ... }) config:
//
// emailAndPassword: {
//   enabled: true,
//   sendResetPassword: async ({ user, url }) => {
//     await inngest.send({
//       name: "email/password.reset",
//       data: {
//         email: user.email,
//         resetUrl: url,
//         expiresInMinutes: 60,
//       },
//     });
//   },
// },

// ─────────────────────────────────────────────────────────────────────────────
// 4. ENVIRONMENT VARIABLES TO ADD (.env.local)
// ─────────────────────────────────────────────────────────────────────────────

// INNGEST_EVENT_KEY="your-inngest-event-key"
// INNGEST_SIGNING_KEY="your-inngest-signing-key"

// Get both from: https://app.inngest.com → your app → Event Keys / Signing Key

// ─────────────────────────────────────────────────────────────────────────────
// 5. LOCAL DEV WORKFLOW
// ─────────────────────────────────────────────────────────────────────────────

// Terminal 1: next dev
// Terminal 2: npx inngest-cli@latest dev
//
// Then visit http://localhost:8288 to see the Inngest dev UI.
// All functions are listed, events appear in real-time, and you can
// replay any failed run with one click.

export {};
