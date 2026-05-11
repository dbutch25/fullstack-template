/**
 * lib/auth/client.ts  (client-safe)
 *
 * better-auth browser client — provides React hooks and sign-in/out helpers.
 * Import this in client components ("use client") only.
 *
 * Usage:
 *   import { authClient, signIn, signOut, useSession } from "@/lib/auth/client";
 *
 *   // Hook (re-renders on session change)
 *   const { data: session, isPending } = useSession();
 *
 *   // Imperative (inside event handlers)
 *   await signIn.email({ email, password, callbackURL: "/dashboard" });
 *   await signIn.social({ provider: "google", callbackURL: "/dashboard" });
 *   await signOut();
 */

import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [
    adminClient(), // exposes authClient.admin.* for user management in admin UI
  ],
});

// Named exports for the most common operations — avoids verbose authClient.*
export const {
  signIn,
  signUp,
  signOut,
  useSession,
  getSession,
  sendVerificationEmail,
  forgetPassword,
  resetPassword,
} = authClient;