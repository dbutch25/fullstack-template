/**
 * lib/cloudinary-client.ts  (client-safe)
 *
 * Builds Cloudinary transformation URLs from a public_id.
 * Only uses NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME — no secrets.
 *
 * Safe to import in both server and client components.
 *
 * Exports:
 *   cldUrl()          — general-purpose transformation URL
 *   cldAvatar()       — square face-cropped thumbnail
 *   cldSrcSet()       — responsive srcSet string for <img> or next/image loader
 *   cldBlurUrl()      — tiny blurred placeholder URL (20px wide, q_1, e_blur)
 *   cldOgImage()      — 1200×630 OG image URL
 *   cldVideoUrl()     — video transformation URL
 *   cldWidths         — standard responsive breakpoints used across the app
 */

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CldTransformOptions {
  width?:   number;
  height?:  number;
  crop?:    "fill" | "fit" | "limit" | "scale" | "thumb" | "crop" | "pad";
  gravity?: "auto" | "face" | "faces" | "center" | "north" | "south" | "east" | "west";
  quality?: "auto" | number;
  format?:  "auto" | "webp" | "avif" | "jpg" | "png";
  dpr?:     "auto" | number;
  radius?:  number | "max";
  effect?:  string; // e.g. "blur:1000", "grayscale"
}

// ── Standard breakpoints ──────────────────────────────────────────────────────

/**
 * Standard responsive widths used when building srcSet strings.
 * Override per-call if needed.
 */
export const cldWidths = [320, 640, 768, 1024, 1280, 1536, 1920] as const;

// ── Core URL builder ──────────────────────────────────────────────────────────

/**
 * Build an optimised Cloudinary URL for an image.
 *
 * Defaults applied automatically:
 *   - quality: auto  (Cloudinary picks the best compression level)
 *   - format:  auto  (serves WebP/AVIF to supporting browsers, JPEG otherwise)
 *   - dpr:     auto  (serves 2× on retina screens via the DPR client hint)
 */
export function cldUrl(
  publicId: string,
  opts: CldTransformOptions = {},
): string {
  if (!publicId) return "";
  // Pass full URLs through unchanged (e.g. GitHub/Google OAuth avatars)
  if (publicId.startsWith("http")) return publicId;

  const transforms: string[] = [];

  if (opts.width)   transforms.push(`w_${opts.width}`);
  if (opts.height)  transforms.push(`h_${opts.height}`);
  if (opts.crop)    transforms.push(`c_${opts.crop}`);
  if (opts.gravity) transforms.push(`g_${opts.gravity}`);
  if (opts.radius)  transforms.push(`r_${opts.radius}`);
  if (opts.effect)  transforms.push(`e_${opts.effect}`);

  transforms.push(`q_${opts.quality ?? "auto"}`);
  transforms.push(`f_${opts.format  ?? "auto"}`);
  transforms.push(`dpr_${opts.dpr   ?? "auto"}`);

  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transforms.join(",")}/${publicId}`;
}

// ── Responsive srcSet ─────────────────────────────────────────────────────────

/**
 * Generates an HTML `srcset` string for responsive images.
 *
 * Each breakpoint gets its own Cloudinary URL at the correct width.
 * Format and quality are auto-negotiated by Cloudinary for every width.
 *
 * Usage with <img>:
 *   <img
 *     src={cldUrl(publicId, { width: 1280 })}
 *     srcSet={cldSrcSet(publicId)}
 *     sizes="(max-width: 768px) 100vw, 50vw"
 *   />
 *
 * Usage with next/image custom loader:
 *   Pass cldImageLoader as the `loader` prop instead.
 *
 * @param publicId  Cloudinary public_id
 * @param widths    Breakpoints in px (defaults to cldWidths)
 * @param opts      Additional transform options applied at every width
 */
export function cldSrcSet(
  publicId:  string,
  widths:    readonly number[] = cldWidths,
  opts:      Omit<CldTransformOptions, "width" | "dpr"> = {},
): string {
  return widths
    .map((w) => `${cldUrl(publicId, { ...opts, width: w, dpr: 1 })} ${w}w`)
    .join(", ");
}

// ── next/image loader ─────────────────────────────────────────────────────────

/**
 * next/image custom loader.
 * Pass this to next/image's `loader` prop to use Cloudinary for
 * all src= transformations instead of Next.js's built-in image optimiser.
 *
 * Usage in a component:
 *   import { cldImageLoader } from "@/lib/cloudinary-client";
 *   <Image loader={cldImageLoader} src="cms/hero" width={1280} height={720} alt="..." />
 *
 * Or set it globally in next.config.ts:
 *   images: { loader: "custom", loaderFile: "./src/lib/cloudinary-loader.ts" }
 */
export function cldImageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  return cldUrl(src, { width, quality: quality ?? "auto", dpr: 1 });
}

// ── Blur placeholder ──────────────────────────────────────────────────────────

/**
 * Returns a URL for a tiny (20px wide), heavily blurred, low-quality version
 * of the image. Use this URL to fetch a base64 blur placeholder server-side
 * via fetchBlurDataUrl() in lib/cloudinary-image.ts.
 *
 * Can also be used directly as a CSS background-image for a blur-up effect
 * without the next/image placeholder system.
 */
export function cldBlurUrl(publicId: string): string {
  return cldUrl(publicId, {
    width:   20,
    quality: 10,
    format:  "jpg", // smallest format for placeholder
    effect:  "blur:500",
    dpr:     1,
  });
}

// ── OG image ──────────────────────────────────────────────────────────────────

/**
 * Returns a 1200×630 URL suitable for og:image and Twitter card meta tags.
 * Crops to fill the exact dimensions using face-aware gravity where possible.
 *
 * Usage:
 *   openGraph: { images: [{ url: cldOgImage("cms/covers/my-post") }] }
 */
export function cldOgImage(
  publicId: string,
  opts: Pick<CldTransformOptions, "gravity"> = {},
): string {
  return cldUrl(publicId, {
    width:   1200,
    height:  630,
    crop:    "fill",
    gravity: opts.gravity ?? "auto",
    format:  "jpg",
    quality: "auto",
    dpr:     1,
  });
}

// ── Avatar ────────────────────────────────────────────────────────────────────

/**
 * Square face-cropped thumbnail. Used for user avatars, team members, etc.
 * @param size  Width and height in px (default 64)
 */
export function cldAvatar(publicId: string, size = 64): string {
  return cldUrl(publicId, {
    width:   size,
    height:  size,
    crop:    "fill",
    gravity: "face",
  });
}

// ── Video ─────────────────────────────────────────────────────────────────────

export interface CldVideoOptions {
  width?:   number;
  height?:  number;
  crop?:    "fill" | "fit" | "limit" | "scale";
  quality?: "auto" | number;
  format?:  "auto" | "mp4" | "webm";
}

/**
 * Builds a Cloudinary video transformation URL.
 *
 * Usage:
 *   <video src={cldVideoUrl("cms/videos/demo")} autoPlay muted loop playsInline />
 */
export function cldVideoUrl(
  publicId: string,
  opts: CldVideoOptions = {},
): string {
  if (!publicId) return "";
  if (publicId.startsWith("http")) return publicId;

  const transforms: string[] = [];

  if (opts.width)  transforms.push(`w_${opts.width}`);
  if (opts.height) transforms.push(`h_${opts.height}`);
  if (opts.crop)   transforms.push(`c_${opts.crop}`);

  transforms.push(`q_${opts.quality ?? "auto"}`);
  transforms.push(`f_${opts.format  ?? "auto"}`);

  return `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/${transforms.join(",")}/${publicId}`;
}