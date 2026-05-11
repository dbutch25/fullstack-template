"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/server";
import { MediaCreateSchema, MediaUpdateSchema } from "@/lib/validations/cms";
import { getUploadSignature, deleteAsset } from "@/lib/cloudinary";
import { action, logAudit } from "./action";

export async function getUploadCredentials(input: unknown) {
  return action(
    z.object({
      folder:       z.string().default("cms"),
      resourceType: z.enum(["image", "video", "raw", "auto"]).default("auto"),
    }),
    input,
    async (data) => {
      await requireUser();
      return getUploadSignature(data);
    },
  );
}

export async function saveMedia(input: unknown) {
  return action(MediaCreateSchema, input, async (data) => {
    const session = await requireUser();
    const media = await prisma.media.create({
      data: { ...data, uploadedById: session.user.id },
    });
    await logAudit({ action: "media.create", entityType: "Media", entityId: media.id });
    revalidatePath("/admin/media");
    return media;
  });
}

export async function updateMedia(input: unknown) {
  return action(MediaUpdateSchema, input, async ({ id, ...data }) => {
    await requireUser();
    const media = await prisma.media.update({ where: { id }, data });
    await logAudit({ action: "media.update", entityType: "Media", entityId: id });
    revalidatePath("/admin/media");
    return media;
  });
}

export async function deleteMedia(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireUser();
    const media = await prisma.media.findUniqueOrThrow({ where: { id } });
    await deleteAsset(
      media.publicId,
      media.resourceType.toLowerCase() as "image" | "video" | "raw",
    );
    await prisma.media.delete({ where: { id } });
    await logAudit({ action: "media.delete", entityType: "Media", entityId: id });
    revalidatePath("/admin/media");
    return { id };
  });
}