/**
 * src/instrumentation.ts
 *
 * Next.js instrumentation hook. Runs once when the server starts.
 * This is the correct place to initialise Sentry server-side in Next 15+.
 *
 * Docs: https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config");
  }
}

/**
 * Capture unhandled errors from React Server Components and Server Actions.
 * Called automatically by Next.js — do not call manually.
 */
export const onRequestError = async (
  err: unknown,
  request: { path: string; method: string },
  context: { routeType: string }
) => {
  const { captureRequestError } = await import("@sentry/nextjs");
  captureRequestError(err, request, context);
};
