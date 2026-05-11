"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/server";
import { SettingUpsertSchema } from "@/lib/validations/cms";
import { action, logAudit } from "./action";

/**
 * Upsert a setting by key.
 * Usage: await upsertSetting({ key: "site", value: { name: "Acme", ... } })
 */
export async function upsertSetting(input: unknown) {
  return action(SettingUpsertSchema, input, async ({ key, value }) => {
    await requireUser();
    const setting = await prisma.setting.upsert({
      where:  { key },
      create: { key, value },
      update: { value },
    });
    await logAudit({ action: "setting.update", entityType: "Setting", entityId: key });
    revalidatePath("/admin/settings");
    return setting;
  });
}

/**
 * Read a setting by key — usable in server components without auth.
 */
export async function getSetting(key: string) {
  const setting = await prisma.setting.findUnique({ where: { key } });
  return setting?.value ?? null;
}