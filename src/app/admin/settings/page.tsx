/**
 * app/admin/settings/page.tsx
 *
 * Admin settings — site-wide configuration stored in the SiteSetting table.
 * All values are editable by admin users and take effect immediately.
 *
 * Sections:
 *   General   — site name, tagline, support email
 *   SEO       — default meta title/description, OG image
 *   Notifications — email addresses that receive form submission alerts
 *   Danger    — cache purge (placeholder for future CDN integration)
 */

import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/server";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = {
  title: "Settings",
};

async function getSettings() {
  const rows = await db.siteSetting.findMany();
  // Convert array of { key, value } rows to a plain object
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export default async function AdminSettingsPage() {
  await requireUser();
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Site-wide configuration. Changes take effect immediately.
        </p>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}
