"use client";

/**
 * app/error.tsx
 *
 * Catches runtime errors thrown inside the root layout's children.
 * Unlike global-error.tsx, the root layout (nav, theme, fonts) stays intact.
 *
 * Sentry is called automatically via instrumentation.ts onRequestError for
 * server errors. This client boundary handles client-side throws.
 */

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import Link from "next/link";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-4 text-center">
      <p className="mb-3 text-xs font-medium uppercase tracking-widest text-destructive">
        Error
      </p>
      <h1 className="mb-3 text-4xl font-bold tracking-tight">
        Something went wrong
      </h1>
      <p className="mb-8 max-w-[40ch] text-muted-foreground">
        An unexpected error occurred. Our team has been notified.
      </p>
      {error.digest && (
        <p className="mb-8 font-mono text-xs text-muted-foreground/60">
          ID: {error.digest}
        </p>
      )}
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-md border border-input px-4 text-sm font-medium transition-colors hover:bg-accent"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
