/**
 * app/sitemap.ts
 *
 * Generates /sitemap.xml from the database at build time (or on-demand with ISR).
 *
 * Includes:
 *   - Static marketing routes (/, /blog, /contact)
 *   - All PUBLISHED CMS pages (from the Page model)
 *   - All PUBLISHED blog posts (from the Post model)
 *
 * Excludes:
 *   - Any page/post with seo.noindex = true
 *   - Admin, auth, and API routes
 *
 * Next.js reads this file automatically and serves it at /sitemap.xml.
 * See: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
 */

import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ── Static routes ────────────────────────────────────────────────────────
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url:             `${BASE_URL}/`,
      lastModified:    new Date(),
      changeFrequency: "weekly",
      priority:        1.0,
    },
    {
      url:             `${BASE_URL}/blog`,
      lastModified:    new Date(),
      changeFrequency: "daily",
      priority:        0.8,
    },
    {
      url:             `${BASE_URL}/contact`,
      lastModified:    new Date(),
      changeFrequency: "monthly",
      priority:        0.5,
    },
  ];

  // ── CMS pages ────────────────────────────────────────────────────────────
  const pages = await prisma.page.findMany({
    where:  { status: "PUBLISHED" },
    select: { slug: true, updatedAt: true, seo: true },
  });

  const pageRoutes: MetadataRoute.Sitemap = pages
    .filter((p) => {
      const seo = (p.seo ?? {}) as { noindex?: boolean };
      return !seo.noindex;
    })
    .map((page) => ({
      url:             `${BASE_URL}/${page.slug}`,
      lastModified:    page.updatedAt,
      changeFrequency: "weekly" as const,
      priority:        0.7,
    }));

  // ── Blog posts ────────────────────────────────────────────────────────────
  const posts = await prisma.post.findMany({
    where:   { status: "PUBLISHED" },
    select:  { slug: true, publishedAt: true, updatedAt: true, seo: true },
    orderBy: { publishedAt: "desc" },
  });

  const postRoutes: MetadataRoute.Sitemap = posts
    .filter((p) => {
      const seo = (p.seo ?? {}) as { noindex?: boolean };
      return !seo.noindex;
    })
    .map((post) => ({
      url:             `${BASE_URL}/blog/${post.slug}`,
      lastModified:    post.updatedAt,
      changeFrequency: "monthly" as const,
      priority:        0.6,
    }));

  return [...staticRoutes, ...pageRoutes, ...postRoutes];
}

// Regenerate at most once per hour
export const revalidate = 3600;