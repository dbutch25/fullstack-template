/**
 * components/preview-banner.tsx
 *
 * Floating banner shown at the bottom of the screen when Next.js draft mode
 * is active. Reminds editors they are viewing a draft and provides a one-click
 * exit back to the live site.
 *
 * Mounted in app/layout.tsx — only renders when draftMode().isEnabled is true.
 * This is a server component; it reads draftMode() and conditionally renders
 * the client banner below.
 */

import { draftMode } from "next/headers";
import { PreviewBannerClient } from "./preview-banner-client";

export async function PreviewBanner() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return <PreviewBannerClient />;
}