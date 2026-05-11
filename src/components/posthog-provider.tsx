/**
 * components/posthog-provider.tsx
 *
 * Initialises PostHog and provides it to the React tree.
 *
 * Only activates when NEXT_PUBLIC_POSTHOG_KEY is set.
 * Safe to ship without PostHog — the provider renders its children
 * as-is with no overhead when the key is absent.
 *
 * Features enabled by default:
 *   - Autocapture (clicks, inputs, pageviews)
 *   - Session replay — set session_recording: { ... } to restrict
 *   - Pageview tracking tied to Next.js router
 *
 * Usage:
 *   Wrap in app/layout.tsx (already done).
 *   Track custom events anywhere with the useAnalytics() hook or
 *   the track() helper from lib/analytics.ts.
 *
 * Setup:
 *   1. npm install posthog-js
 *   2. Add to .env.local:
 *        NEXT_PUBLIC_POSTHOG_KEY=phc_xxxxxxxxxxxxxxxxxxxx
 *        NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
 *   3. Get your key at: https://app.posthog.com/project/settings
 */

"use client";

import { useEffect }        from "react";
import { usePathname }      from "next/navigation";

const POSTHOG_KEY  = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

// ── Lazy PostHog init ─────────────────────────────────────────────────────────
// We import posthog-js lazily so the bundle is not affected when PostHog
// is not configured (key absent = import never runs).

let initialised = false;

async function initPostHog() {
  if (initialised || !POSTHOG_KEY) return;
  initialised = true;

  const posthog = (await import("posthog-js")).default;

  posthog.init(POSTHOG_KEY, {
    api_host:             POSTHOG_HOST,
    // Don't fire a pageview on init — we track navigation manually below
    // so we get the correct Next.js route rather than the raw URL.
    capture_pageview:     false,
    capture_pageleave:    true,
    // Respect Do Not Track browser setting
    respect_dnt:          true,
    // Disable in development unless you explicitly want dev events in PostHog
    loaded: (ph) => {
      if (process.env.NODE_ENV === "development") ph.opt_out_capturing();
    },
  });
}

// ── Provider ──────────────────────────────────────────────────────────────────

interface PostHogProviderProps {
  children: React.ReactNode;
}

export function PostHogProvider({ children }: PostHogProviderProps) {
  const pathname = usePathname();

  // Initialise once on mount
  useEffect(() => {
    void initPostHog();
  }, []);

  // Track pageviews on route change
  useEffect(() => {
    if (!POSTHOG_KEY) return;

    void import("posthog-js").then(({ default: posthog }) => {
      posthog.capture("$pageview", { $current_url: window.location.href });
    });
  }, [pathname]);

  // No wrapper element — children render as-is
  return <>{children}</>;
}