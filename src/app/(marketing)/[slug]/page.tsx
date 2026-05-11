/**
 * app/(marketing)/[slug]/page.tsx
 *
 * Dynamic CMS page — renders any Page record created in Admin → Pages.
 *
 * Draft mode (preview):
 *   When Next.js draft mode is active (set by /api/preview), this route
 *   reads the live `blocks` column (unsaved draft content) instead of
 *   `publishedBlocks`. This lets editors preview exactly what they're
 *   working on before publishing.
 *
 *   Draft pages (status !== PUBLISHED) are also visible in preview mode,
 *   so editors can preview brand-new pages that have never been published.
 *
 * Production:
 *   Always reads `publishedBlocks`. Draft edits are never exposed.
 */

import type { Metadata } from "next";
import { notFound }      from "next/navigation";
import { draftMode }     from "next/headers";
import { prisma }        from "@/lib/db";
import { siteConfig }    from "@/lib/config/site";
import { BlockRenderer } from "@/components/blocks/render";
import type { Block }    from "@/lib/blocks/registry";

// ── Data fetching ─────────────────────────────────────────────────────────────

async function getPage(slug: string, isPreview: boolean) {
  return prisma.page.findUnique({
    where: isPreview
      ? { slug }                               // any status in preview
      : { slug, status: "PUBLISHED" },         // only published in production
    select: {
      id:              true,
      slug:            true,
      title:           true,
      description:     true,
      blocks:          true,   // draft content
      publishedBlocks: true,   // published snapshot
      status:          true,
      seo:             true,
      publishedAt:     true,
      updatedAt:       true,
    },
  });
}

// ── Static params (pre-render published pages at build time) ──────────────────

export async function generateStaticParams() {
  const pages = await prisma.page.findMany({
    where:  { status: "PUBLISHED" },
    select: { slug: true },
  });
  return pages.map((p) => ({ slug: p.slug }));
}

// ── Metadata ──────────────────────────────────────────────────────────────────

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug, false);

  if (!page) return {};

  const seo = (page.seo ?? {}) as {
    title?:       string;
    description?: string;
    ogImage?:     string;
    canonical?:   string;
    noindex?:     boolean;
  };

  const title       = seo.title       ?? page.title;
  const description = seo.description ?? page.description ?? siteConfig.description;
  const ogImage     = seo.ogImage     ?? siteConfig.defaultOgImage;

  return {
    title,
    description,
    alternates: seo.canonical ? { canonical: seo.canonical } : undefined,
    robots:     seo.noindex   ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      type:   "website",
      images: [{ url: ogImage }],
    },
    twitter: {
      card:        "summary_large_image",
      title,
      description,
      images:      [ogImage],
    },
  };
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function CmsPage({ params }: Props) {
  const { slug }    = await params;
  const { isEnabled: isPreview } = await draftMode();
  const page        = await getPage(slug, isPreview);

  if (!page) notFound();

  // In preview: show live `blocks`. In production: show `publishedBlocks`.
  // If a page has never been published, `publishedBlocks` is null — fall back
  // to `blocks` so editors aren't shown a blank page.
  const blocks = (
    isPreview
      ? page.blocks
      : (page.publishedBlocks ?? page.blocks)
  ) as Block[];

  return <BlockRenderer blocks={blocks} />;
}