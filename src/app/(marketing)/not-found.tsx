/**
 * app/(marketing)/not-found.tsx
 *
 * 404 page for the public marketing site — shown when a CMS page slug
 * doesn't exist or notFound() is called from a marketing route.
 *
 * Reads published pages from the CMS to suggest alternatives.
 */

import Link from "next/link";
import { db } from "@/lib/db";

async function getPublishedPages() {
  try {
    return db.page.findMany({
      where: { status: "published" },
      select: { title: true, slug: true },
      take: 4,
      orderBy: { updatedAt: "desc" },
    });
  } catch {
    return [];
  }
}

export default async function MarketingNotFound() {
  const pages = await getPublishedPages();

  return (
    <main className="flex min-h-[80dvh] flex-col items-center justify-center px-4 py-24 text-center">
      {/* Oversized 404 */}
      <p
        className="select-none font-bold text-[clamp(6rem,20vw,14rem)] leading-none text-border"
        aria-hidden="true"
      >
        404
      </p>

      <h1 className="-mt-4 mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
        Page not found
      </h1>
      <p className="mb-10 max-w-[45ch] text-muted-foreground">
        This page doesn&apos;t exist or may have moved. Try one of the links
        below or head back home.
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Go home
        </Link>
        {pages.map((page) => (
          <Link
            key={page.slug}
            href={`/${page.slug}`}
            className="inline-flex h-10 items-center rounded-md border border-input px-5 text-sm font-medium transition-colors hover:bg-accent"
          >
            {page.title}
          </Link>
        ))}
      </div>
    </main>
  );
}
