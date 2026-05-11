/**
 * components/blocks/image.tsx
 *
 * Single image block — renders a Cloudinary image with:
 *   - Blur-up placeholder (fetched server-side via fetchBlurDataUrl)
 *   - Responsive srcSet via the cldImageLoader
 *   - Optional caption and click-to-enlarge href
 *   - Configurable aspect ratio
 */

import NextImage     from "next/image";
import { cldUrl, cldImageLoader } from "@/lib/cloudinary-client";
import { fetchBlurDataUrl }       from "@/lib/cloudinary-image";

// ── Aspect ratio map ──────────────────────────────────────────────────────────

const ASPECT: Record<string, string> = {
  "auto": "",
  "16/9": "aspect-video",
  "4/3":  "aspect-[4/3]",
  "1/1":  "aspect-square",
  "3/4":  "aspect-[3/4]",
  "21/9": "aspect-[21/9]",
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface ImageBlockProps {
  props: {
    publicId:    string;
    alt?:        string;
    caption?:    string;
    href?:       string;
    aspectRatio?: keyof typeof ASPECT;
    /** Rounded corners */
    rounded?:    boolean;
    /** Fill the container width — default true */
    fullWidth?:  boolean;
  };
}

// ── Component ─────────────────────────────────────────────────────────────────

export async function ImageBlock({ props }: ImageBlockProps) {
  const {
    publicId,
    alt         = "",
    caption,
    href,
    aspectRatio = "16/9",
    rounded     = true,
    fullWidth   = true,
  } = props;

  if (!publicId) return null;

  const blurDataURL = await fetchBlurDataUrl(publicId);
  const aspectClass = ASPECT[aspectRatio] ?? "aspect-video";

  const img = (
    <div className={`relative overflow-hidden ${aspectClass} ${rounded ? "rounded-lg" : ""}`}>
      <NextImage
        loader={cldImageLoader}
        src={publicId}
        alt={alt}
        fill
        sizes={fullWidth
          ? "(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1280px"
          : "(max-width: 768px) 100vw, 50vw"
        }
        placeholder="blur"
        blurDataURL={blurDataURL}
        className="object-cover"
      />
    </div>
  );

  return (
    <figure className={`mx-auto px-4 py-8 ${fullWidth ? "max-w-6xl" : "max-w-3xl"} container`}>
      {href ? (
        <a href={href} className="block" target="_blank" rel="noopener noreferrer">
          {img}
        </a>
      ) : (
        img
      )}

      {caption && (
        <figcaption className="mt-3 text-center text-sm text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}