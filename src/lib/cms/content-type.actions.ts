"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/server";
import {
  ContentTypeCreateSchema,
  ContentTypeUpdateSchema,
  ContentEntryCreateSchema,
  ContentEntryUpdateSchema,
} from "@/lib/validations/cms";
import { buildContentEntrySchema, type FieldDefinition } from "@/lib/validations/content-type";
import { action, logAudit } from "./action";

// ── Content type definitions ──────────────────────────────────────────────────

export async function createContentType(input: unknown) {
  return action(ContentTypeCreateSchema, input, async (data) => {
    await requireUser();
    const ct = await prisma.contentType.create({ data });
    await logAudit({ action: "contentType.create", entityType: "ContentType", entityId: ct.id });
    revalidatePath("/admin/content-types");
    return ct;
  });
}

export async function updateContentType(input: unknown) {
  return action(ContentTypeUpdateSchema, input, async ({ id, ...data }) => {
    await requireUser();
    const ct = await prisma.contentType.update({ where: { id }, data });
    await logAudit({ action: "contentType.update", entityType: "ContentType", entityId: id });
    revalidatePath("/admin/content-types");
    revalidatePath(`/admin/content-types/${ct.slug}`);
    return ct;
  });
}

export async function deleteContentType(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireUser();
    await prisma.contentType.delete({ where: { id } });
    await logAudit({ action: "contentType.delete", entityType: "ContentType", entityId: id });
    revalidatePath("/admin/content-types");
    return { id };
  });
}

// ── Content entries ───────────────────────────────────────────────────────────

async function validateEntry(
  contentTypeId: string,
  data: Record<string, unknown>,
) {
  const ct = await prisma.contentType.findUniqueOrThrow({ where: { id: contentTypeId } });
  const fields = ct.schema as FieldDefinition[];
  const schema = buildContentEntrySchema(fields);
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`Entry validation failed: ${result.error.message}`);
  return { ct, validatedData: result.data };
}

export async function createContentEntry(input: unknown) {
  return action(ContentEntryCreateSchema, input, async (raw) => {
    const session = await requireUser();
    const { ct, validatedData } = await validateEntry(raw.contentTypeId, raw.data);
    const entry = await prisma.contentEntry.create({
      data: {
        contentTypeId: raw.contentTypeId,
        slug:          raw.slug ?? null,
        data:          validatedData as object,
        status:        raw.status,
        authorId:      session.user.id,
      },
    });
    await logAudit({ action: "entry.create", entityType: "ContentEntry", entityId: entry.id });
    revalidatePath(`/admin/content-types/${ct.slug}`);
    return entry;
  });
}

export async function updateContentEntry(input: unknown) {
  return action(ContentEntryUpdateSchema, input, async ({ id, data, ...rest }) => {
    await requireUser();
    const existing = await prisma.contentEntry.findUniqueOrThrow({ where: { id } });
    let validatedData: object | undefined;
    if (data) {
      const v = await validateEntry(existing.contentTypeId, data);
      validatedData = v.validatedData as object;
    }
    const entry = await prisma.contentEntry.update({
      where: { id },
      data:  { ...rest, ...(validatedData ? { data: validatedData } : {}) },
    });
    await logAudit({ action: "entry.update", entityType: "ContentEntry", entityId: id });
    const ct = await prisma.contentType.findUniqueOrThrow({ where: { id: entry.contentTypeId } });
    revalidatePath(`/admin/content-types/${ct.slug}`);
    if (ct.isPublic) revalidateTag(`content:${ct.slug}`, "force-cache");
    return entry;
  });
}

export async function publishContentEntry(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireUser();
    const entry = await prisma.contentEntry.update({
      where: { id },
      data:  { status: "PUBLISHED", publishedAt: new Date() },
    });
    await logAudit({ action: "entry.publish", entityType: "ContentEntry", entityId: id });
    const ct = await prisma.contentType.findUniqueOrThrow({ where: { id: entry.contentTypeId } });
    revalidatePath(`/admin/content-types/${ct.slug}`);
    revalidateTag(`content:${ct.slug}`, "force-cache");
    return entry;
  });
}

export async function deleteContentEntry(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireUser();
    const entry = await prisma.contentEntry.delete({ where: { id } });
    await logAudit({ action: "entry.delete", entityType: "ContentEntry", entityId: id });
    return { id: entry.id };
  });
}