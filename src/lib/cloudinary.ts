/**
 * lib/cloudinary.ts  (server-only)
 *
 * Server-side Cloudinary helpers:
 *   - `getUploadSignature`  → generates a signature so the browser can upload
 *                             directly to Cloudinary without routing the file
 *                             through our server.
 *   - `deleteAsset`         → removes an asset from Cloudinary by public_id.
 *
 * Never import this file in client components — it exposes CLOUDINARY_API_SECRET.
 * Client-side URL building lives in lib/cloudinary-client.ts.
 */

import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { env } from "./env";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key:    env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure:     true,
});

export { cloudinary };

// ── Signed upload ────────────────────────────────────────────────────────────

export interface UploadSignature {
  signature:    string;
  timestamp:    number;
  apiKey:       string;
  cloudName:    string;
  folder:       string;
  resourceType: "image" | "video" | "raw" | "auto";
}

/**
 * Generate a signed payload for a direct browser-to-Cloudinary upload.
 * The browser POSTs the file + this signature to Cloudinary's upload endpoint.
 * On success the browser calls our `saveMedia` server action to persist metadata.
 *
 * @param folder       Cloudinary folder, e.g. "cms/media". Defaults to "cms".
 * @param resourceType What Cloudinary should expect. Defaults to "auto".
 */
export function getUploadSignature(options: {
  folder?:       string;
  resourceType?: "image" | "video" | "raw" | "auto";
}): UploadSignature {
  const timestamp    = Math.round(Date.now() / 1000);
  const folder       = options.folder ?? "cms";
  const resourceType = options.resourceType ?? "auto";

  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    env.CLOUDINARY_API_SECRET,
  );

  return {
    signature,
    timestamp,
    apiKey:   env.CLOUDINARY_API_KEY,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    folder,
    resourceType,
  };
}

// ── Delete ────────────────────────────────────────────────────────────────────

/**
 * Permanently delete an asset from Cloudinary.
 * Call this before deleting the Media row in the database.
 */
export async function deleteAsset(
  publicId:     string,
  resourceType: "image" | "video" | "raw" = "image",
) {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate:    true, // bust CDN cache immediately
  });
}