/**
 * app/api/admin/forms/[id]/export/route.ts
 *
 * GET /api/admin/forms/:id/export
 *
 * Streams all submissions for a form as a CSV file download.
 *
 * Auth:
 *   Requires role === "ADMIN". Uses getSession() directly (not requireAdmin)
 *   because redirect() doesn't work in route handlers — we return 401/403
 *   responses instead.
 *
 * CSV structure:
 *   - One row per submission, newest first
 *   - Columns: ID | Submitted At | Read | <field columns in schema order>
 *   - Column headers use the field label defined in the form schema
 *   - UTF-8 BOM prefix so Excel opens the file correctly
 *
 * Usage — just link to this URL:
 *   <a href={`/api/admin/forms/${formId}/export`} download>Export CSV</a>
 */

import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/server";
import { prisma }     from "@/lib/db";
import { buildCsv, csvFilename } from "@/lib/utils/csv";
import type { AuthUser } from "@/lib/auth/auth";
import type { FormFieldDefinition } from "@/lib/validations/content-type";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  // ── Auth ─────────────────────────────────────────────────────────────────
  const session = await getSession();

  if (!session?.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const user = session.user as unknown as AuthUser;
  if (user.role !== "ADMIN") {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // ── Fetch form ────────────────────────────────────────────────────────────
  const { id } = await params;

  const form = await prisma.form.findUnique({
    where:  { id },
    select: { id: true, name: true, fields: true },
  });

  if (!form) {
    return new NextResponse("Form not found", { status: 404 });
  }

  // ── Fetch submissions ─────────────────────────────────────────────────────
  const submissions = await prisma.formSubmission.findMany({
    where:   { formId: id },
    orderBy: { createdAt: "desc" },
    select: {
      id:        true,
      data:      true,
      isRead:    true,
      createdAt: true,
    },
  });

  // ── Build CSV ─────────────────────────────────────────────────────────────
  const fields = (form.fields ?? []) as FormFieldDefinition[];

  // Meta columns always present
  const metaHeaders = ["ID", "Submitted At", "Read"];

  // Field columns — use the human-readable label from the form schema
  const fieldHeaders = fields.map((f) =>
    "label" in f && f.label ? String(f.label) : f.key,
  );

  const headers = [...metaHeaders, ...fieldHeaders];

  const rows = submissions.map((sub) => {
    const data = (sub.data ?? {}) as Record<string, unknown>;

    const metaCells = [
      sub.id,
      sub.createdAt.toISOString(),
      sub.isRead,
    ];

    const fieldCells = fields.map((f) => data[f.key] ?? "");

    return [...metaCells, ...fieldCells];
  });

  const csv      = buildCsv(headers, rows);
  const filename = csvFilename(form.name);

  // ── Response ──────────────────────────────────────────────────────────────
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type":        "text/csv; charset=utf-8",
      // `attachment` triggers the browser Save-As dialog
      // `filename*` (RFC 5987) handles non-ASCII chars in the name
      "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      // Don't let CDN/browser cache export responses
      "Cache-Control":       "no-store",
    },
  });
}