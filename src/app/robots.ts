/**
 * app/robots.ts
 *
 * Generates /robots.txt.
 *
 * Rules:
 *   - Public marketing routes: indexed
 *   - /admin, /dashboard, /api: blocked from all crawlers
 *   - /sign-in, /sign-up, /verify, etc.: blocked (no value for crawlers)
 *
 * Next.js reads this file automatically and serves it at /robots.txt.
 * See: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
 */

import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/blog/", "/contact"],
        disallow: [
          "/admin/",
          "/dashboard/",
          "/api/",
          "/sign-in",
          "/sign-up",
          "/forgot-password",
          "/reset-password",
          "/verify",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}