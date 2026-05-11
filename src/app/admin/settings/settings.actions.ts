"use server";

/**
 * app/admin/settings/settings.actions.ts
 *
 * Server action for saving site settings.
 * Each key-value pair is upserted independently inside a transaction.
 */

import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/server";

const schema = z.object({
  siteName: z.string().min(1),
  siteTagline: z.string().optional(),
  supportEmail: z.string().email().optional().or(z.literal("")),
  seoTitle: z.string().optional(),
  seoDescription: z.string().max(160).optional(),
  ogImage: z.string().url().optional().or(z.literal("")),
  notifyEmails: z.string().optional(),
});

export async function saveSettings(input: z.infer<typeof schema>) {
  const { user } = await requireUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const entries = Object.entries(parsed.data).filter(
    ([, v]) => v !== undefined
  ) as [string, string][];

  await db.$transaction(
    entries.map(([key, value]) =>
      db.siteSetting.upsert({
        where: { key },
        create: { key, value: value ?? "" },
        update: { value: value ?? "" },
      })
    )
  );

  return { success: true };
}
