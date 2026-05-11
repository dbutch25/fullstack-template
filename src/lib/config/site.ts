/**
 * lib/config/site.ts
 *
 * Fill this in at the start of every client project.
 * This is the single source of truth for the public-facing site's
 * navigation, footer, social links, and branding.
 *
 * The admin panel reads its own branding from the "site" settings row
 * in the database (editable at Admin → Settings). This file is for
 * the public frontend only.
 */

export const siteConfig = {
  // ── Branding ────────────────────────────────────────────────────────
  name: "My Site",
  description: "A short description used in meta tags and footers.",
  // Used in <head> og:image and email templates if no specific image is set.
  defaultOgImage: "/og-default.png",

  // ── Header navigation ───────────────────────────────────────────────
  // Rendered in site-header.tsx. Add, remove, or nest as needed.
  nav: [
    { label: "Home",    href: "/" },
    { label: "Blog",    href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],

  // Show a "Sign in" button in the header?
  showAuthLink: true,

  // ── Footer ───────────────────────────────────────────────────────────
  footer: {
    // Link columns rendered side-by-side in the footer.
    columns: [
      {
        heading: "Product",
        links: [
          { label: "Features", href: "/#features" },
          { label: "Pricing",  href: "/pricing" },
        ],
      },
      {
        heading: "Company",
        links: [
          { label: "About", href: "/about" },
          { label: "Blog",  href: "/blog" },
        ],
      },
    ],
    // Legal row below the columns.
    legal: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
    ],
    // Auto-updates the year — swap the company name.
    copyright: `© ${new Date().getFullYear()} My Company. All rights reserved.`,
  },

  // ── Social links ─────────────────────────────────────────────────────
  // Leave empty string to hide the icon.
  social: {
    twitter:   "",
    github:    "",
    linkedin:  "",
    instagram: "",
    youtube:   "",
  },
} as const;

export type SiteConfig = typeof siteConfig;