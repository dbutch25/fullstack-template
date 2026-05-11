"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/server";
import { PageCreateSchema, PageUpdateSchema } from "@/lib/validations/cms";
import { action, logAudit } from "./action";
import { generatePreviewToken } from "@/lib/preview";

export async function createPage(input: unknown) {
  return action(PageCreateSchema, input, async (data) => {
    const session = await requireAdmin();
    const page = await prisma.page.create({
      data: { ...data, authorId: session.user.id },
    });
    await logAudit({ action: "page.create", entityType: "Page", entityId: page.id });
    revalidatePath("/admin/pages");
    return page;
  });
}

export async function updatePage(input: unknown) {
  return action(PageUpdateSchema, input, async ({ id, ...data }) => {
    await requireAdmin();
    const page = await prisma.page.update({ where: { id }, data });
    await logAudit({ action: "page.update", entityType: "Page", entityId: id });
    revalidatePath("/admin/pages");
    revalidatePath(`/admin/pages/${id}`);
    revalidateTag(`page:${page.slug}`, "force-cache");
    return page;
  });
}

export async function publishPage(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const current = await prisma.page.findUniqueOrThrow({ where: { id } });
    const page = await prisma.page.update({
      where: { id },
      data: {
        status:          "PUBLISHED",
        // Cast through unknown — blocks is JsonValue (includes null at the type
        // level) but at runtime is always a valid JSON array. The DB constraint
        // guarantees this; the cast is safe.
        publishedBlocks: current.blocks as unknown as object,
        publishedAt:     new Date(),
      },
    });
    await logAudit({ action: "page.publish", entityType: "Page", entityId: id });
    revalidatePath("/admin/pages");
    revalidateTag(`page:${page.slug}`, "force-cache");
    return page;
  });
}

export async function unpublishPage(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const page = await prisma.page.update({
      where: { id },
      data: { status: "DRAFT", publishedAt: null },
    });
    await logAudit({ action: "page.unpublish", entityType: "Page", entityId: id });
    revalidatePath("/admin/pages");
    revalidateTag(`page:${page.slug}`, "force-cache");
    return page;
  });
}

export async function deletePage(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const page = await prisma.page.delete({ where: { id } });
    await logAudit({ action: "page.delete", entityType: "Page", entityId: id });
    revalidatePath("/admin/pages");
    revalidateTag(`page:${page.slug}`, "force-cache");
    return { id: page.id };
  });
}

export async function generatePagePreviewUrl(input: unknown) {
  return action(
    z.object({ id: z.string().min(1) }),
    input,
    async ({ id }) => {
      await requireAdmin();
      const page = await prisma.page.findUniqueOrThrow({
        where:  { id },
        select: { slug: true },
      });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const url = await generatePreviewToken(
        { slug: page.slug, type: "page", entityId: id },
        appUrl,
      );
      await logAudit({ action: "page.preview", entityType: "Page", entityId: id });
      return { url };
    },
  );
}