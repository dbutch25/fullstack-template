"use server";

import { revalidatePath } from "next/cache";
import { z }              from "zod";
import { headers }        from "next/headers";
import { prisma }         from "@/lib/db";
import { requireAdmin }   from "@/lib/auth/server";
import { inngest }        from "@/lib/inngest/client";
import { FormCreateSchema, FormUpdateSchema } from "@/lib/validations/cms";
import {
  buildFormSubmissionSchema,
  type FormFieldDefinition,
} from "@/lib/validations/content-type";
import { action, logAudit } from "./action";

// ── Admin: form CRUD ──────────────────────────────────────────────────────────

export async function createForm(input: unknown) {
  return action(FormCreateSchema, input, async (data) => {
    await requireAdmin();
    const form = await prisma.form.create({ data });
    await logAudit({ action: "form.create", entityType: "Form", entityId: form.id });
    revalidatePath("/admin/forms");
    return form;
  });
}

export async function updateForm(input: unknown) {
  return action(FormUpdateSchema, input, async ({ id, ...data }) => {
    await requireAdmin();
    const form = await prisma.form.update({ where: { id }, data });
    await logAudit({ action: "form.update", entityType: "Form", entityId: id });
    revalidatePath("/admin/forms");
    revalidatePath(`/admin/forms/${id}`);
    return form;
  });
}

export async function deleteForm(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    await prisma.form.delete({ where: { id } });
    await logAudit({ action: "form.delete", entityType: "Form", entityId: id });
    revalidatePath("/admin/forms");
    return { id };
  });
}

// ── Public: submit a form ─────────────────────────────────────────────────────

export async function submitForm(input: {
  formSlug: string;
  data:     Record<string, unknown>;
}) {
  return action(
    z.object({
      formSlug: z.string().min(1),
      data:     z.record(z.string(), z.unknown()),
    }),
    input,
    async ({ formSlug, data }) => {
      const form = await prisma.form.findUnique({ where: { slug: formSlug } });
      if (!form || !form.isEnabled) throw new Error("Form not found or disabled");

      const fields        = form.fields as FormFieldDefinition[];
      const runtimeSchema = buildFormSubmissionSchema(fields);
      const validated     = runtimeSchema.safeParse(data);
      if (!validated.success) throw new Error("Submission validation failed");

      const h          = await headers();
      const submission = await prisma.formSubmission.create({
        data: {
          formId:    form.id,
          data:      validated.data as object,
          ipAddress: h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? null,
          userAgent: h.get("user-agent") ?? null,
        },
      });

      // Queue the notification email via Inngest instead of fire-and-forget.
      // Benefits: automatic retries on failure, visible in Inngest dashboard,
      // submission response is not delayed by email sending.
      if (form.notifyEmails.length > 0) {
        await inngest.send({
          name: "email/form.submitted",
          data: {
            to:       form.notifyEmails,
            formName: form.name,
            formData: validated.data as Record<string, unknown>,
          },
        });
      }

      return {
        submissionId:   submission.id,
        successMessage: form.successMessage,
        redirectUrl:    form.redirectUrl,
      };
    },
  );
}

// ── Admin: submission management ──────────────────────────────────────────────

export async function markSubmissionRead(input: unknown) {
  return action(
    z.object({ id: z.string().min(1), isRead: z.boolean() }),
    input,
    async ({ id, isRead }) => {
      await requireAdmin();
      const s = await prisma.formSubmission.update({ where: { id }, data: { isRead } });
      revalidatePath(`/admin/forms/${s.formId}/submissions`);
      return s;
    },
  );
}

export async function deleteSubmission(input: unknown) {
  return action(z.object({ id: z.string().min(1) }), input, async ({ id }) => {
    await requireAdmin();
    const s = await prisma.formSubmission.delete({ where: { id } });
    revalidatePath(`/admin/forms/${s.formId}/submissions`);
    return { id };
  });
}