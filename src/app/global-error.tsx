"use client";

/**
 * app/global-error.tsx
 *
 * Last-resort error boundary. Catches errors that escape every other boundary,
 * including errors inside the root layout itself.
 *
 * Replaces the entire <html> tree — must include its own <html> + <body>.
 * Automatically reported to Sentry via useEffect.
 */

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#0a0a0a",
          color: "#fafafa",
          padding: "2rem",
          textAlign: "center",
        }}
      >
        <p
          style={{
            fontSize: "0.75rem",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#ef4444",
            marginBottom: "1rem",
          }}
        >
          Something went wrong
        </p>
        <h1
          style={{
            fontSize: "clamp(2rem, 8vw, 4rem)",
            fontWeight: 700,
            margin: "0 0 1rem",
            lineHeight: 1.1,
          }}
        >
          Unexpected error
        </h1>
        <p
          style={{
            color: "#a1a1aa",
            maxWidth: "30ch",
            marginBottom: "2rem",
            lineHeight: 1.6,
          }}
        >
          An unrecoverable error occurred. The team has been notified.
        </p>
        {error.digest && (
          <p
            style={{
              fontSize: "0.75rem",
              color: "#52525b",
              fontFamily: "monospace",
              marginBottom: "2rem",
            }}
          >
            Error ID: {error.digest}
          </p>
        )}
        <button
          onClick={reset}
          style={{
            padding: "0.625rem 1.5rem",
            background: "#fafafa",
            color: "#0a0a0a",
            border: "none",
            borderRadius: "0.375rem",
            fontWeight: 500,
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
