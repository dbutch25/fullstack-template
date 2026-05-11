/**
 * app/api/auth/[...all]/route.ts
 *
 * Catch-all route handler for better-auth.
 *
 * Handles all auth API endpoints:
 *   POST /api/auth/sign-in/email
 *   POST /api/auth/sign-up/email
 *   POST /api/auth/sign-out
 *   GET  /api/auth/callback/google
 *   GET  /api/auth/callback/github
 *   POST /api/auth/forget-password
 *   POST /api/auth/reset-password
 *   POST /api/auth/send-verification-email
 *   GET  /api/auth/verify-email
 *   GET  /api/auth/session
 *   ... and any other endpoints added by plugins
 */

import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/auth";

export const { GET, POST } = toNextJsHandler(auth);