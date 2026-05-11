/**
 * sentry.server.config.ts
 * Auto-initialised by Next.js before any server-side code runs.
 */
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 1.0,
  debug: false,
  // Captures all unhandled promise rejections and uncaught exceptions on the server
});
