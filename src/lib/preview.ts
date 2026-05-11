/**
 * lib/preview.ts  (server-only)
 *
 * Draft preview token system.
 *
 * Flow:
 *   1. Admin clicks "Preview" in the editor
 *   2. generatePreviewToken() creates a random token, stores it in the
 *      Verification table (identifier = "preview:page:<id>" or "preview:post:<id>")
 *      with a 1-hour TTL, and returns a signed preview URL.
 *   3. Editor opens the URL → /api/preview?token=<t>&slug=<s>&type=<page|post>
 *   4. validatePreviewToken() looks up the token, checks expiry, deletes it
 *      (single-use), and returns the slug to redirect to.
 *   5. Next.js draft mode is enabled on the response cookie.
 *   6. The public page reads `blocks` (draft) instead of `publishedBlocks`.
 *   7. A preview banner is shown. "Exit preview" hits /api/preview/disable.
 *
 * Security:
 *   - Tokens are single-use (deleted on first valid use)
 *   - 1-hour expiry — enough for a review session, short enough to limit exposure
 *   - Requires the admin to be authenticated to generate a token (enforced in the action)
 *   - The /api/preview route does NOT require a session cookie — the token IS
 *     the credential, so share the URL with a client for lightweight review
 */

import "server-only";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";

// ── Types ─────────────────────────────────────────────────────────────────────

export type PreviewEntityType = "page" | "post";

export interface PreviewTokenPayload {
  slug:       string;
  type:       PreviewEntityType;
  entityId:   string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function identifier(type: PreviewEntityType, entityId: string) {
  return `preview:${type}:${entityId}`;
}

// ── Generate ──────────────────────────────────────────────────────────────────

/**
 * Creates a preview token for a page or post and returns the full preview URL.
 * The token is stored in the Verification table (single-use, 1-hour TTL).
 *
 * Called from generatePagePreviewUrl() and generatePostPreviewUrl() actions.
 */
export async function generatePreviewToken(
  payload: PreviewTokenPayload,
  appUrl: string,
): Promise<string> {
  const { slug, type, entityId } = payload;

  // Delete any existing token for this entity (one active token per entity)
  await prisma.verification.deleteMany({
    where: { identifier: identifier(type, entityId) },
  });

  const token     = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  await prisma.verification.create({
    data: {
      id:         randomBytes(8).toString("hex"),
      identifier: identifier(type, entityId),
      value:      token,
      expiresAt,
    },
  });

  const url = new URL("/api/preview", appUrl);
  url.searchParams.set("token", token);
  url.searchParams.set("slug",  slug);
  url.searchParams.set("type",  type);
  url.searchParams.set("id",    entityId);

  return url.toString();
}

// ── Validate ──────────────────────────────────────────────────────────────────

export type ValidateResult =
  | { valid: true;  slug: string; type: PreviewEntityType }
  | { valid: false; reason: string };

/**
 * Validates an inbound preview token.
 *
 * On success: deletes the token (single-use) and returns the slug + type.
 * On failure: returns the reason without modifying any DB state.
 */
export async function validatePreviewToken(
  token:    string,
  entityId: string,
  type:     string,
): Promise<ValidateResult> {
  if (type !== "page" && type !== "post") {
    return { valid: false, reason: "Invalid entity type" };
  }

  const record = await prisma.verification.findFirst({
    where: { identifier: identifier(type as PreviewEntityType, entityId) },
  });

  if (!record) {
    return { valid: false, reason: "Token not found" };
  }

  if (record.value !== token) {
    return { valid: false, reason: "Token mismatch" };
  }

  if (record.expiresAt < new Date()) {
    // Clean up expired token
    await prisma.verification.delete({ where: { id: record.id } }).catch(() => {});
    return { valid: false, reason: "Token expired" };
  }

  // Single-use: delete before redirect
  await prisma.verification.delete({ where: { id: record.id } }).catch(() => {});

  // Look up the slug from the entity to make sure it still exists
  let slug: string | null = null;
  if (type === "page") {
    const page = await prisma.page.findUnique({ where: { id: entityId }, select: { slug: true } });
    slug = page?.slug ?? null;
  } else {
    const post = await prisma.post.findUnique({ where: { id: entityId }, select: { slug: true } });
    slug = post?.slug ?? null;
  }

  if (!slug) {
    return { valid: false, reason: "Entity not found" };
  }

  return { valid: true, slug, type: type as PreviewEntityType };
}