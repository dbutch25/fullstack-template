"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/server";
import { PostCreateSchema, PostUpdateSchema } from "@/lib/validations/cms";
import { action, logAudit } from "./action";
import { generatePreviewToken } from "@/lib/preview";

export async function createPost(input: unknown) {
  return action(PostCreateSchema, input, async ({ tagIds, ...data }) => {
    const session = await requireAdmin();
    const post = await prisma.post.create({
      data: {
        ...data,
        authorId: session.user.id,
        tags: {
          create: tagIds.map((tagId: string) => ({ tag: { connect: { id: tagId } } })),
        },
      },
    });
    await logAudit({ action: "post.create", entityType: "Post", entityId: post.id });
    revalidatePath("/admin/posts");
    revalidateTag("posts:list", "force-cache");
    return post;
  });
}

export async function updatePost(input: unknown) {
  return action(PostUpdateSchema, input, async ({ id, tagIds, ...data }) => {
    await requireAdmin();
    const post = await prisma.$transaction(async (tx) => {
      const updated = await tx.post.update({ where: { id }, data });
      if (tagIds !== undefined) {
        await tx.tagsOnPosts.deleteMany({ where: { postId: id } });
        if (tagIds.length > 0) {
          await tx.tagsOnPosts.createMany({
            data: tagIds.map((tagId: string) => ({ postId: id, tagId })),
          });
        }
      }
      return updated;
    });
    await logAudit({ action: "post.update", entityType: "Post", entityId: id });
    revalidatePath("/admin/posts");
    revalidatePath(`/admin/posts/${id}`);
    revalidateTag(`post:${post.slug}`, "force-cache");
    revalidateTag("posts:list", "force-cache");
    return post;
  });
}

export async function publishPost(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const post = await prisma.post.update({
      where: { id },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });
    await logAudit({ action: "post.publish", entityType: "Post", entityId: id });
    revalidatePath("/admin/posts");
    revalidateTag(`post:${post.slug}`, "force-cache");
    revalidateTag("posts:list", "force-cache");
    return post;
  });
}

export async function unpublishPost(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const post = await prisma.post.update({
      where: { id },
      data: { status: "DRAFT", publishedAt: null },
    });
    await logAudit({ action: "post.unpublish", entityType: "Post", entityId: id });
    revalidatePath("/admin/posts");
    revalidateTag(`post:${post.slug}`, "force-cache");
    revalidateTag("posts:list", "force-cache");
    return post;
  });
}

export async function deletePost(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const post = await prisma.post.delete({ where: { id } });
    await logAudit({ action: "post.delete", entityType: "Post", entityId: id });
    revalidatePath("/admin/posts");
    revalidateTag(`post:${post.slug}`, "force-cache");
    revalidateTag("posts:list", "force-cache");
    return { id: post.id };
  });
}

export async function generatePostPreviewUrl(input: unknown) {
  return action(
    z.object({ id: z.string().min(1) }),
    input,
    async ({ id }) => {
      await requireAdmin();
      const post = await prisma.post.findUniqueOrThrow({
        where:  { id },
        select: { slug: true },
      });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const url = await generatePreviewToken(
        { slug: post.slug, type: "post", entityId: id },
        appUrl,
      );
      await logAudit({ action: "post.preview", entityType: "Post", entityId: id });
      return { url };
    },
  );
}