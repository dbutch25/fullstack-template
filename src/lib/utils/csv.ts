/**
 * lib/utils/csv.ts
 *
 * Lightweight CSV serialiser — no dependencies.
 *
 * Features:
 *   - RFC 4180 compliant (CRLF line endings, quoted fields)
 *   - UTF-8 BOM prefix so Excel opens the file with correct encoding
 *   - Handles strings, numbers, booleans, null/undefined, arrays
 *   - Arrays are joined with " | " so they fit in a single cell
 *
 * Usage:
 *   const csv = buildCsv(
 *     ["Name", "Email", "Message"],
 *     rows.map(r => [r.name, r.email, r.message])
 *   );
 */

// ── Cell serialisation ────────────────────────────────────────────────────────

/**
 * Converts any value to a CSV-safe string and wraps it in double-quotes.
 * Inner double-quotes are escaped by doubling them (RFC 4180 §2.7).
 */
function serializeCell(value: unknown): string {
  let str: string;

  if (value === null || value === undefined) {
    str = "";
  } else if (Array.isArray(value)) {
    str = value.map((v) => (v === null || v === undefined ? "" : String(v))).join(" | ");
  } else if (typeof value === "boolean") {
    str = value ? "Yes" : "No";
  } else if (value instanceof Date) {
    str = value.toISOString();
  } else {
    str = String(value);
  }

  // Escape double-quotes by doubling, then wrap the whole cell in quotes.
  // This handles commas, newlines, and quotes inside values.
  return `"${str.replace(/"/g, '""')}"`;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Builds a complete CSV string from headers and rows.
 *
 * @param headers  Column header labels.
 * @param rows     Data rows — each row is an array of values in the same order as headers.
 * @returns        A UTF-8 string with BOM, ready to send as `text/csv`.
 */
export function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((row) =>
    row.map(serializeCell).join(","),
  );

  // \uFEFF = UTF-8 BOM — tells Excel this is UTF-8, prevents garbled characters
  return "\uFEFF" + lines.join("\r\n");
}

/**
 * Generates a safe filename for a CSV export.
 *
 * @param label  Human-readable label (e.g. form name).
 * @param date   Date to include — defaults to today.
 * @returns      e.g. "contact-form-submissions-2026-05-05.csv"
 */
export function csvFilename(label: string, date = new Date()): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const dateStr = date.toISOString().split("T")[0];
  return `${slug}-submissions-${dateStr}.csv`;
}