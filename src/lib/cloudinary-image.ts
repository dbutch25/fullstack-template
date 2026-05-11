/**
 * lib/cloudinary-image.ts  (server-only)
 *
 * Server-side image helpers that require network access or secrets.
 *
 * fetchBlurDataUrl():
 *   Fetches a tiny blurred Cloudinary image and converts it to a base64
 *   data URL for use as next/image's `blurDataURL` prop.
 *
 *   Results are cached per request via React cache() so multiple components
 *   on the same page sharing the same publicId only fetch once.
 *
 * Usage in a server component:
 *   import { fetchBlurDataUrl } from "@/lib/cloudinary-image";
 *
 *   const blurDataURL = await fetchBlurDataUrl("cms/hero/banner");
 *
 *   <Image
 *     src={cldUrl("cms/hero/banner", { width: 1280 })}
 *     blurDataURL={blurDataURL}
 *     placeholder="blur"
 *     ...
 *   />
 */

import "server-only";
import { cache } from "react";
import { cldBlurUrl } from "./cloudinary-client";

/**
 * Fetch a tiny blurred placeholder image from Cloudinary and return it
 * as a base64 data URL suitable for next/image's `blurDataURL` prop.
 *
 * Cached per React render tree — safe to call multiple times for the
 * same publicId without extra network requests.
 *
 * Falls back to a neutral grey placeholder if the fetch fails, so a
 * network hiccup never breaks the page.
 */
export const fetchBlurDataUrl = cache(async (publicId: string): Promise<string> => {
  // Neutral grey fallback — 1×1 pixel JPEG in base64
  const FALLBACK =
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoH" +
    "BwYIDAoMCwsKCwsNCxAQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsN" +
    "FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEB" +
    "AxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAA" +
    "AAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=";

  if (!publicId) return FALLBACK;

  try {
    const url = cldBlurUrl(publicId);
    const res = await fetch(url, {
      // Cache aggressively — placeholder images never change
      next: { revalidate: 60 * 60 * 24 * 7 }, // 1 week
    });

    if (!res.ok) return FALLBACK;

    const buffer     = await res.arrayBuffer();
    const base64     = Buffer.from(buffer).toString("base64");
    const mimeType   = res.headers.get("content-type") ?? "image/jpeg";

    return `data:${mimeType};base64,${base64}`;
  } catch {
    return FALLBACK;
  }
});