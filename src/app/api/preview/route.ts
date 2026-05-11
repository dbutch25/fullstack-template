/**
 * app/api/preview/route.ts
 *
 * Validates a preview token and enables Next.js draft mode.
 *
 * Query params:
 *   token  — the preview token (from generatePreviewToken)
 *   id     — the entity ID (page or post)
 *   type   — "page" | "post"
 *   slug   — used only as a hint for the redirect; the authoritative slug
 *             is re-fetched from the DB inside validatePreviewToken()
 *
 * On success:
 *   - Enables draft mode (sets __prerender_bypass cookie)
 *   - Redirects to the public page/post URL
 *
 * On failure:
 *   - Returns 401 with a plain-text error message
 *
 * Security note:
 *   This route is intentionally unauthenticated — the token IS the credential.
 *   This allows you to share a preview link with a client who doesn't have
 *   an admin account. Tokens are single-use and expire in 1 hour.
 */

import { type NextRequest, NextResponse } from "next/server";
import { draftMode } from "next/headers";
import { validatePreviewToken } from "@/lib/preview";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;

  const token = searchParams.get("token");
  const id    = searchParams.get("id");
  const type  = searchParams.get("type");

  // Basic parameter validation — don't leak which param is missing
  if (!token || !id || !type) {
    return new NextResponse("Invalid preview link", { status: 401 });
  }

  const result = await validatePreviewToken(token, id, type);

  if (!result.valid) {
    return new NextResponse(
      result.reason === "Token expired"
        ? "This preview link has expired. Please generate a new one from the admin panel."
        : "Invalid or already-used preview link.",
      { status: 401 },
    );
  }

  // Enable Next.js draft mode — sets the bypass cookie on the response
  const draft = await draftMode();
  draft.enable();

  // Redirect to the appropriate public URL
  const redirectPath =
    result.type === "post" ? `/blog/${result.slug}` : `/${result.slug}`;

  return NextResponse.redirect(new URL(redirectPath, req.url));
}