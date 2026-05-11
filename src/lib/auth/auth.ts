/**
 * lib/auth/auth.ts  (server-only)
 *
 * better-auth server configuration.
 *
 * AuthUser is defined explicitly here rather than inferred from
 * `auth.$Infer.Session` because better-auth does not automatically
 * reflect `additionalFields` into the TypeScript type. The explicit
 * interface matches what better-auth returns at runtime.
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

  database: prismaAdapter(prisma, { provider: "postgresql" }),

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

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail({ to: user.email, name: user.name, url });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail({ to: user.email, name: user.name, url });
    },
  },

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

  account: {
    accountLinking: {
      enabled:          true,
      trustedProviders: ["google", "github"],
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge:  60 * 5,
    },
  },

  plugins: [
    nextCookies(),
  ],
});

// ── Types ─────────────────────────────────────────────────────────────────────

/**
 * Explicit user type that includes `role`.
 *
 * better-auth's `$Infer.Session.user` does not include `additionalFields`
 * in its TypeScript type even when they are configured. We define AuthUser
 * manually to match the runtime shape better-auth actually returns.
 */
export interface AuthUser {
  id:            string;
  email:         string;
  name:          string;
  image?:        string | null;
  emailVerified: boolean;
  role:          string;
  createdAt:     Date;
  updatedAt:     Date;
}

export type Session = typeof auth.$Infer.Session;