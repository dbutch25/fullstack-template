/**
 * lib/auth/auth.ts  (server-only)
 *
 * better-auth server configuration.
 *
 * Providers:
 *   - Email + password (with email verification via Resend)
 *   - Google OAuth
 *   - GitHub OAuth
 *
 * Role system:
 *   - `role` is stored on the User model (default: "USER")
 *   - `additionalFields` injects `role` into every session token so that
 *     requireAdmin() can check it without an extra DB round-trip.
 *   - To promote a user run: npm run db:promote -- your@email.com
 */

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { sendVerificationEmail, sendResetPasswordEmail } from "@/lib/email/send";

export const auth = betterAuth({
  appName: "CMS",
  baseURL: env.BETTER_AUTH_URL,
  secret:  env.BETTER_AUTH_SECRET,

  // ── Database ──────────────────────────────────────────────────────────
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  // ── User extensions ───────────────────────────────────────────────────
  // Adds `role` to every session token — reads from the `role` column on
  // the User model. `input: false` means users cannot set their own role.
  user: {
    additionalFields: {
      role: {
        type:         "string",
        defaultValue: "USER",
        required:     false,
        input:        false,
      },
    },
  },

  // ── Email + password ──────────────────────────────────────────────────
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail({ to: user.email, name: user.name, url });
    },
  },

  // ── Email verification ────────────────────────────────────────────────
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail({ to: user.email, name: user.name, url });
    },
  },

  // ── OAuth providers ───────────────────────────────────────────────────
  socialProviders: {
    google: {
      clientId:     env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
    github: {
      clientId:     env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    },
  },

  // ── Account linking ───────────────────────────────────────────────────
  // Same email across providers → link to one user, not two accounts
  account: {
    accountLinking: {
      enabled:          true,
      trustedProviders: ["google", "github"],
    },
  },

  // ── Session ───────────────────────────────────────────────────────────
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24,       // refresh once per day
    cookieCache: {
      enabled: true,
      maxAge:  60 * 5,             // 5-min cookie cache reduces DB reads
    },
  },

  // ── Plugins ───────────────────────────────────────────────────────────
  plugins: [
    nextCookies(), // must be last — handles Set-Cookie for server actions
  ],
});

export type Session  = typeof auth.$Infer.Session;
export type AuthUser = Session["user"] & { role: string };