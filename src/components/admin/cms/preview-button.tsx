/**
 * components/admin/cms/preview-button.tsx
 *
 * "Preview" button for the page and post admin editors.
 *
 * Behaviour:
 *   1. Calls generatePagePreviewUrl (or generatePostPreviewUrl) server action
 *   2. Opens the returned URL in a new tab
 *   3. Shows a loading spinner while the token is being generated
 *   4. Shows a toast on error
 *
 * Usage:
 *   <PreviewButton entityId={page.id} entityType="page" />
 *   <PreviewButton entityId={post.id} entityType="post" />
 */

"use client";

import { useState }                  from "react";
import { Eye, Loader2 }              from "lucide-react";
import { toast }                     from "sonner";
import { Button }                    from "@/components/ui/button";
import { generatePagePreviewUrl }    from "@/lib/cms/page.actions";
import { generatePostPreviewUrl }    from "@/lib/cms/posts.actions";

interface PreviewButtonProps {
  entityId:   string;
  entityType: "page" | "post";
  /** Optional label override — defaults to "Preview" */
  label?:     string;
  variant?:   React.ComponentProps<typeof Button>["variant"];
  size?:      React.ComponentProps<typeof Button>["size"];
}

export function PreviewButton({
  entityId,
  entityType,
  label   = "Preview",
  variant = "outline",
  size    = "sm",
}: PreviewButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handlePreview() {
    setLoading(true);
    try {
      const action = entityType === "page"
        ? generatePagePreviewUrl
        : generatePostPreviewUrl;

      const result = await action({ id: entityId });

      if (!result.success) {
        toast.error(result.error ?? "Failed to generate preview link");
        return;
      }

      // Open in new tab — the preview route will enable draft mode and redirect
      window.open(result.data.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Something went wrong generating the preview link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handlePreview}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
      ) : (
        <Eye className="mr-2 h-3.5 w-3.5" />
      )}
      {label}
    </Button>
  );
}