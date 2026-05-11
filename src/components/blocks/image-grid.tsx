/**
 * components/blocks/image-grid.tsx
 *
 * Multi-image grid block. Each image gets:
 *   - Blur-up placeholder
 *   - Responsive srcSet via cldImageLoader
 *   - Optional link per image
 *   - Configurable column count (2–4)
 */

import NextImage     from "next/image";
import { cldImageLoader } from "@/lib/cloudinary-client";
import { fetchBlurDataUrl }       from "@/lib/cloudinary-image";

// ── Types ─────────────────────────────────────────────────────────────────────

interface GridImage {
  publicId: string;
  alt?:     string;
  href?:    string;
}

interface ImageGridProps {
  props: {
    columns:     2 | 3 | 4;
    images:      GridImage[];
    /** Aspect ratio applied to every cell */
    aspectRatio?: "1/1" | "4/3" | "16/9" | "3/4";
    gap?:         "sm" | "md" | "lg";
    rounded?:     boolean;
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const COL_CLASS: Record<number, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-2 lg:grid-cols-4",
};

const GAP_CLASS: Record<string, string> = {
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-6",
};

const ASPECT_CLASS: Record<string, string> = {
  "1/1":  "aspect-square",
  "4/3":  "aspect-[4/3]",
  "16/9": "aspect-video",
  "3/4":  "aspect-[3/4]",
};

// ── Component ─────────────────────────────────────────────────────────────────

export async function ImageGrid({ props }: ImageGridProps) {
  const {
    columns     = 3,
    images      = [],
    aspectRatio = "4/3",
    gap         = "md",
    rounded     = true,
  } = props;

  if (!images.length) return null;

  // Fetch all blur placeholders in parallel
  const blurUrls = await Promise.all(
    images.map((img) => fetchBlurDataUrl(img.publicId)),
  );

  const colClass    = COL_CLASS[columns]     ?? COL_CLASS[3];
  const gapClass    = GAP_CLASS[gap]         ?? GAP_CLASS["md"];
  const aspectClass = ASPECT_CLASS[aspectRatio] ?? "aspect-[4/3]";

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className={`grid ${colClass} ${gapClass}`}>
        {images.map((img, i) => {
          const cell = (
            <div
              className={`group relative overflow-hidden ${aspectClass} ${rounded ? "rounded-lg" : ""}`}
            >
              <NextImage
                loader={cldImageLoader}
                src={img.publicId}
                alt={img.alt ?? ""}
                fill
                sizes={
                  columns === 2
                    ? "(max-width: 640px) 100vw, 50vw"
                    : columns === 3
                    ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    : "(max-width: 640px) 50vw, 25vw"
                }
                placeholder="blur"
                blurDataURL={blurUrls[i]}
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          );

          return img.href ? (
            <a
              key={i}
              href={img.href}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              {cell}
            </a>
          ) : (
            <div key={i}>{cell}</div>
          );
        })}
      </div>
    </div>
  );
}