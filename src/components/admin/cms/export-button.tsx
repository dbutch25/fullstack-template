/**
 * components/admin/cms/export-button.tsx
 *
 * "Export CSV" button for the form submissions page.
 *
 * Uses a plain <a> tag — the browser handles the download natively.
 * No JavaScript fetch needed; the route handler streams the file directly.
 *
 * Usage:
 *   <ExportButton formId={form.id} formName={form.name} count={totalSubmissions} />
 */

import { Download } from "lucide-react";
import { Button }   from "@/components/ui/button";

interface ExportButtonProps {
  formId:   string;
  formName: string;
  /** Optional submission count — shown in the button label when > 0 */
  count?:   number;
}

export function ExportButton({ formId, formName, count }: ExportButtonProps) {
  const href  = `/api/admin/forms/${formId}/export`;
  const label = count != null && count > 0
    ? `Export CSV (${count.toLocaleString()})`
    : "Export CSV";

  return (
    <a
      href={href}
      download={`${formName}-submissions.csv`}
      // rel="noreferrer" is good practice for any external-style navigation
      rel="noreferrer"
    >
      <Button variant="outline" size="sm" asChild={false}>
        <Download className="mr-2 h-3.5 w-3.5" />
        {label}
      </Button>
    </a>
  );
}