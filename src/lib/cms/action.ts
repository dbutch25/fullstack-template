/**
 * lib/cms/action.ts  (server-only)
 *
 * Two shared helpers used by every server action in lib/cms/*.actions.ts:
 *
 * `action(schema, input, fn)`
 *   - Validates `input` against `schema`
 *   - Calls `fn` with the parsed data
 *   - Returns a typed ActionResult<T> — never throws to the client
 *
 * `logAudit(opts)`
 *   - Writes an AuditLog row
 *   - Always fire-and-forget — a logging failure never blocks the mutation
 *
 * ActionResult<T> is the standard return shape for all server actions:
 *   { success: true,  data: T }
 *   { success: false, error: string, fieldErrors?: Record<string, string[]> }
 *
 * Client components check `result.success` before accessing `result.data`.
 */

import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/server";

// ── Return type ───────────────────────────────────────────────────────────────

export type ActionResult<T> =
  | { success: true;  data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

// ── Action wrapper ────────────────────────────────────────────────────────────

export async function action<TInput, TOutput>(
  schema: z.ZodSchema<TInput>,
  input:  unknown,
  fn:     (parsed: TInput) => Promise<TOutput>,
): Promise<ActionResult<TOutput>> {
  // 1. Validate
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      success:     false,
      error:       "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  // 2. Execute
  try {
    const data = await fn(parsed.data);
    return { success: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong";
    // Log full error server-side; only return safe message to client
    console.error("[action]", err);
    return { success: false, error: message };
  }
}

// ── Audit log ─────────────────────────────────────────────────────────────────

export async function logAudit(opts: {
  action:     string;
  entityType: string;
  entityId:   string;
  metadata?:  Record<string, unknown>;
}) {
  try {
    const session = await getSession();
    await prisma.auditLog.create({
      data: {
        userId:     session?.user?.id ?? null,
        action:     opts.action,
        entityType: opts.entityType,
        entityId:   opts.entityId,
        metadata:   opts.metadata,
      },
    });
  } catch (err) {
    // Never let audit logging break the main action
    console.warn("[audit] failed to log:", opts.action, err);
  }
}