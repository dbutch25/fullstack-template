/**
 * lib/env.ts
 *
 * Single source of truth for all environment variables.
 * Validated with Zod at startup — if anything is missing or malformed
 * the process throws immediately rather than failing silently at runtime.
 */

import { z } from "zod";

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  DATABASE_URL: z.string().refine(
    (s) => /^(prisma\+postgres|prisma|postgresql|postgres):\/\//.test(s),
    "DATABASE_URL must start with prisma+postgres://, prisma://, or postgresql://",
  ),

  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL:    z.string().url(),

  GOOGLE_CLIENT_ID:     z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),

  GITHUB_CLIENT_ID:     z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),

  RESEND_API_KEY:    z.string().startsWith("re_"),
  RESEND_FROM_EMAIL: z.string().email(),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY:    z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),

  UPSTASH_REDIS_REST_URL:   z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),

  SENTRY_DSN:        z.string().url().optional(),
  SENTRY_ORG:        z.string().optional(),
  SENTRY_PROJECT:    z.string().optional(),
  SENTRY_AUTH_TOKEN: z.string().optional(),

  // ── Stripe ──────────────────────────────────────────────────────────────
  // Get these from https://dashboard.stripe.com/apikeys
  // Use test keys (sk_test_...) in development, live keys in production.
  //
  // STRIPE_SECRET_KEY      → Dashboard → Developers → API keys → Secret key
  // STRIPE_WEBHOOK_SECRET  → Dashboard → Developers → Webhooks → Signing secret
  //                          Add endpoint: https://yourdomain.com/api/stripe/webhook
  //                          Events to listen for: see app/api/stripe/webhook/route.ts
  STRIPE_SECRET_KEY:     z.string().startsWith("sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
});

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL:               z.string().url(),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z.string().min(1),
  NEXT_PUBLIC_SENTRY_DSN:            z.string().url().optional(),
  NEXT_PUBLIC_POSTHOG_KEY:           z.string().startsWith("phc_").optional(),
  NEXT_PUBLIC_POSTHOG_HOST:          z.string().url().optional(),

  // Stripe publishable key — safe to expose to the browser.
  // Dashboard → Developers → API keys → Publishable key
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
});

const serverParsed = serverSchema.safeParse(process.env);
if (!serverParsed.success) {
  console.error(
    "❌  Invalid server environment variables:\n",
    JSON.stringify(serverParsed.error.flatten().fieldErrors, null, 2),
  );
  throw new Error("Invalid server environment variables — see above.");
}

const clientParsed = clientSchema.safeParse({
  NEXT_PUBLIC_APP_URL:                process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME:  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  NEXT_PUBLIC_SENTRY_DSN:             process.env.NEXT_PUBLIC_SENTRY_DSN,
  NEXT_PUBLIC_POSTHOG_KEY:            process.env.NEXT_PUBLIC_POSTHOG_KEY,
  NEXT_PUBLIC_POSTHOG_HOST:           process.env.NEXT_PUBLIC_POSTHOG_HOST,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
});
if (!clientParsed.success) {
  console.error(
    "❌  Invalid public environment variables:\n",
    JSON.stringify(clientParsed.error.flatten().fieldErrors, null, 2),
  );
  throw new Error("Invalid public environment variables — see above.");
}

export const env = {
  ...serverParsed.data,
  ...clientParsed.data,
};