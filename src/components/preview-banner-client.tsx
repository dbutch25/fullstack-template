/**
 * components/preview-banner-client.tsx
 *
 * Client half of the preview banner.
 * Reads the current pathname to pass as the `redirect` param when exiting,
 * so the editor lands back on the same page on the live site.
 */

"use client";

import { usePathname } from "next/navigation";
import { Eye, X } from "lucide-react";

export function PreviewBannerClient() {
  const pathname = usePathname();
  const exitUrl  = `/api/preview/disable?redirect=${encodeURIComponent(pathname)}`;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
      <div className="flex items-center gap-3 rounded-full border border-amber-300 bg-amber-50 px-4 py-2.5 shadow-lg dark:border-amber-700 dark:bg-amber-950">
        <Eye className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />

        <div className="text-sm font-medium text-amber-900 dark:text-amber-200">
          Preview mode — viewing draft content
        </div>

        <a
          href={exitUrl}
          className="ml-1 flex items-center gap-1 rounded-full bg-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-300 dark:bg-amber-800 dark:text-amber-100 dark:hover:bg-amber-700"
        >
          <X className="h-3 w-3" />
          Exit preview
        </a>
      </div>
    </div>
  );
}