/**
 * app/layout.tsx
 *
 * Root layout — wraps every page in the app.
 *
 * Analytics stack:
 *   Vercel Analytics   — always active in production, zero config.
 *                        Tracks pageviews, web vitals, and referrers.
 *                        Free on all Vercel plans. No env var needed.
 *
 *   Vercel Speed Insights — always active in production, zero config.
 *                           Tracks Core Web Vitals per route.
 *
 *   PostHog            — optional product analytics (events, funnels, session
 *                        replay, feature flags). Only initialises when
 *                        NEXT_PUBLIC_POSTHOG_KEY is set. Safe to omit.
 *                        Install: npm install posthog-js
 *
 * Install analytics packages:
 *   npm install @vercel/analytics @vercel/speed-insights
 *   npm install posthog-js   ← only if you want PostHog
 */

import type { Metadata, Viewport } from "next";
import { ThemeProvider }    from "next-themes";
import { Toaster }          from "sonner";
import { Analytics }        from "@vercel/analytics/next";
import { SpeedInsights }    from "@vercel/speed-insights/next";
import { PreviewBanner }    from "@/components/preview-banner";
import { PostHogProvider }  from "@/components/posthog-provider";
import { siteConfig }       from "@/lib/config/site";
import "./globals.css";

// ── Metadata ──────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: {
    default:  siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  openGraph: {
    type:        "website",
    siteName:    siteConfig.name,
    title:       siteConfig.name,
    description: siteConfig.description,
    images: [{ url: siteConfig.defaultOgImage }],
  },
  twitter: {
    card:        "summary_large_image",
    title:       siteConfig.name,
    description: siteConfig.description,
    images:      [siteConfig.defaultOgImage],
  },
  robots: {
    index:  true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)",  color: "#09090b" },
  ],
  width:        "device-width",
  initialScale: 1,
};

// ── Layout ────────────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <PostHogProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}

            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={4000}
            />

            {/* Only renders when Next.js draft mode is active */}
            <PreviewBanner />
          </ThemeProvider>
        </PostHogProvider>

        {/*
         * Vercel Analytics — pageview tracking, referrers, top routes.
         * Renders a tiny inline script; no cookie banner needed (cookieless).
         * Docs: https://vercel.com/docs/analytics
         */}
        <Analytics />

        {/*
         * Vercel Speed Insights — Core Web Vitals per route.
         * Surfaces in the Vercel dashboard under the Speed tab.
         * Docs: https://vercel.com/docs/speed-insights
         */}
        <SpeedInsights />
      </body>
    </html>
  );
}