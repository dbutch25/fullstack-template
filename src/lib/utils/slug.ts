/**
 * lib/utils/slug.ts
 *
 * Converts any string to a URL-safe slug.
 *
 * Examples:
 *   slugify("Hello World!")         → "hello-world"
 *   slugify("Café & Résumé")        → "cafe-resume"
 *   slugify("  Multiple   Spaces ") → "multiple-spaces"
 *   slugify("Already-a-Slug")       → "already-a-slug"
 */

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")                  // decompose accented chars
    .replace(/[\u0300-\u036f]/g, "")   // strip diacritics
    .replace(/[^a-z0-9]+/g, "-")       // non-alphanumeric → hyphen
    .replace(/^-+|-+$/g, "")           // trim leading/trailing hyphens
    .slice(0, 120);                    // cap at 120 chars (matches schema)
}

/**
 * Returns true if a string is already a valid slug.
 * Matches the regex in cms.ts validation schemas.
 */
export function isValidSlug(input: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input);
}