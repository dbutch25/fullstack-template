/**
 * app/admin/not-found.tsx
 *
 * 404 page within the admin panel — keeps the admin layout intact.
 */

import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <FileQuestion className="size-6 text-muted-foreground" />
      </div>
      <div>
        <h2 className="mb-1 text-lg font-semibold">Page not found</h2>
        <p className="text-sm text-muted-foreground">
          This admin page doesn&apos;t exist or may have been removed.
        </p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link href="/admin">Back to dashboard</Link>
      </Button>
    </div>
  );
}
