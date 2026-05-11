/**
 * lib/analytics.ts
 *
 * Typed event tracking helpers for use across the app.
 *
 * Wraps both Vercel Analytics (custom events) and PostHog (product events)
 * so you call one function and both providers receive the event.
 *
 * Usage (client components):
 *   import { track } from "@/lib/analytics";
 *   track("form_submitted", { form_name: "Contact", fields: 3 });
 *
 * Usage (via hook):
 *   import { useAnalytics } from "@/lib/analytics";
 *   const { track } = useAnalytics();
 *   track("cta_clicked", { label: "Get started", location: "hero" });
 *
 * Adding new events:
 *   Add a key to the AnalyticsEvent type below. TypeScript will enforce
 *   the correct properties at every call site.
 */

"use client";

import { track as vercelTrack } from "@vercel/analytics";

// ── Event catalogue ───────────────────────────────────────────────────────────
// Define every event name and its properties here.
// This gives autocomplete and catches typos at build time.

export type AnalyticsEvent =
  | { name: "sign_up";           props: { method: "email" | "google" | "github" } }
  | { name: "sign_in";           props: { method: "email" | "google" | "github" } }
  | { name: "sign_out";          props?: Record<string, never> }
  | { name: "form_submitted";    props: { form_name: string; form_id: string } }
  | { name: "form_error";        props: { form_name: string; field?: string } }
  | { name: "cta_clicked";       props: { label: string; location: string } }
  | { name: "blog_post_viewed";  props: { slug: string; title: string } }
  | { name: "preview_opened";    props: { entity_type: "page" | "post"; entity_id: string } }
  | { name: "csv_exported";      props: { form_id: string; form_name: string; row_count: number } }
  // Escape hatch for one-off events during development — remove before shipping
  | { name: string;              props?: Record<string, unknown> };

// ── Core track function ───────────────────────────────────────────────────────

/**
 * Fires a typed analytics event to all configured providers.
 *
 * Safe to call server-side — providers that require the browser
 * (PostHog) are guarded with typeof window checks.
 */
export function track<E extends AnalyticsEvent>(
  name: E["name"],
  props?: E["props"],
): void {
  // ── Vercel Analytics ──────────────────────────────────────────────────
  // vercelTrack is a no-op outside Vercel deployments, so safe everywhere.
  try {
    vercelTrack(name, props as Record<string, string>);
  } catch {
    // Never let analytics failures propagate to the user
  }

  // ── PostHog ───────────────────────────────────────────────────────────
  // Only fires in the browser when PostHog is configured.
  if (
    typeof window !== "undefined" &&
    process.env.NEXT_PUBLIC_POSTHOG_KEY
  ) {
    void import("posthog-js").then(({ default: posthog }) => {
      posthog.capture(name, props);
    });
  }
}

// ── React hook ────────────────────────────────────────────────────────────────

/**
 * Hook version of track() — use in client components.
 * Returns a stable reference (no re-renders on call).
 */
export function useAnalytics() {
  return { track } as const;
}